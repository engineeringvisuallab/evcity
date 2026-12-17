// Boot-time benchmark + regression fingerprint of the generated terrain / road network (headless).
// `npx tsx scripts/terrain-boot-bench.ts`  -> prints the construction time and a fingerprint; the fingerprint must NOT change when only speed is optimised.
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';

function fnv(h: number, v: number): number {
  const f = new Float64Array(1); const u = new Uint32Array(f.buffer);
  f[0] = v;
  h ^= u[0]; h = Math.imul(h, 16777619);
  h ^= u[1]; h = Math.imul(h, 16777619);
  return h >>> 0;
}
const t0 = performance.now();
const g = new TerrainGenerator(Config.world.seed);
const t1 = performance.now();
console.log(`TerrainGenerator constructed in ${((t1 - t0) / 1000).toFixed(1)} s`);

let h = 2166136261;
const s = g.makeSample();
const R = 2500;
for (let x = -R; x <= R; x += 50) for (let z = -R; z <= R; z += 50) {
  g.sample(x, z, s); h = fnv(h, s.h); if (!Number.isNaN(s.water)) h = fnv(h, s.water);
}
const rn: any = g.roads;
for (const k of ['sea', 'seb', 'say', 'sby', 'sax', 'saz', 'sbx', 'sbz', 'score', 'splat', 'sday']) {
  const a = rn[k];
  if (a) for (let i = 0; i < a.length; i++) h = fnv(h, a[i]);
}
const m = new Float32Array(4);
for (let x = -1500; x <= 1500; x += 25) for (let z = -1500; z <= 1500; z += 25) { g.roads.maskAt(x, z, 1, m); h = fnv(h, m[0]); h = fnv(h, m[1]); }
console.log('segments', rn.sea?.length, 'fingerprint', h.toString(16));
process.exit(0);
