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
  /** SELL HUBS (2026-12-19): a hub added for the vehicle load. `side` = unit normal pointing away from the road it was snapped to, `off` = metres from the road centre to the stalls (set by snapHubs). */
  hub?: true;
  side?: { nx: number; nz: number; off: number };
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

/** SELL HUBS (Roktim 2026-12-19: "sell korar hub onek jaigai bosate hobe, jeno besi dure giye sell korte na hoy").
 *  The 4 old markets above are kept; these are small bazaars / hats spread over the whole map (one at every town and village seed of WorldZones.ts).
 *  Positions are the wanted centre: SellHubs.ts moves each one to the nearest ordinary road (snapHubs) so a vehicle can really drive in. */
type HubKind = 'town' | 'village';
const HUB_KIND: Record<HubKind, { r: number; sea: number; sweet: number; buyers: Buyer[] }> = {
  town: { r: 60, sea: 1.0, sweet: 1.04, buyers: [rahim, karim, salma] },
  village: { r: 55, sea: 0.9, sweet: 0.94, buyers: [nuru, habib, karim] },
};
const hubSpot = (id: string, bn: string, x: number, z: number, kind: HubKind): FishMarketSpot => ({ id, bn, x, z, ...HUB_KIND[kind], hub: true });

export const EXTRA_HUBS: FishMarketSpot[] = [
  hubSpot('north-bazar', 'উত্তর প্রশাসন বাজার', 0, -1500, 'town'),
  hubSpot('ne-bazar', 'উত্তর-পূর্ব বাণিজ্য বাজার', 1150, -1150, 'town'),
  hubSpot('east-bazar', 'পূর্ব পাড়া বাজার', 1550, 60, 'town'),
  hubSpot('se-bazar', 'দক্ষিণ-পূর্ব বাজার', 1150, 1150, 'town'),
  hubSpot('sw-bazar', 'দক্ষিণ-পশ্চিম বাজার', -1150, 1150, 'town'),
  hubSpot('west-para-bazar', 'পশ্চিম পাড়া বাজার', -1550, 0, 'town'),
  hubSpot('uni-bazar', 'বিশ্ববিদ্যালয় বাজার', -1150, -1150, 'town'),
  hubSpot('west-bazar', 'পশ্চিম বাজার', -2300, -350, 'town'),
  hubSpot('east-works-hat', 'পূর্ব শিল্পাঞ্চল হাট', 2350, -600, 'town'),
  hubSpot('east-logistics-hat', 'পূর্ব লজিস্টিক হাট', 2350, 600, 'town'),
  hubSpot('east-suburb-hat', 'পূর্ব শহরতলি হাট', 2300, 1550, 'town'),
  hubSpot('south-suburb-hat', 'দক্ষিণ শহরতলি হাট', 450, 2250, 'town'),
  hubSpot('newtown-hat', 'নিউটাউন হাট', -1900, 1750, 'town'),
  hubSpot('south-utility-hat', 'দক্ষিণ বিদ্যুৎপাড়া হাট', -550, 2150, 'town'),
  hubSpot('west-suburb-hat', 'পশ্চিম শহরতলি হাট', -2450, 500, 'town'),
  hubSpot('port-hat', 'বন্দর শিল্প হাট', 1650, 2150, 'town'),
  hubSpot('north-heavy-hat', 'উত্তর শিল্প হাট', 800, -3350, 'town'),
  hubSpot('north-labour-hat', 'উত্তর শ্রমিকপাড়া হাট', -450, -3050, 'town'),
  hubSpot('north-homes-hat', 'উত্তর পাড়া হাট', 250, -2550, 'town'),
  hubSpot('nw-town-hat', 'উত্তর-পশ্চিম টাউন বাজার', -2000, -2800, 'town'),
  hubSpot('west-farm-hat', 'পশ্চিম খামার হাট', -3100, -900, 'village'),
  hubSpot('sw-farm-hat', 'দক্ষিণ-পশ্চিম খামার হাট', -3300, 1900, 'village'),
  hubSpot('east-farm-hat', 'পূর্ব খামার হাট', 2100, -1800, 'village'),
  hubSpot('north-farm-hat', 'উত্তর খামার হাট', 1500, -2600, 'village'),
  hubSpot('nw-farm-hat', 'উত্তর-পশ্চিম খামার হাট', -1300, -3600, 'village'),
  hubSpot('village-west-hat', 'পশ্চিম গ্রামের হাট', -2750, -1600, 'village'),
  hubSpot('village-sw-hat', 'দক্ষিণ-পশ্চিম গ্রামের হাট', -3550, 600, 'village'),
  hubSpot('village-ne-hat', 'উত্তর-পূর্ব গ্রামের হাট', 3550, -2300, 'village'),
  hubSpot('east-border-hat', 'পূর্ব সীমানা হাট', 3100, 400, 'village'),
  hubSpot('ne-forest-hat', 'বনের ধারের হাট', 2400, -3000, 'village'),
  hubSpot('nw-forest-hat', 'উত্তর-পশ্চিম বনের হাট', -3100, -3200, 'village'),
  hubSpot('hills-hat', 'পাহাড়ি বনের হাট', -800, -1950, 'village'),
  // the edges of the map (hills, beaches): a hub there is used only when an ordinary road is within 450 m, otherwise SellHubs.ts drops it
  hubSpot('east-hills-hat', 'পূর্ব পাহাড়ি হাট', 3900, 1200, 'village'),
  hubSpot('east-beach-hat', 'পূর্ব সৈকতের হাট', 3500, 2300, 'village'),
  hubSpot('west-hills-hat', 'পশ্চিম পাহাড়ি হাট', -4000, -1600, 'village'),
  hubSpot('west-hills-south-hat', 'দক্ষিণ-পশ্চিম পাহাড়ি হাট', -4000, 1500, 'village'),
  hubSpot('ne-peaks-hat', 'উত্তর-পূর্ব পাহাড়ের হাট', 3300, -3800, 'village'),
  hubSpot('north-ridge-hat', 'উত্তর পাহাড়ের হাট', -100, -4400, 'village'),
];

/** Every place where the load of a vehicle (fish or hunted meat) can be sold: the 4 old fish markets + the hubs. */
export const SELL_HUBS: FishMarketSpot[] = [...FISH_MARKETS, ...EXTRA_HUBS];

export function marketAt(x: number, z: number): FishMarketSpot | null {
  for (const m of SELL_HUBS) if (Math.hypot(x - m.x, z - m.z) <= m.r) return m;
  return null;
}
export function nearestMarket(x: number, z: number): { m: FishMarketSpot; dist: number } {
  let best = SELL_HUBS[0], bd = Infinity;
  for (const m of SELL_HUBS) { const d = Math.hypot(x - m.x, z - m.z); if (d < bd) { bd = d; best = m; } }
  return { m: best, dist: bd };
}

/** The part of a road the hubs need (structural, so a test can pass plain arrays). */
export interface HubRoad { tier: number; kind: string; earth?: boolean; halfWidth: number; shoulder?: number; xs: ArrayLike<number>; zs: ArrayLike<number>; ys?: ArrayLike<number>; bridgeOf?: ArrayLike<number>; nx?: ArrayLike<number>; nz?: ArrayLike<number> }

/**
 * Moves every hub to the nearest ordinary road point (not a freeway / ramp / roundabout, not on a bridge or a high embankment) within `maxMove` m,
 * and records on which side of the road the stalls stand. A hub with no such road keeps its place (and is listed in the return value).
 */
export function snapHubs(hubs: FishMarketSpot[], roads: HubRoad[], heightAt: (x: number, z: number) => number, maxMove = 450): string[] {
  const lost: string[] = [];
  for (const h of hubs) {
    let bd = maxMove * maxMove, bx = NaN, bz = NaN, bnx = 0, bnz = 0, bw = 0;
    for (const r of roads) {
      if (r.tier < 2 || r.kind === 'highway' || r.kind === 'ramp' || r.kind === 'roundabout') continue;
      const n = r.xs.length;
      for (let i = 1; i < n - 1; i++) {
        const dd = (r.xs[i] - h.x) ** 2 + (r.zs[i] - h.z) ** 2;
        if (dd >= bd) continue;
        if (r.bridgeOf && r.bridgeOf[i] >= 0) continue;
        if (r.ys && Math.abs(r.ys[i] - heightAt(r.xs[i], r.zs[i])) > 2.5) continue; // a deck / a high embankment: nothing stands beside it
        let nx = r.nx ? r.nx[i] : 0, nz = r.nz ? r.nz[i] : 0;
        if (!nx && !nz) { const tx = r.xs[i + 1] - r.xs[i - 1], tz = r.zs[i + 1] - r.zs[i - 1], tl = Math.hypot(tx, tz) || 1; nx = -tz / tl; nz = tx / tl; }
        bd = dd; bx = r.xs[i]; bz = r.zs[i]; bnx = nx; bnz = nz; bw = r.halfWidth + (r.shoulder ?? 1.5);
      }
    }
    if (Number.isNaN(bx)) { lost.push(h.id); continue; }
    h.x = bx; h.z = bz;
    // the stalls stand on the side where the ground is higher (the drier side), 9 m behind the kerb
    const off = bw + 9;
    const up = heightAt(bx + bnx * off, bz + bnz * off) >= heightAt(bx - bnx * off, bz - bnz * off);
    h.side = { nx: up ? bnx : -bnx, nz: up ? bnz : -bnz, off };
  }
  return lost;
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
