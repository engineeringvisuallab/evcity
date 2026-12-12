// Headless fishing test (pure logic: species, fight, market, basket): npx tsx scripts/fishing-test.ts
import { BAIT_ORDER, FISH, FISH_BY_ID, RODS, pickSpecies, rollKg, timeFactor, waitSeconds, type Habitat } from '../src/hunting/FishSpecies';
import { FightState, fightParams, fightStep, newFight, type FightParams } from '../src/hunting/FishFight';
import { BASKET_MAX, FishProfile } from '../src/hunting/FishBasket';
import { FISH_MARKETS, HAGGLE_MAX, MarketLedger, dayRate, marketAt, offerFor, sellFish } from '../src/hunting/FishMarket';

let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
function rng(seed: number): () => number { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

console.log('--- species ---');
for (const h of ['pond', 'river', 'lake', 'sea'] as Habitat[]) ok(FISH.some((f) => f.habitats.includes(h)), `habitat ${h} has fish`);
ok(FISH.every((f) => f.kg[0] < f.kg[1] && f.priceKg > 0 && f.w > 0 && f.fight > 0 && f.fight <= 1), 'every species has sane numbers');
{
  const r = rng(1);
  const cnt: Record<string, number> = {};
  for (let i = 0; i < 4000; i++) { const s = pickSpecies('pond', 12, 'dough', 0, r); cnt[s.id] = (cnt[s.id] ?? 0) + 1; }
  console.log('pond / noon / dough:', Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${v}`).join(', '));
  ok(!('surmai' in cnt) && !('ilish' in cnt), 'no sea fish in a pond');
  const n1: Record<string, number> = {};
  for (let i = 0; i < 4000; i++) { const s = pickSpecies('river', 1, 'shrimp', 0, r); n1[s.id] = (n1[s.id] ?? 0) + 1; }
  ok((n1['boal'] ?? 0) > 3 * (n1['rui'] ?? 1) * 0.2 && (n1['boal'] ?? 0) > 80, `boal bites at night with shrimp (${n1['boal']})`);
  const d1: Record<string, number> = {};
  for (let i = 0; i < 4000; i++) { const s = pickSpecies('river', 13, 'shrimp', 0, r); d1[s.id] = (d1[s.id] ?? 0) + 1; }
  ok((n1['boal'] ?? 0) > (d1['boal'] ?? 0) * 2, `boal is more common at night than at noon (${n1['boal']} vs ${d1['boal']})`);
  ok(timeFactor('night', 1) > timeFactor('night', 13), 'night fish like the night');
  const rain: Record<string, number> = {};
  for (let i = 0; i < 4000; i++) { const s = pickSpecies('pond', 14, 'worm', 0.8, r); rain[s.id] = (rain[s.id] ?? 0) + 1; }
  const dry: Record<string, number> = {};
  for (let i = 0; i < 4000; i++) { const s = pickSpecies('pond', 14, 'worm', 0, r); dry[s.id] = (dry[s.id] ?? 0) + 1; }
  ok((rain['koi'] ?? 0) > (dry['koi'] ?? 0), `koi bites more in rain (${rain['koi']} vs ${dry['koi']})`);
  let tot = 0, big = 0;
  for (let i = 0; i < 4000; i++) { const k = rollKg(FISH_BY_ID['rui'], r); tot += k; if (k > 4.5) big++; }
  ok(tot / 4000 < 3 && big > 20 && big < 700, `rui weight: mean ${(tot / 4000).toFixed(2)} kg, big ones rare (${big}/4000)`);
  let w1 = 0, w2 = 0;
  for (let i = 0; i < 500; i++) { w1 += waitSeconds(FISH_BY_ID['shol'], 6, 'lure', 0, r); w2 += waitSeconds(FISH_BY_ID['shol'], 6, 'dough', 0, r); }
  ok(w1 < w2, 'the right bait shortens the wait for shol (lure < dough)');
  ok(BAIT_ORDER.length === 4, '4 baits');
}

console.log('--- fight ---');
function fight(sp: string, kg: number, rod: 'bamboo' | 'spin' | 'sea', play: (s: FightState, p: FightParams) => boolean, seed: number): { res: string; t: number } {
  const r = rng(seed), f = FISH_BY_ID[sp], R = RODS[rod];
  const p = fightParams(f.fight, kg, f.kg[1], R.maxKg, R.reelSpeed);
  const s = newFight(10, r);
  let t = 0;
  for (; t < 240; t += 1 / 60) { const res = fightStep(s, p, play(s, p), 1 / 60, r); if (res !== 'on') return { res, t }; }
  return { res: 'timeout', t };
}
const ideal = (s: FightState): boolean => s.phase === 'rest' || s.tension < 0.62;
const always = (): boolean => true;
const never = (): boolean => false;
function rate(sp: string, kg: number, rod: 'bamboo' | 'spin' | 'sea', play: (s: FightState, p: FightParams) => boolean): { landed: number; snapped: number; lost: number; avgT: number } {
  const o = { landed: 0, snapped: 0, lost: 0, avgT: 0 };
  let tt = 0;
  for (let i = 0; i < 200; i++) { const r = fight(sp, kg, rod, play, 100 + i); if (r.res === 'landed') { o.landed++; tt += r.t; } else if (r.res === 'snapped') o.snapped++; else o.lost++; }
  o.avgT = o.landed ? tt / o.landed : 0;
  return o;
}
{
  const a = rate('rui', 2, 'bamboo', ideal), b = rate('rui', 2, 'bamboo', always), c = rate('rui', 2, 'bamboo', never);
  console.log('rui 2 kg / bamboo  ideal', a, ' always-hold', b, ' never', c);
  ok(a.landed >= 190, 'a careful angler lands an ordinary fish (rui 2 kg, bamboo)');
  ok(a.avgT > 5 && a.avgT < 40, `...and it takes a real fight (${a.avgT.toFixed(1)} s)`);
  ok(c.landed === 0, 'never winding in loses the fish');
  const sm = rate('puti', 0.1, 'bamboo', always);
  ok(sm.landed >= 190, 'a tiny puti can be hauled in without any skill');
  const d = rate('boal', 12, 'bamboo', ideal), e = rate('boal', 12, 'spin', ideal), f = rate('boal', 12, 'sea', ideal);
  console.log('boal 12 kg  bamboo', d, ' spin', e, ' sea', f);
  ok(d.landed < 60, 'a 12 kg boal is (almost) impossible on a bamboo rod');
  ok(f.landed > d.landed + 50, 'the sea rod lands it much more often');
  const g = rate('boal', 12, 'spin', always);
  ok(g.snapped > 100, 'a heavy fish snaps the line when you just keep winding (spin rod)');
  const h = rate('katla', 6, 'spin', ideal);
  console.log('katla 6 kg / spin ideal', h);
  ok(h.landed > 150, 'a good rod lands a good fish with skill');
}

console.log('--- basket / freshness ---');
{
  const p = new FishProfile();
  for (let i = 0; i < BASKET_MAX; i++) ok(!!p.add('rui', 1, 0) || i >= BASKET_MAX, i === 0 ? 'fish go into the basket' : 'ok');
  ok(p.add('rui', 1, 0) === null, `the basket holds ${BASKET_MAX}`);
  const f = p.basket[0];
  const fresh0 = p.freshness(f, 0), fresh10 = p.freshness(f, 600), fresh60 = p.freshness(f, 3600);
  ok(fresh0 === 1 && fresh10 < fresh0 && fresh60 >= 0.45 && fresh60 < fresh10, `fish spoil over time: ${fresh0} -> ${fresh10.toFixed(2)} -> ${fresh60.toFixed(2)}`);
  p.hasIce = true;
  ok(p.freshness(f, 600) > fresh10, 'ice keeps the fish fresher');
  const q = new FishProfile();
  q.baits.worm = 1; q.baits.dough = 2;
  q.useBait();
  ok(q.bait === 'dough' && q.hasBait(), 'a used-up bait switches to another one');
  ok(q.record('rui', 2) && !q.record('rui', 1.5) && q.record('rui', 2.5) && q.best['rui'] === 2.5, 'the record book keeps the best of each species');
}

console.log('--- market ---');
{
  const m = FISH_MARKETS[1], now = 100;
  ok(marketAt(m.x, m.z)?.id === m.id && marketAt(0, -3000) === null, 'markets are found by position');
  const p = new FishProfile();
  const led = new MarketLedger();
  const fish = p.add('ilish', 1.2, 0)!, fish2 = p.add('rui', 2, 0)!;
  const prices: number[] = [];
  for (const b of m.buyers) prices.push(offerFor(fish, 1, m, b, now, led, 0).gold);
  console.log('ilish 1.2 kg offers:', prices.join(', '));
  ok(new Set(prices).size === prices.length, 'every buyer has his own price');
  const harbour = FISH_MARKETS[0];
  const sea = p.add('surmai', 5, 0)!;
  ok(offerFor(sea, 1, harbour, harbour.buyers[0], now, led, 0).gold > offerFor(sea, 1, FISH_MARKETS[3], FISH_MARKETS[3].buyers[0], now, led, 0).gold, 'sea fish fetch more at the harbour than in a village hat');
  const o0 = offerFor(fish2, 1, m, m.buyers[0], now, led, 0), o1 = offerFor(fish2, 1, m, m.buyers[0], now, led, 1);
  ok(o0.gold !== o1.gold, 'haggling gives a new price');
  let lo = 1e9, hi = 0;
  for (let r = 0; r <= HAGGLE_MAX; r++) { const g = offerFor(fish2, 1, m, m.buyers[0], now, led, r).gold; lo = Math.min(lo, g); hi = Math.max(hi, g); }
  ok(hi / lo < 1.25, `haggle range is +-9 % (${lo}..${hi})`);
  ok(offerFor(fish2, 0.6, m, m.buyers[0], now, led, 0).gold < o0.gold * 0.7, 'stale fish are paid much less');
  const rates = [0, 300, 600, 900, 1200].map((t) => dayRate('rui', t));
  ok(rates.every((x) => x >= 0.88 && x <= 1.16) && new Set(rates).size > 1, `the market rate moves in 0.88..1.16 (${rates.map((x) => x.toFixed(2)).join(' ')})`);
  // saturation: selling 3 big rui in a row to the same market lowers the price of the next one
  const before = offerFor(fish2, 1, m, m.buyers[0], now, led, 0).gold;
  led.add(m.id, 'rui', 20, now);
  const after = offerFor(fish2, 1, m, m.buyers[0], now, led, 0).gold;
  ok(after < before * 0.6, `a flooded market pays less (${before} -> ${after})`);
  ok(offerFor(fish2, 1, m, m.buyers[0], now + 1800, led, 0).gold > after, 'the market recovers with time');
  // selling
  const p2 = new FishProfile();
  const a = p2.add('rui', 2, 0)!, b = p2.add('katla', 3, 0)!;
  const led2 = new MarketLedger();
  const gold = sellFish(p2, [a.id, b.id], m, m.buyers[1], now, led2, new Map());
  ok(gold > 600 && gold < 2200 && p2.basket.length === 0 && p2.earned === gold, `selling pays (${gold} Gold for rui 2 kg + katla 3 kg) and empties the basket`);
  let sum = 0;
  for (const f of FISH) sum += f.priceKg * (f.kg[0] + f.kg[1]) / 2;
  console.log('average fish value:', Math.round(sum / FISH.length), 'Gold');
}
console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);
