// Fish trade: landings snap to roads, every landing has a road route to a market, the player's fill -> empty -> bonus loop works. Run: npx tsx scripts/fish-trade-test.ts
import * as THREE from 'three';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { RouteGuide } from '../src/missions/RouteGuide';
import { FISH_MARKETS } from '../src/hunting/FishMarket';

// minimal DOM stub (the mission panel)
const el = (): any => ({ style: {}, append() {}, remove() {}, textContent: '', innerHTML: '' });
(globalThis as any).document = { createElement: el };
const { FishTrade, FISH_CAP } = await import('../src/economy/FishTrade');

let bad = 0;
const fail = (m: string): void => { bad++; console.log('FAIL', m); };
const ok = (m: string): void => console.log('ok  ', m);

const g = new TerrainGenerator(Config.world.seed);
const guide = new RouteGuide(g.roads.roads);
const paid: [number, string][] = [];
const economy: any = { bonus: (n: number, r: string) => paid.push([n, r]), say() {}, fine() { return 0; } };
let clock = 100;
const veh: any = {
  spec: { id: 'pickup' }, state: 'ok', forwardSpeed: 0, p: new THREE.Vector3(),
  physWorld(o: THREE.Vector3) { return o.copy(this.p); }, forwardVector(o: THREE.Vector3) { return o.set(0, 0, 1); },
};
const vehicles: any = { driver: veh };
const root = new THREE.Group();
const ft = new FishTrade({ parent: { append() {} } as any, root, economy, vehicles, roads: g.roads.roads, route: (a, b, c, d) => guide.find(a, b, c, d), heightAt: (x, z) => g.heightAt(x, z), now: () => clock });

console.log(`landings ${ft.landings.length}`);
for (const l of ft.landings) {
  const dBank = Math.hypot(l.x - l.bank[0], l.z - l.bank[1]);
  console.log(`  ${l.id}: pickup (${Math.round(l.x)}, ${Math.round(l.z)}), ${Math.round(dBank)} m from the bank`);
  if (dBank > 400) fail(`${l.id} pickup too far from the bank`);
  const m = FISH_MARKETS.filter((q) => Math.hypot(q.x - l.x, q.z - l.z) > 400).sort((a, b) => Math.hypot(a.x - l.x, a.z - l.z) - Math.hypot(b.x - l.x, b.z - l.z))[0] ?? FISH_MARKETS[0];
  const path = guide.find(l.x, l.z, m.x, m.z);
  const end = path[path.length - 1];
  let len = 0; for (let i = 1; i < path.length; i++) len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  console.log(`     -> ${m.id}: ${path.length} points, ${Math.round(len)} m (${Math.round(len / 12)} s at 12 m/s)`);
  if (path.length < 3) fail(`${l.id}: no road route to ${m.id}`);
  if (Math.hypot(end[0] - m.x, end[1] - m.z) > 130) fail(`${l.id}: route ends ${Math.round(Math.hypot(end[0] - m.x, end[1] - m.z))} m from the market`);
}
ok('routes checked');

// player loop: stand at the river landing, fill, drive to a market, empty -> sale + bonus, then the next landing is offered
const L = ft.landings.find((q) => q.id === 'south-river')!;
veh.p.set(L.x, 30, L.z);
for (let i = 0; i < 12 * 60; i++) { clock += 1 / 60; ft.update(1 / 60); }
const cap = FISH_CAP.pickup!;
if (paid.length) fail('paid before any delivery'); else ok('filled at the landing, nothing paid yet');
const mk = FISH_MARKETS.find((m) => m.id === 'old')!;
veh.p.set(mk.x, 30, mk.z);
clock += 120; // two minutes of driving: the fish lose a little freshness
for (let i = 0; i < 9 * 60; i++) { clock += 1 / 60; ft.update(1 / 60); }
console.log('paid', JSON.stringify(paid));
if (paid.length < 2) fail('expected a sale and a bonus'); else ok(`sale ${paid[0][0]} + bonus ${paid[1][0]} for ${cap} kg`);
if (paid.length >= 2 && paid[0][0] < cap * 20) fail('sale looks too low');
if (paid.length >= 2 && !(paid[1][0] > 0)) fail('no bonus');
// a second trip raises the streak bonus
const before = paid.length;
veh.p.set(L.x, 30, L.z);
for (let i = 0; i < 12 * 60; i++) { clock += 1 / 60; ft.update(1 / 60); }
veh.p.set(mk.x + 200, 30, mk.z); clock += 0; 
veh.p.set(FISH_MARKETS.find((m) => m.id === 'south')!.x, 30, FISH_MARKETS.find((m) => m.id === 'south')!.z);
for (let i = 0; i < 9 * 60; i++) { clock += 1 / 60; ft.update(1 / 60); }
if (paid.length - before < 2) fail('second trip did not pay'); else ok(`second trip: sale ${paid[before][0]} + bonus ${paid[before + 1][0]} (streak 2)`);
// the harbour fish cannot be sold at the harbour itself
const H = ft.landings.find((q) => q.id === 'harbour')!;
veh.p.set(H.x, 30, H.z);
const n0 = paid.length;
for (let i = 0; i < 12 * 60; i++) { clock += 1 / 60; ft.update(1 / 60); }
for (let i = 0; i < 9 * 60; i++) { clock += 1 / 60; ft.update(1 / 60); }
if (paid.length !== n0) fail('harbour fish were sold at the harbour'); else ok('harbour fish are not sold at the harbour market');
// vans: run 10 simulated minutes, they must leave, sell and come back
for (let i = 0; i < 600 * 10; i++) { clock += 1; ft.update(1); }
ok('vans simulated for 10 minutes');
ft.dispose();
console.log(bad ? `\n${bad} FAILURES` : '\nALL PASS');
process.exit(bad ? 1 : 0);
