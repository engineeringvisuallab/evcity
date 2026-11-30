// S5-4 (HANDOFF_SEA_ALL_BN.md): the wall round the whole map + the 1500 m ceiling (src/world/MapLimit.ts), headless.
// Run: npx tsx scripts/map-limit-test.ts
import { Config } from '../src/core/Config';
import { enforceMapLimit, maxAltitude } from '../src/world/MapLimit';
import { insidePlayable } from '../src/world/WorldGrid';

let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const SA = Config.world.seaAll;
type V = { x: number; y: number; z: number };
const mk = (p: V, v: V) => {
  const b = { p: { ...p }, v: { ...v } };
  return { b, body: { translation: () => b.p, linvel: () => b.v, setTranslation: (t: V) => { b.p = { ...t }; }, setLinvel: (t: V) => { b.v = { ...t }; } } };
};
const M = 40;
ok(maxAltitude() === 1500, 'ceiling is 1500 m');

// inside: untouched
{ const { b, body } = mk({ x: 100, y: 30, z: 200 }, { x: 5, y: 2, z: -3 }); ok(!enforceMapLimit(body, 0, 0) && b.p.x === 100 && b.v.x === 5, 'inside the map: nothing changes'); }
// every edge and corner, from outside (fast, pointing out): put back, outward speed removed, inward / sideways speed kept
const cases: [string, number, number, number, number][] = [
  ['east', SA.x1 + 500, 0, 30, 0], ['west', SA.x0 - 500, 3000, -30, 0], ['north', 0, SA.z0 - 500, 0, -30], ['south', -2000, SA.z1 + 500, 0, 30],
  ['NE corner', SA.x1 + 300, SA.z0 - 300, 20, -20], ['SW corner', SA.x0 - 300, SA.z1 + 300, -20, 20], ['far away', 90000, -90000, 50, -50],
];
for (const [n, x, z, vx, vz] of cases) {
  const { b, body } = mk({ x, y: 10, z }, { x: vx, y: 1, z: vz });
  const moved = enforceMapLimit(body, 0, 0);
  ok(moved && insidePlayable(b.p.x, b.p.z, M - 0.001), `${n}: put back inside (x ${b.p.x.toFixed(0)}, z ${b.p.z.toFixed(0)})`);
  ok(b.v.x * vx <= 0 || b.v.x === 0 ? true : false, `${n}: outward x speed removed`);
  ok(b.v.z * vz <= 0 || b.v.z === 0 ? true : false, `${n}: outward z speed removed`);
}
// moving back in is not stopped
{ const { b, body } = mk({ x: SA.x1 + 100, y: 5, z: 0 }, { x: -12, y: 0, z: 4 }); enforceMapLimit(body, 0, 0); ok(b.v.x === -12 && b.v.z === 4, 'speed pointing back inside is kept'); }
// floating origin: local + origin = world
{ const { b, body } = mk({ x: 9000, y: 5, z: 0 }, { x: 40, y: 0, z: 0 }); enforceMapLimit(body, 2000, 0); ok(b.p.x + 2000 <= SA.x1 - M + 1e-6 && b.v.x === 0, 'floating origin offset is added before the test'); }
// ceiling
{ const { b, body } = mk({ x: 0, y: 1800, z: 0 }, { x: 10, y: 20, z: 0 }); const m = enforceMapLimit(body, 0, 0); ok(m && b.p.y === 1500 && b.v.y === 0 && b.v.x === 10, 'above 1500 m: put back to 1500 m, no more climbing, sideways speed kept'); }
{ const { b, body } = mk({ x: 0, y: 1800, z: 0 }, { x: 0, y: -20, z: 0 }); enforceMapLimit(body, 0, 0); ok(b.v.y === -20, 'above 1500 m but descending: falling speed kept'); }
{ const { body } = mk({ x: 0, y: 1500, z: 0 }, { x: 0, y: 5, z: 0 }); ok(!enforceMapLimit(body, 0, 0), 'exactly 1500 m is allowed'); }
// the old square + south sea + all new sea corners are inside; 10 m outside the map is not
ok(insidePlayable(SA.x0 + 50, SA.z0 + 50) && insidePlayable(SA.x1 - 50, SA.z1 - 50) && !insidePlayable(SA.x1 + 10, 0) && !insidePlayable(0, SA.z1 + 10), 'map = x -10000..10000, z -10000..20000');
console.log(fails === 0 ? 'ALL PASS' : `${fails} FAIL`);
process.exit(fails === 0 ? 0 : 1);
