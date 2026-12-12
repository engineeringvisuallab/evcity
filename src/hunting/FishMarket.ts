// FISHING (real): the fish markets (paikari / aratdar buy the catch), the day's rate, haggling, and the tackle shop.
// Pure logic (no three.js / DOM): the screen is FishingUI.ts, the test is scripts/fishing-test.ts.
import { FISH_BY_ID, type FishSpecies } from './FishSpecies';
import type { CaughtFish, FishProfile } from './FishBasket';

export interface Buyer {
  id: string; bn: string;
  /** What share of the fair price he pays (a wholesaler pays less than the shop-keeper). */
  pay: number;
  /** Extra / less for kinds of fish. */
  likes(sp: FishSpecies, kg: number): number;
  say: string;
}
export interface FishMarketSpot {
  id: string; bn: string; x: number; z: number; r: number;
  /** Sea fish fetch more at the harbour, everything is a little cheaper in a remote village. */
  sea: number; sweet: number;
  buyers: Buyer[];
}

const SEA_ONLY = (sp: FishSpecies): boolean => sp.habitats.length === 1 && sp.habitats[0] === 'sea';
const big = (sp: FishSpecies, kg: number): number => (kg >= (sp.kg[0] + sp.kg[1]) * 0.45 ? 1.14 : 0.94);
const small = (sp: FishSpecies, kg: number): number => (kg < (sp.kg[0] + sp.kg[1]) * 0.35 ? 1.1 : 0.95);

const rahim: Buyer = { id: 'rahim', bn: 'রহিম আড়তদার', pay: 0.9, likes: big, say: 'বড় মাছ হলে ভালো দাম দেব' };
const karim: Buyer = { id: 'karim', bn: 'করিম পাইকার', pay: 0.93, likes: small, say: 'ছোট মাছ, টাটকা মাছ চাই' };
const salma: Buyer = { id: 'salma', bn: 'সালমা (খুচরা ব্যবসায়ী)', pay: 1.0, likes: (sp) => (sp.priceKg > 600 ? 0.92 : 1.05), say: 'দৈনিক বাজারের মাছ কিনি, দামি মাছে হাত দিই না' };
const jalil: Buyer = { id: 'jalil', bn: 'জলিল (সামুদ্রিক মাছের আড়ত)', pay: 0.95, likes: (sp) => (SEA_ONLY(sp) ? 1.18 : sp.id === 'ilish' ? 1.12 : 0.85), say: 'সমুদ্রের মাছ, ইলিশ হলে ভালো দাম' };
const habib: Buyer = { id: 'habib', bn: 'হাবিব (নদীর মাছের পাইকার)', pay: 0.94, likes: (sp) => (!sp.habitats.includes('sea') ? 1.1 : 0.88), say: 'নদী-পুকুরের মাছ নিই' };
const nuru: Buyer = { id: 'nuru', bn: 'নুরু মিয়া (গ্রামের আড়ত)', pay: 0.88, likes: (_sp, kg) => (kg < 3 ? 1.06 : 0.92), say: 'গ্রামের হাট, সবই নিই কিন্তু দর কম' };

/** Fish markets: positions are the real bazaars / the fishing harbour of the map. */
export const FISH_MARKETS: FishMarketSpot[] = [
  { id: 'harbour', bn: 'ফিশিং হারবারের আড়ত', x: 1155, z: 2925, r: 110, sea: 1.14, sweet: 1.0, buyers: [jalil, rahim, salma] },
  { id: 'south', bn: 'দক্ষিণ বাজারের মাছের আড়ত', x: -120, z: 960, r: 100, sea: 1.02, sweet: 1.05, buyers: [rahim, karim, salma] },
  { id: 'old', bn: 'পুরান বাজারের মাছের হাট', x: 255, z: 410, r: 130, sea: 1.0, sweet: 1.03, buyers: [habib, karim, salma] },
  { id: 'village', bn: 'গ্রামের হাট (ভিলেজ বাজার)', x: 2910, z: -900, r: 70, sea: 0.9, sweet: 0.93, buyers: [nuru, habib, karim] },
];

export function marketAt(x: number, z: number): FishMarketSpot | null {
  for (const m of FISH_MARKETS) if (Math.hypot(x - m.x, z - m.z) <= m.r) return m;
  return null;
}
export function nearestMarket(x: number, z: number): { m: FishMarketSpot; dist: number } {
  let best = FISH_MARKETS[0], bd = Infinity;
  for (const m of FISH_MARKETS) { const d = Math.hypot(x - m.x, z - m.z); if (d < bd) { bd = d; best = m; } }
  return { m: best, dist: bd };
}

// ---- deterministic noise 0..1 ----
function hash(a: number, b: number, c = 0): number {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (((h ^ (h >>> 16)) >>> 0) % 100000) / 100000;
}
const strHash = (s: string): number => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; };

/** The market rate of a species: changes every RATE_EPOCH seconds (0.88 .. 1.16). */
export const RATE_EPOCH = 300;
export function dayRate(sp: string, now: number): number {
  return 0.88 + 0.28 * hash(strHash(sp), Math.floor(now / RATE_EPOCH));
}

/** What a buyer has taken lately (a market that is full of rui pays less for the next rui). */
export class MarketLedger {
  private sold = new Map<string, { kg: number; t: number }>();
  /** Fall of the price: 1 = nothing sold lately, goes down with the kg sold of that species in this market, and recovers in ~8 minutes. */
  saturation(market: string, sp: string, now: number): number {
    const s = this.sold.get(market + ':' + sp);
    if (!s) return 1;
    const kg = Math.max(0, s.kg - ((now - s.t) / 60) * 1.4); // 1.4 kg/min recovery
    return 1 / (1 + kg / 14);
  }
  add(market: string, sp: string, kg: number, now: number): void {
    const k = market + ':' + sp, s = this.sold.get(k);
    const cur = s ? Math.max(0, s.kg - ((now - s.t) / 60) * 1.4) : 0;
    this.sold.set(k, { kg: cur + kg, t: now });
  }
}

export const HAGGLE_MAX = 3;

export interface Offer { gold: number; fresh: number; rate: number; sat: number; buyer: Buyer }

/** The price a buyer offers for ONE fish. `round` = haggle round 0..HAGGLE_MAX (every round the buyer names a new price, +- 9 %). */
export function offerFor(f: CaughtFish, fresh: number, m: FishMarketSpot, buyer: Buyer, now: number, ledger: MarketLedger, round: number): Offer {
  const sp = FISH_BY_ID[f.sp];
  const rate = dayRate(f.sp, now);
  const sat = ledger.saturation(m.id, f.sp, now);
  const where = sp.habitats.length === 1 && sp.habitats[0] === 'sea' ? m.sea : sp.habitats.includes('sea') ? (m.sea + m.sweet) / 2 : m.sweet;
  const noise = 0.91 + 0.18 * hash(f.id, strHash(buyer.id), round);
  const gold = Math.max(1, Math.round(sp.priceKg * f.kg * fresh * buyer.pay * buyer.likes(sp, f.kg) * where * rate * sat * noise));
  return { gold, fresh, rate, sat, buyer };
}

/** Sells fish to a buyer. Returns the Gold paid. The fish leave the basket. */
export function sellFish(profile: FishProfile, ids: number[], m: FishMarketSpot, buyer: Buyer, now: number, ledger: MarketLedger, rounds: Map<number, number>): number {
  let total = 0;
  for (const id of ids) {
    const f = profile.basket.find((q) => q.id === id);
    if (!f) continue;
    const o = offerFor(f, profile.freshness(f, now), m, buyer, now, ledger, rounds.get(id) ?? 0);
    total += o.gold;
    ledger.add(m.id, f.sp, f.kg, now);
    profile.remove(id);
  }
  profile.earned += total;
  return total;
}
