// FISH-MATCH / BAIT-REAL headless test: the school is made of REAL species, one real fish swims to the bait, the rod catches exactly that fish.
// Run: npx tsx scripts/fish-match-test.ts
const mkCtx = () => new Proxy({}, { get: (_t, p) => (p === 'createLinearGradient' || p === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
(globalThis as any).document = { createElement: () => ({ width: 0, height: 0, getContext: () => mkCtx(), style: {} }) };
import * as THREE from 'three';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { AnimalManager } from '../src/animals/AnimalManager';
import { FISH_BY_ID } from '../src/hunting/FishSpecies';

let bad = 0;
const ok = (c: boolean, t: string) => { console.log(c ? 'PASS' : 'FAIL', t); if (!c) bad++; };
const g = new TerrainGenerator(Config.world.seed);
const s = g.makeSample();
let water: { x: number; z: number } | null = null;
for (let r = 50; r < 4600 && !water; r += 50) for (let a = 0; a < 6.28 && !water; a += 0.2) {
  const x = Math.cos(a) * r, z = Math.sin(a) * r;
  g.sample(x, z, s);
  if (!Number.isNaN(s.water) && s.water - s.h > 2.5) water = { x, z };
}
if (!water) { console.log('no deep water found'); process.exit(1); }
const m = new AnimalManager(new THREE.Group(), g, Config.world.seed);
const pl = new THREE.Vector3(water.x, 5, water.z);
let t = 0;
for (let i = 0; i < 30 * 40; i++) { t += 1 / 30; m.update(1 / 30, t, pl); }
const schools = (m as any).schools as any[];
const alive = schools.filter((sc) => sc.alive && sc.n > 0);
ok(alive.length > 0, `schools alive: ${alive.length}`);
ok(alive.every((sc) => FISH_BY_ID[sc.sid] !== undefined), 'every school is a REAL species: ' + [...new Set(alive.map((sc) => sc.sid))].join(', '));
ok(alive.every((sc) => sc.off.slice(0, sc.n).every((o: any) => o.kg >= FISH_BY_ID[sc.sid].kg[0] - 1e-6 && o.kg <= FISH_BY_ID[sc.sid].kg[1] + 1e-6)), 'every fish weight is inside its species range');
// length of the visible fish = length of the caught fish: cbrt(kg / 14) (clamped k only for extreme sizes)
ok(alive.every((sc) => sc.off.slice(0, sc.n).every((o: any) => Math.abs(sc.size * o.k - Math.cbrt(o.kg / 14)) < 0.02 || o.k <= 0.6001 || o.k >= 1.7999)), 'visible length = caught length (cbrt(kg/14))');

// the bait: a hook at the nearest school
const sc = alive[0];
const bx = sc.x + 1.5, bz = sc.z + 1, by = sc.y;
const near = m.baitFish(bx, by, bz, 0, 0);
ok(near !== null && near.sid === sc.sid, 'a real fish of the near school goes for the bait: ' + near?.sid + ' ' + near?.kg + ' kg');
// swim to the bait (progress 1): its NOSE must reach the bait
for (let i = 0; i < 90; i++) { t += 1 / 30; m.baitFish(bx, by, bz, 1, 0); m.update(1 / 30, t, pl); }
const mesh = (m as any).fishMesh as THREE.InstancedMesh;
const mat = new THREE.Matrix4(), v = new THREE.Vector3();
let best = Infinity;
for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, mat); v.set(0, 0, 0.5).applyMatrix4(mat); best = Math.min(best, v.distanceTo(new THREE.Vector3(bx, by, bz))); }
ok(best < 0.15, `a fish has its mouth on the bait (distance ${best.toFixed(3)} m)`);
// it is that same fish that is caught
const n0 = sc.n;
const c = m.catchFish(bx, bz);
ok(c !== null && near !== null && c.sid === near.sid && c.kg === near.kg, `the rod catches exactly that fish: ${c?.sid} ${c?.kg} kg`);
ok(sc.n === n0 - 1, 'the caught fish left the school');
ok(m.baitFish(bx + 500, by, bz + 500, 0, 0) === null, 'no fish near a bait far from every school');
// release: the fish swims back
const near2 = m.baitFish(bx, by, bz, 1, 0);
m.releaseBait();
for (let i = 0; i < 120; i++) { t += 1 / 30; m.update(1 / 30, t, pl); }
ok(near2 !== null && sc.off.slice(0, sc.n).every((o: any) => o.hunt === 0 || o.want === 0), 'a released fish swims back to its school');
console.log(bad ? 'FAILED' : 'ALL OK');
process.exit(bad ? 1 : 0);
