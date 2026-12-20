// CARGO BED (Roktim 2026-12-19: "ja kichu shikar korbe ba mach dhorbe, thole te na niye gari te kore niye jabe. Age pickup gari ke kache ante hobe (N chepe), tarpor uthabe.
// Sell korte hobe real bazare giyei"). Fish and hunted animals are no longer kept in a basket / bag the player carries: they lie on the bed of a PICKUP (or a truck).
// Pure data + rules (no three.js, no DOM): the vehicle lookup is CargoSystem.ts, the screens are FishingUI.ts, the test is scripts/cargo-test.ts.
import { FRESH_MIN, SPOIL_PER_MIN, type CaughtFish } from '../hunting/FishBasket';
import { FISH_BY_ID } from '../hunting/FishSpecies';
import { offerFor, type Buyer, type FishMarketSpot, type MarketLedger } from '../hunting/FishMarket';
import { meatFresh, meatOffer, type HuntItem } from '../hunting/HuntBag';

/** kg of load each vehicle can take. Only these two have an open bed. */
export const CARGO_CAP: Record<string, number> = { pickup: 400, truck: 1500 };
/** The vehicle must stand within this many metres of the player (fishing) / the carcass (hunting) to be loaded. */
export const LOAD_RANGE = 14;
/** A shot bird falls where it was shot: the pickup may be a little further away for it. */
export const BIRD_RANGE = 30;
/** A vehicle can be sold from only if it is this near the player. */
export const SELL_RANGE = 30;

let seq = 100000; // ids of the load items (the old basket / bag use small ids, so they never meet)

export class CargoBed {
  readonly fish: CaughtFish[] = [];
  readonly meat: HuntItem[] = [];
  constructor(readonly capKg: number) {}

  totalKg(): number { return Math.round((this.fish.reduce((a, f) => a + f.kg, 0) + this.meat.reduce((a, m) => a + m.kg, 0)) * 100) / 100; }
  freeKg(): number { return Math.max(0, Math.round((this.capKg - this.totalKg()) * 100) / 100); }
  count(): number { return this.fish.length + this.meat.length; }
  isEmpty(): boolean { return this.count() === 0; }
  fits(kg: number): boolean { return kg <= this.freeKg() + 1e-9; }

  /** null = it does not fit. */
  addFish(sp: string, kg: number, t: number): CaughtFish | null {
    if (!this.fits(kg)) return null;
    const f: CaughtFish = { id: seq++, sp, kg, t };
    this.fish.push(f);
    return f;
  }
  addMeat(name: string, kg: number, kind: 'animal' | 'bird', t: number, sp?: string): HuntItem | null {
    if (!this.fits(kg)) return null;
    const m: HuntItem = { id: seq++, name, kg, kind, t, sp };
    this.meat.push(m);
    return m;
  }
  removeFish(id: number): CaughtFish | null {
    const i = this.fish.findIndex((f) => f.id === id);
    return i < 0 ? null : this.fish.splice(i, 1)[0];
  }
  removeMeat(id: number): HuntItem | null {
    const i = this.meat.findIndex((m) => m.id === id);
    return i < 0 ? null : this.meat.splice(i, 1)[0];
  }
  clear(): void { this.fish.length = 0; this.meat.length = 0; }

  /** Average freshness 0..1 of everything on the bed (1 when empty). */
  avgFresh(now: number, ice: boolean): number {
    if (this.isEmpty()) return 1;
    let w = 0, s = 0;
    for (const f of this.fish) { s += fishFresh(f, now, ice) * f.kg; w += f.kg; }
    for (const m of this.meat) { s += meatFresh(m, now) * m.kg; w += m.kg; }
    return w > 0 ? s / w : 1;
  }
}

/** The same spoiling as the old basket (FishBasket.freshness): ice box = a quarter of the speed. */
export function fishFresh(f: CaughtFish, now: number, ice: boolean): number {
  return Math.max(FRESH_MIN, 1 - (Math.max(0, now - f.t) / 60) * SPOIL_PER_MIN * (ice ? 0.25 : 1));
}

/** Where a load may be sold: the vehicle AND the seller must both stand inside the same market / hub. */
export function canSellHere(playerMarket: FishMarketSpot | null, vehicleMarket: FishMarketSpot | null): string | null {
  if (!playerMarket) return 'বাজারের বাইরে — বিক্রি করতে গাড়ি নিয়ে বাজারে (আড়তে) যান';
  if (!vehicleMarket || vehicleMarket.id !== playerMarket.id) return `গাড়ি বাজারের বাইরে — ${playerMarket.bn} এর ভেতরে গাড়ি আনুন, তারপর নেমে H চাপুন`;
  return null;
}

/** Sells fish from the bed to one buyer. Returns the Gold paid. The sold fish leave the bed. */
export function sellBedFish(bed: CargoBed, ids: number[], m: FishMarketSpot, buyer: Buyer, now: number, ice: boolean, ledger: MarketLedger, rounds: Map<number, number>): { gold: number; kg: number } {
  let gold = 0, kg = 0;
  for (const id of ids) {
    const f = bed.fish.find((q) => q.id === id);
    if (!f || !FISH_BY_ID[f.sp]) continue;
    const o = offerFor(f, fishFresh(f, now, ice), m, buyer, now, ledger, rounds.get(id) ?? 0);
    gold += o.gold; kg += f.kg;
    ledger.add(m.id, f.sp, f.kg, now);
    bed.removeFish(id);
    rounds.delete(id);
  }
  return { gold, kg };
}

/** Sells carcasses from the bed to the meat arotdar of the market. `refused` = animals he does not buy (they stay on the bed). */
export function sellBedMeat(bed: CargoBed, ids: number[], m: FishMarketSpot, now: number): { gold: number; kg: number; refused: number } {
  let gold = 0, kg = 0, refused = 0;
  for (const id of ids) {
    const it = bed.meat.find((q) => q.id === id);
    if (!it) continue;
    const g = meatOffer(it, now, m.sweet);
    if (g === null) { refused++; continue; }
    gold += g; kg += it.kg;
    bed.removeMeat(id);
  }
  return { gold, kg, refused };
}
