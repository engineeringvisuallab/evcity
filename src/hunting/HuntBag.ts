// HUNTING (Roktim 2026-12-12: "sob kisu sikar korle player kuriye niye nijer kase rakhte parbe. tobe sikar kora onnai - 1 tar jonno 1000 gold jorimana").
// Every animal or bird the player shoots costs a fine (GoldConfig.huntFine, once per animal). A shot animal lies where it fell: walk up and press F to
// pick it up and keep it in the hunting bag (H panel, "শিকারের ঝুলি"). A shot bird falls into the hand at once. Pure data, no three.js.
import type { Species } from '../animals/Species';

/** Typical weight (kg) of a full-grown animal at size 1. */
const BASE_KG: Record<Species, number> = {
  cow: 380, buffalo: 520, goat: 40, sheep: 55, horse: 450, dog: 18, cat: 4, chicken: 2.2, duck: 2,
  deer: 90, boar: 110, rabbit: 2.4, elephant: 4500, zebra: 350, giraffe: 1100, rhino: 2000, hippo: 1500,
  tiger: 200, lion: 180, leopard: 70, wolf: 40, fox: 7, bear: 250,
  peacock: 5, crocodile: 300, dolphin: 180,
};

/** Weight of a carcass: the species weight grows with the size of the individual (volume ~ scale^2.4 for these bodies). */
export function carcassKg(sp: string, scale: number): number {
  const base = (BASE_KG as Record<string, number>)[sp] ?? 50;
  return Math.max(0.3, Math.round(base * Math.pow(Math.max(0.3, scale), 2.4) * 10) / 10);
}

export interface HuntItem { id: number; name: string; kg: number; kind: 'animal' | 'bird'; t: number; /** species id (cow, deer ...) when known */ sp?: string }

// ---- MEAT MARKET (2026-12-13): the hunted animals are sold at the same markets as the fish (a meat arot / kosai there) ----
/** Gold per kg of meat (before freshness) by species. Birds without a species fetch BIRD_KG, other animals ANIMAL_KG. */
const MEAT_KG: Record<string, number> = { cow: 90, buffalo: 85, goat: 130, sheep: 125, deer: 140, boar: 70, rabbit: 100, chicken: 55, duck: 60, peacock: 90 };
const BIRD_KG = 55;
const ANIMAL_KG = 65;
/** The arotdar does not buy these (pets, working animals, protected / dangerous animals). */
export const NOT_BOUGHT = new Set(['dog', 'cat', 'horse', 'elephant', 'rhino', 'hippo', 'giraffe', 'zebra', 'tiger', 'lion', 'leopard', 'wolf', 'bear', 'dolphin', 'crocodile']);
/** Fresh meat loses this much quality per minute (no ice), down to MEAT_FRESH_MIN. */
const MEAT_SPOIL_PER_MIN = 0.05;
const MEAT_FRESH_MIN = 0.4;
/** The meat arotdar pays this share of the price. */
const MEAT_PAY = 0.9;

export function meatFresh(it: HuntItem, now: number): number {
  return Math.max(MEAT_FRESH_MIN, 1 - (Math.max(0, now - it.t) / 60) * MEAT_SPOIL_PER_MIN);
}
/** Gold the meat arotdar pays for one carcass at a market (`sweet` = the market's price level), or null when he does not buy it. */
export function meatOffer(it: HuntItem, now: number, sweet: number): number | null {
  if (it.sp && NOT_BOUGHT.has(it.sp)) return null;
  const perKg = (it.sp ? MEAT_KG[it.sp] : undefined) ?? (it.kind === 'bird' ? BIRD_KG : ANIMAL_KG);
  return Math.max(1, Math.round(perKg * it.kg * meatFresh(it, now) * MEAT_PAY * sweet));
}

export class HuntBag {
  readonly items: HuntItem[] = [];
  /** Gold paid in hunting fines so far, and animals shot. */
  fined = 0;
  shot = 0;
  private nextId = 1;

  add(name: string, kg: number, kind: 'animal' | 'bird', t: number, sp?: string): HuntItem {
    const it: HuntItem = { id: this.nextId++, name, kg, kind, t, sp };
    this.items.push(it);
    return it;
  }
  remove(id: number): HuntItem | null {
    const i = this.items.findIndex((q) => q.id === id);
    return i < 0 ? null : this.items.splice(i, 1)[0];
  }
  totalKg(): number { return Math.round(this.items.reduce((a, q) => a + q.kg, 0) * 10) / 10; }

  // ---- SAVE GAME: the bag is kept with the other progress. The age of a carcass is saved in whole minutes (a steady text = no useless saves). ----
  serialize(now: number): string {
    return JSON.stringify({ fined: this.fined, shot: this.shot, next: this.nextId, items: this.items.map(({ t, ...rest }) => ({ ...rest, age: Math.round(Math.max(0, now - t) / 60) * 60 })) });
  }

  /** Puts a saved bag back (a bad or missing text changes nothing). `now` = the game clock at load time. */
  restore(raw: string | null, now: number): void {
    if (!raw) return;
    try {
      const j = JSON.parse(raw) as { fined?: unknown; shot?: unknown; next?: unknown; items?: unknown };
      const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
      const list: HuntItem[] = [];
      for (const q of Array.isArray(j.items) ? (j.items as Record<string, unknown>[]) : []) {
        if (typeof q?.name !== 'string' || (q.kind !== 'animal' && q.kind !== 'bird')) continue;
        list.push({ id: num(q.id, list.length + 1), name: q.name, kg: Math.max(0, num(q.kg)), kind: q.kind, t: now - Math.max(0, num(q.age)), sp: typeof q.sp === 'string' ? q.sp : undefined });
      }
      this.items.length = 0;
      this.items.push(...list);
      this.fined = Math.max(0, num(j.fined));
      this.shot = Math.max(0, num(j.shot));
      this.nextId = Math.max(num(j.next, 1), ...list.map((q) => q.id + 1), 1);
    } catch { /* damaged text: start with an empty bag */ }
  }
}
