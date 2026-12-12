// FISHING (real): the fish of Bangladesh, the baits and the rods. Pure data + pure functions (no three.js), used by Fishing.ts, FishMarket.ts and the tests.
// Prices are Gold per kg and are tuned in this one file. A fish is worth (price x kg x freshness x buyer x market x the day's rate), see FishMarket.ts.

export type Habitat = 'pond' | 'river' | 'lake' | 'sea';
export type BaitId = 'worm' | 'dough' | 'shrimp' | 'lure';
export type RodId = 'bamboo' | 'spin' | 'sea';
export type DayPart = 'day' | 'night' | 'dawn' | 'any';

export interface Bait { id: BaitId; bn: string; /** price of one pack */ price: number; /** baits in a pack */ pack: number }
export const BAITS: Record<BaitId, Bait> = {
  worm: { id: 'worm', bn: 'কেঁচো', price: 120, pack: 20 },
  dough: { id: 'dough', bn: 'আটার টোপ', price: 100, pack: 20 },
  shrimp: { id: 'shrimp', bn: 'চিংড়ির টোপ', price: 260, pack: 12 },
  lure: { id: 'lure', bn: 'নকল টোপ (লোভন)', price: 380, pack: 8 },
};
export const BAIT_ORDER: BaitId[] = ['worm', 'dough', 'shrimp', 'lure'];

export interface Rod {
  id: RodId; bn: string; price: number;
  /** Cast distance (m) at the lowest / the highest throwing power. */
  castMin: number; castMax: number;
  /** Heaviest fish (kg) the rod and the line carry without strain; heavier fish pull much harder. */
  maxKg: number;
  /** How fast the line is wound in (m/s) when the fish does not pull. */
  reelSpeed: number;
  /** Largest fish (kg) the rod can land at all (a bigger one breaks the line). */
  hardKg: number;
}
export const RODS: Record<RodId, Rod> = {
  bamboo: { id: 'bamboo', bn: 'বাঁশের ছিপ', price: 0, castMin: 5, castMax: 13, maxKg: 3, reelSpeed: 1.7, hardKg: 9 },
  spin: { id: 'spin', bn: 'স্পিনিং রড', price: 2500, castMin: 8, castMax: 24, maxKg: 8, reelSpeed: 2.8, hardKg: 22 },
  sea: { id: 'sea', bn: 'সী-রড (সমুদ্রের ছিপ)', price: 9000, castMin: 12, castMax: 36, maxKg: 22, reelSpeed: 3.6, hardKg: 60 },
};
export const ROD_ORDER: RodId[] = ['bamboo', 'spin', 'sea'];

export interface FishSpecies {
  id: string; bn: string;
  habitats: Habitat[];
  /** Weight range (kg): small fish are common, the top of the range is rare. */
  kg: [number, number];
  /** Gold per kg at a fair market. */
  priceKg: number;
  /** How common (relative). */
  w: number;
  /** How hard it fights, 0.2 (gives up) .. 1 (a monster). */
  fight: number;
  active: DayPart;
  /** How well each bait works (1 = normal; missing = 0.35). */
  bait: Partial<Record<BaitId, number>>;
  /** More bites in rain (1 = no change). */
  rain: number;
  /** Body colour (r, g, b 0..1) of the caught fish. */
  color: [number, number, number];
}

const F = (s: FishSpecies): FishSpecies => s;
export const FISH: FishSpecies[] = [
  // pond / lake / river (sweet water)
  F({ id: 'rui', bn: 'রুই', habitats: ['pond', 'lake', 'river'], kg: [0.8, 7], priceKg: 280, w: 10, fight: 0.55, active: 'day', bait: { dough: 1.5, worm: 1.0, shrimp: 0.6 }, rain: 1, color: [0.52, 0.56, 0.55] }),
  F({ id: 'katla', bn: 'কাতলা', habitats: ['pond', 'lake', 'river'], kg: [1.5, 12], priceKg: 300, w: 6, fight: 0.62, active: 'day', bait: { dough: 1.4, worm: 0.9 }, rain: 1, color: [0.5, 0.52, 0.5] }),
  F({ id: 'mrigel', bn: 'মৃগেল', habitats: ['pond', 'lake', 'river'], kg: [0.7, 4], priceKg: 250, w: 6, fight: 0.45, active: 'day', bait: { dough: 1.3, worm: 1.1 }, rain: 1, color: [0.6, 0.58, 0.5] }),
  F({ id: 'silver', bn: 'সিলভার কার্প', habitats: ['pond', 'lake'], kg: [1, 6], priceKg: 210, w: 5, fight: 0.5, active: 'any', bait: { dough: 1.3, worm: 0.8 }, rain: 1, color: [0.75, 0.78, 0.8] }),
  F({ id: 'pangas', bn: 'পাঙ্গাস', habitats: ['pond', 'river'], kg: [1, 5], priceKg: 190, w: 5, fight: 0.4, active: 'any', bait: { dough: 1.2, worm: 1.0, shrimp: 0.8 }, rain: 1, color: [0.55, 0.58, 0.6] }),
  F({ id: 'tilapia', bn: 'তেলাপিয়া', habitats: ['pond', 'lake'], kg: [0.2, 1.3], priceKg: 170, w: 8, fight: 0.3, active: 'day', bait: { worm: 1.3, dough: 1.3, lure: 0.5 }, rain: 1, color: [0.55, 0.58, 0.4] }),
  F({ id: 'koi', bn: 'কই', habitats: ['pond', 'lake'], kg: [0.1, 0.4], priceKg: 440, w: 4, fight: 0.35, active: 'any', bait: { worm: 1.6, shrimp: 0.9 }, rain: 1.6, color: [0.45, 0.35, 0.22] }),
  F({ id: 'magur', bn: 'মাগুর', habitats: ['pond', 'lake'], kg: [0.15, 0.55], priceKg: 540, w: 2, fight: 0.4, active: 'night', bait: { worm: 1.7 }, rain: 1.8, color: [0.22, 0.2, 0.17] }),
  F({ id: 'shing', bn: 'শিং', habitats: ['pond', 'lake'], kg: [0.08, 0.3], priceKg: 500, w: 2, fight: 0.3, active: 'night', bait: { worm: 1.7 }, rain: 1.5, color: [0.4, 0.3, 0.2] }),
  F({ id: 'shol', bn: 'শোল', habitats: ['pond', 'lake', 'river'], kg: [0.8, 3.5], priceKg: 460, w: 2.5, fight: 0.8, active: 'dawn', bait: { lure: 1.7, worm: 0.7, shrimp: 0.8 }, rain: 1.2, color: [0.2, 0.25, 0.18] }),
  F({ id: 'puti', bn: 'পুঁটি', habitats: ['pond', 'lake', 'river'], kg: [0.04, 0.2], priceKg: 140, w: 9, fight: 0.15, active: 'day', bait: { dough: 1.6, worm: 1.2 }, rain: 0.9, color: [0.78, 0.76, 0.6] }),
  F({ id: 'boal', bn: 'বোয়াল', habitats: ['river', 'lake'], kg: [3, 20], priceKg: 560, w: 1.2, fight: 0.9, active: 'night', bait: { shrimp: 1.6, lure: 1.4, worm: 0.7 }, rain: 1.2, color: [0.4, 0.4, 0.38] }),
  F({ id: 'chitol', bn: 'চিতল', habitats: ['river', 'lake'], kg: [2, 12], priceKg: 700, w: 0.9, fight: 0.75, active: 'night', bait: { shrimp: 1.5, lure: 1.3 }, rain: 1, color: [0.62, 0.6, 0.55] }),
  F({ id: 'ilish', bn: 'ইলিশ', habitats: ['river', 'sea'], kg: [0.5, 2.6], priceKg: 1150, w: 2.2, fight: 0.6, active: 'dawn', bait: { lure: 1.6, shrimp: 1.0 }, rain: 1.7, color: [0.82, 0.84, 0.86] }),
  // sea
  F({ id: 'loitta', bn: 'লইট্টা', habitats: ['sea'], kg: [0.3, 1.3], priceKg: 290, w: 5, fight: 0.35, active: 'any', bait: { shrimp: 1.5, worm: 1.0 }, rain: 1, color: [0.7, 0.72, 0.74] }),
  F({ id: 'rupchanda', bn: 'রূপচাঁদা', habitats: ['sea'], kg: [0.5, 2.2], priceKg: 980, w: 1.8, fight: 0.5, active: 'day', bait: { shrimp: 1.4, lure: 1.0 }, rain: 1, color: [0.78, 0.8, 0.82] }),
  F({ id: 'bhetki', bn: 'ভেটকি', habitats: ['sea', 'river'], kg: [1.5, 10], priceKg: 760, w: 1.8, fight: 0.7, active: 'any', bait: { shrimp: 1.5, lure: 1.3 }, rain: 1, color: [0.62, 0.64, 0.6] }),
  F({ id: 'koral', bn: 'কোরাল', habitats: ['sea'], kg: [2, 12], priceKg: 560, w: 1.5, fight: 0.7, active: 'day', bait: { shrimp: 1.4, lure: 1.2 }, rain: 1, color: [0.6, 0.55, 0.5] }),
  F({ id: 'surmai', bn: 'সুরমাই (কিং ফিশ)', habitats: ['sea'], kg: [3, 24], priceKg: 900, w: 0.9, fight: 0.95, active: 'dawn', bait: { lure: 1.8, shrimp: 0.8 }, rain: 1, color: [0.5, 0.58, 0.66] }),
];
export const FISH_BY_ID: Record<string, FishSpecies> = Object.fromEntries(FISH.map((f) => [f.id, f]));

/** How active the fish are at this hour (0..24) for its day part: 1 = best time. */
export function timeFactor(a: DayPart, hours: number): number {
  const h = ((hours % 24) + 24) % 24;
  const dawn = h >= 4.5 && h < 8.5 || h >= 16.5 && h < 19.5;
  const night = h >= 19.5 || h < 4.5;
  if (a === 'any') return dawn ? 1.15 : 1;
  if (a === 'day') return night ? 0.35 : dawn ? 1.2 : 1;
  if (a === 'night') return night ? 1.6 : dawn ? 0.8 : 0.3;
  return dawn ? 1.8 : night ? 0.7 : 0.5; // dawn / dusk feeders
}

/** The fish that takes the bait: weighted by commonness, the hour, the bait, rain; only species of this water. */
export function pickSpecies(habitat: Habitat, hours: number, bait: BaitId, rain: number, rnd: () => number): FishSpecies {
  const list = FISH.filter((f) => f.habitats.includes(habitat));
  const wts = list.map((f) => f.w * timeFactor(f.active, hours) * (f.bait[bait] ?? 0.35) * (rain > 0.2 ? f.rain : 1));
  const tot = wts.reduce((a, b) => a + b, 0);
  let p = rnd() * tot;
  for (let i = 0; i < list.length; i++) { p -= wts[i]; if (p <= 0) return list[i]; }
  return list[list.length - 1];
}

/** Weight of the fish (kg): the small ones are common, the top of the range is rare (u^3). */
export function rollKg(sp: FishSpecies, rnd: () => number): number {
  const u = Math.pow(rnd(), 3);
  return Math.round((sp.kg[0] + (sp.kg[1] - sp.kg[0]) * u) * 100) / 100;
}

/** How long (s) the bait waits for this fish: better bait / hour / rain = shorter. */
export function waitSeconds(sp: FishSpecies, hours: number, bait: BaitId, rain: number, rnd: () => number): number {
  const mul = Math.max(0.25, (sp.bait[bait] ?? 0.35) * Math.sqrt(timeFactor(sp.active, hours)) * (rain > 0.2 ? Math.min(1.5, sp.rain) : 1));
  return (6 + rnd() * 9) / mul;
}
