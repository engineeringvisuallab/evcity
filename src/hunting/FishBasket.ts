// FISHING (real): what the player carries - rod, baits, the fish basket (fish go bad without ice), the record book.
import { BAIT_ORDER, BAITS, FISH_BY_ID, ROD_ORDER, RODS, type BaitId, type RodId } from './FishSpecies';

export interface CaughtFish { id: number; sp: string; kg: number; /** game time (s) it was caught */ t: number }

export const BASKET_MAX = 24;
/** Fresh fish lose this much quality per minute without ice (down to FRESH_MIN); with the ice box it is a quarter of that. */
export const SPOIL_PER_MIN = 0.032;
export const FRESH_MIN = 0.45;

export class FishProfile {
  rod: RodId = 'bamboo';
  readonly ownedRods = new Set<RodId>(['bamboo']);
  bait: BaitId = 'worm';
  readonly baits: Record<BaitId, number> = { worm: 20, dough: 6, shrimp: 0, lure: 0 };
  hasIce = false;
  readonly basket: CaughtFish[] = [];
  caught = 0;
  earned = 0;
  readonly best: Record<string, number> = {};
  private nextId = 1;

  /** Put a fish in the basket; false = the basket is full. */
  add(sp: string, kg: number, t: number): CaughtFish | null {
    if (this.basket.length >= BASKET_MAX) return null;
    const f: CaughtFish = { id: this.nextId++, sp, kg, t };
    this.basket.push(f);
    return f;
  }

  /** Records a landed fish (also a fish that was set free because the basket is full). Returns true when it is a new personal record of the species. */
  record(sp: string, kg: number): boolean {
    this.caught++;
    const rec = kg > (this.best[sp] ?? 0);
    if (rec) this.best[sp] = kg;
    return rec;
  }

  freshness(f: CaughtFish, now: number): number {
    const min = Math.max(0, now - f.t) / 60;
    return Math.max(FRESH_MIN, 1 - min * SPOIL_PER_MIN * (this.hasIce ? 0.25 : 1));
  }

  totalKg(): number { return Math.round(this.basket.reduce((a, f) => a + f.kg, 0) * 10) / 10; }

  remove(id: number): CaughtFish | null {
    const i = this.basket.findIndex((f) => f.id === id);
    return i < 0 ? null : this.basket.splice(i, 1)[0];
  }

  /** Next bait you own (G key). */
  cycleBait(): BaitId {
    for (let k = 1; k <= BAIT_ORDER.length; k++) {
      const b = BAIT_ORDER[(BAIT_ORDER.indexOf(this.bait) + k) % BAIT_ORDER.length];
      if (this.baits[b] > 0) { this.bait = b; break; }
    }
    return this.bait;
  }

  /** The bait is gone (a fish took it / the line broke): switches to another one when the pack is empty. */
  useBait(): void {
    this.baits[this.bait] = Math.max(0, this.baits[this.bait] - 1);
    if (this.baits[this.bait] === 0) this.cycleBait();
  }

  hasBait(): boolean { return BAIT_ORDER.some((b) => this.baits[b] > 0); }

  buyBait(id: BaitId): number { this.baits[id] += BAITS[id].pack; if (this.baits[this.bait] <= 0) this.bait = id; return BAITS[id].price; }

  /** Owning a better rod equips it; returns false when it is not owned. */
  equip(id: RodId): boolean { if (!this.ownedRods.has(id)) return false; this.rod = id; return true; }
  buyRod(id: RodId): void { this.ownedRods.add(id); this.rod = id; }

  bestRod(): RodId { return [...ROD_ORDER].reverse().find((r) => this.ownedRods.has(r)) ?? 'bamboo'; }

  describe(f: CaughtFish): string { return `${FISH_BY_ID[f.sp]?.bn ?? f.sp} ${f.kg.toFixed(2)} কেজি`; }
  rodName(): string { return RODS[this.rod].bn; }
}
