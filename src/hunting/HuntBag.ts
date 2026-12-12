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

export interface HuntItem { id: number; name: string; kg: number; kind: 'animal' | 'bird'; t: number }

export class HuntBag {
  readonly items: HuntItem[] = [];
  /** Gold paid in hunting fines so far, and animals shot. */
  fined = 0;
  shot = 0;
  private nextId = 1;

  add(name: string, kg: number, kind: 'animal' | 'bird', t: number): HuntItem {
    const it: HuntItem = { id: this.nextId++, name, kg, kind, t };
    this.items.push(it);
    return it;
  }
  remove(id: number): HuntItem | null {
    const i = this.items.findIndex((q) => q.id === id);
    return i < 0 ? null : this.items.splice(i, 1)[0];
  }
  totalKg(): number { return Math.round(this.items.reduce((a, q) => a + q.kg, 0) * 10) / 10; }
}
