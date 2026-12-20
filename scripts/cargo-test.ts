// CARGO + SELL HUBS: the pickup bed (capacity, spoiling, selling only inside a market), the hub list (coverage of the map), snapping hubs to roads.
// Run: npx tsx scripts/cargo-test.ts   (pure logic: no three.js, no DOM)
import { EXTRA_HUBS, FISH_MARKETS, MarketLedger, SELL_HUBS, marketAt, nearestMarket, snapHubs, type FishMarketSpot, type HubRoad } from '../src/hunting/FishMarket';
import { CARGO_CAP, CargoBed, canSellHere, fishFresh, sellBedFish, sellBedMeat } from '../src/economy/CargoBed';
import { carcassKg } from '../src/hunting/HuntBag';
import { getWorldZoneAt } from '../src/city/WorldZones';

let bad = 0;
const fail = (m: string): void => { bad++; console.log('FAIL', m); };
const ok = (m: string): void => console.log('ok  ', m);
const check = (c: boolean, good: string, why: string): void => (c ? ok(good) : fail(why));

// ---- hub list ----
check(new Set(SELL_HUBS.map((h) => h.id)).size === SELL_HUBS.length, `${SELL_HUBS.length} places (${FISH_MARKETS.length} old markets + ${EXTRA_HUBS.length} hubs), ids unique`, 'duplicate hub id');
check(SELL_HUBS.every((h) => h.buyers.length >= 2 && h.r >= 50), 'every hub has buyers and a radius >= 50 m', 'a hub has no buyers / too small');
check(EXTRA_HUBS.every((h) => Math.abs(h.x) < 4900 && Math.abs(h.z) < 4900), 'every hub is inside the map', 'a hub is outside the map');
let minGap = Infinity, a = '', b = '';
for (const p of SELL_HUBS) for (const q of SELL_HUBS) if (p !== q) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < minGap) { minGap = d; a = p.id; b = q.id; } }
check(minGap > 400, `closest two hubs are ${Math.round(minGap)} m apart (${a} / ${b})`, `two hubs only ${Math.round(minGap)} m apart: ${a} / ${b}`);
// coverage: from any land point of the map (not sea, not high mountain), how far is the nearest place that buys?
let worst = 0, wx = 0, wz = 0, sum = 0, n = 0;
for (let x = -3900; x <= 3900; x += 100) for (let z = -3900; z <= 2700; z += 100) {
  const k = getWorldZoneAt(x, z).kind;
  if (k === 'sea' || k === 'mountain') continue;
  const d = nearestMarket(x, z).dist; sum += d; n++;
  if (d > worst) { worst = d; wx = x; wz = z; }
}
console.log(`     coverage: average ${Math.round(sum / n)} m, worst ${Math.round(worst)} m at (${wx}, ${wz}) over ${n} land points`);
check(worst < 1700, 'nowhere on the land is further than 1.7 km from a place that buys', `worst point is ${Math.round(worst)} m from a market`);
check(marketAt(EXTRA_HUBS[0].x + 10, EXTRA_HUBS[0].z) === EXTRA_HUBS[0], 'marketAt finds a hub', 'marketAt does not see a hub');
check(marketAt(FISH_MARKETS[0].x, FISH_MARKETS[0].z)?.id === FISH_MARKETS[0].id, 'the old markets still work', 'old market lost');

// ---- snapping to roads ----
const line = (x0: number, z0: number, x1: number, z1: number, n = 40) => ({ xs: Array.from({ length: n }, (_, i) => x0 + ((x1 - x0) * i) / (n - 1)), zs: Array.from({ length: n }, (_, i) => z0 + ((z1 - z0) * i) / (n - 1)) });
const flat = (): number => 10;
const mk = (id: string, x: number, z: number): FishMarketSpot => ({ ...EXTRA_HUBS[0], id, x, z, side: undefined });
{
  const local: HubRoad = { tier: 4, kind: 'local', halfWidth: 4, shoulder: 1.5, ...line(0, 0, 400, 0) };
  const freeway: HubRoad = { tier: 1, kind: 'highway', halfWidth: 12, ...line(0, 60, 400, 60) };
  const hubs = [mk('t1', 200, 120), mk('t2', 200, 900)];
  const lost = snapHubs(hubs, [freeway, local], flat);
  check(Math.abs(hubs[0].z) < 1 && Math.abs(hubs[0].x - 200) < 12, `hub snapped to the local road, not the freeway (${hubs[0].x.toFixed(0)}, ${hubs[0].z.toFixed(0)})`, `bad snap ${hubs[0].x}, ${hubs[0].z}`);
  check(hubs[0].side !== undefined && Math.abs(Math.hypot(hubs[0].side.nx, hubs[0].side.nz) - 1) < 1e-6 && hubs[0].side.off > 10, 'stalls side is a unit vector, set back from the kerb', 'side vector wrong');
  check(lost.length === 1 && lost[0] === 't2' && hubs[1].x === 200 && hubs[1].z === 900, 'a hub with no road within 450 m stays and is reported', 'lost hub not reported');
  const bridge: HubRoad = { tier: 3, kind: 'collector', halfWidth: 6, ...line(0, 0, 400, 0), bridgeOf: new Array(40).fill(0) };
  const h2 = [mk('t3', 200, 20)];
  check(snapHubs(h2, [bridge], flat).length === 1, 'a road that is all bridge is not used', 'hub snapped onto a bridge');
  const high: HubRoad = { tier: 3, kind: 'collector', halfWidth: 6, ...line(0, 0, 400, 0), ys: new Array(40).fill(30) };
  const h3 = [mk('t4', 200, 20)];
  check(snapHubs(h3, [high], flat).length === 1, 'a road high above the ground (embankment) is not used', 'hub snapped onto a high embankment');
}

// ---- the bed ----
check(CARGO_CAP.pickup === 400 && CARGO_CAP.truck === 1500 && CARGO_CAP.sedan === undefined, 'only pickup and truck have an open bed', 'cargo vehicles wrong');
{
  const bed = new CargoBed(CARGO_CAP.pickup);
  const cow = carcassKg('cow', 1), deer = carcassKg('deer', 1), ele = carcassKg('elephant', 1);
  check(bed.addMeat('গরু', cow, 'animal', 0, 'cow') !== null, `a cow (${cow} kg) fits a pickup`, 'cow does not fit');
  check(bed.addMeat('হরিণ', deer, 'animal', 0, 'deer') === null, `a deer (${deer} kg) does not fit after the cow (free ${bed.freeKg()} kg)`, 'overloaded the pickup');
  check(bed.addMeat('হাতি', ele, 'animal', 0, 'elephant') === null, `an elephant (${ele} kg) never fits a pickup`, 'elephant on a pickup');
  const f = bed.addFish('rui', 5, 0);
  check(f !== null && bed.count() === 2, 'fish go on the same bed', 'fish not added');
  check(Math.abs(bed.totalKg() - (cow + 5)) < 0.01 && bed.freeKg() === Math.round((400 - cow - 5) * 100) / 100, 'weights add up', 'weights wrong');
  const truck = new CargoBed(CARGO_CAP.truck);
  check(truck.addMeat('হরিণ', deer, 'animal', 0, 'deer') !== null && truck.addMeat('গরু', cow, 'animal', 0, 'cow') !== null, 'a truck takes both', 'truck too small');
  check(new Set([f!.id, ...bed.meat.map((m) => m.id)]).size === 2 && f!.id >= 100000, 'load ids do not meet the old basket ids', 'id clash');
}

// ---- spoiling ----
{
  const f = { id: 1, sp: 'rui', kg: 3, t: 0 };
  const warm = fishFresh(f, 600, false), cold = fishFresh(f, 600, true);
  check(warm < cold && cold > 0.9 && warm >= 0.45, `10 min: ${warm.toFixed(2)} without ice, ${cold.toFixed(2)} with the ice box`, 'spoiling wrong');
  const bed = new CargoBed(400);
  bed.addFish('rui', 3, 0);
  check(bed.avgFresh(0, false) > 0.99 && bed.avgFresh(1800, false) < bed.avgFresh(0, false), 'a load gets less fresh with time', 'avgFresh wrong');
}

// ---- where a load may be sold ----
{
  const m = EXTRA_HUBS[0], other = EXTRA_HUBS[1];
  check(canSellHere(null, null) !== null, 'outside any market: no sale', 'sold outside a market');
  check(canSellHere(m, null) !== null && canSellHere(m, other) !== null, 'player in the market but the vehicle outside / in another market: no sale', 'sold with the vehicle away');
  check(canSellHere(m, m) === null, 'player and vehicle in the same market: sale allowed', 'same market refused');
}

// ---- selling ----
{
  const m = EXTRA_HUBS[2];
  const bed = new CargoBed(400);
  const f1 = bed.addFish('rui', 4, 0)!, f2 = bed.addFish('ilish', 1.2, 0)!;
  const deer = bed.addMeat('হরিণ', carcassKg('deer', 1), 'animal', 0, 'deer')!;
  const lion = bed.addMeat('সিংহ', 20, 'animal', 0, 'lion')!;
  const ledger = new MarketLedger(), rounds = new Map<number, number>();
  const r1 = sellBedFish(bed, [f1.id, f2.id], m, m.buyers[0], 60, false, ledger, rounds);
  check(r1.gold > 0 && Math.abs(r1.kg - 5.2) < 1e-9 && bed.fish.length === 0, `fish sold for ${r1.gold} Gold, bed has no fish left`, 'fish sale wrong');
  const r2 = sellBedMeat(bed, [deer.id, lion.id], m, 60);
  check(r2.gold > 1000 && r2.refused === 1 && bed.meat.length === 1 && bed.meat[0].id === lion.id, `deer sold for ${r2.gold} Gold; the lion stays on the bed (not bought)`, 'meat sale wrong');
  const g1 = sellBedFish((() => { const b = new CargoBed(400); b.addFish('rui', 4, 0); return b; })(), [], m, m.buyers[0], 60, false, ledger, rounds).gold;
  const b3 = new CargoBed(400); const x = b3.addFish('rui', 4, 0)!;
  const second = sellBedFish(b3, [x.id], m, m.buyers[0], 61, false, ledger, rounds).gold;
  check(g1 === 0 && second > 0, 'selling nothing pays nothing', 'empty sale paid');
  const b4 = new CargoBed(400); const y = b4.addFish('rui', 4, 0)!;
  const fresh = new MarketLedger();
  const p1 = sellBedFish(b4, [y.id], m, m.buyers[0], 60, false, fresh, new Map()).gold;
  const b5 = new CargoBed(400); const z = b5.addFish('rui', 4, 0)!;
  const p2 = sellBedFish(b5, [z.id], m, m.buyers[0], 60, false, fresh, new Map()).gold;
  check(p2 < p1, `the market saturates: the same rui pays ${p1} then ${p2}`, 'no saturation');
}

console.log(bad ? `\n${bad} FAILED` : '\nALL PASS');
process.exit(bad ? 1 : 0);
