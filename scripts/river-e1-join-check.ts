// check: npx tsx scripts/river-e1-join-check.ts  (CRR-E1-a joins R6-RVW1)
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
const t = new TerrainGenerator(Config.world.seed), rd = (n: string) => t.roads.roads.find((q) => q.name === n)!;
const e = rd('CRR-E1-a'), o = t.makeSample();
let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const near = (n: string, x: number, z: number): { d: number; y: number } => {
  let d = Infinity, y = 0;
  for (const r of t.roads.roads.filter((q) => q.name === n)) // R2-28 is two pieces
  for (let k = 0; k + 1 < r.xs.length; k++) {
    const vx = r.xs[k + 1] - r.xs[k], vz = r.zs[k + 1] - r.zs[k];
    const u = Math.max(0, Math.min(1, ((x - r.xs[k]) * vx + (z - r.zs[k]) * vz) / (vx * vx + vz * vz || 1)));
    const q = Math.hypot(x - r.xs[k] - u * vx, z - r.zs[k] - u * vz);
    if (q < d) { d = q; y = r.ys[k] + (r.ys[k + 1] - r.ys[k]) * u; }
  }
  return { d, y };
};
const last = e.xs.length - 1, end = near('R6-RVW1', e.xs[last], e.zs[last]);
ok(end.d < 1, `end to R6-RVW1 centre line ${end.d.toFixed(2)} m`);
ok(Math.abs(end.y - e.ys[last]) < 0.3, `level step at R6-RVW1 ${(e.ys[last] - end.y).toFixed(2)} m`);
const x = near('R2-28', 326.1, 354.9), me = near('CRR-E1-a', 331, 355);
ok(Math.abs(x.y - me.y) < 0.4, `level step at R2-28 ${(me.y - x.y).toFixed(2)} m`);
let g = 0, gap = 0;
for (let i = 1; i <= last; i++) {
  if (e.xs[i] < 300) continue;
  g = Math.max(g, Math.abs(e.ys[i] - e.ys[i - 1]) / Math.hypot(e.xs[i] - e.xs[i - 1], e.zs[i] - e.zs[i - 1]));
  t.sample(e.xs[i], e.zs[i], o);
  gap = Math.max(gap, Math.abs(o.h - e.ys[i]));
}
ok(g <= 0.0705, `steepest step ${(100 * g).toFixed(1)} %`);
console.log(`ground to road level, worst ${gap.toFixed(2)} m; road half widths E1 ${e.halfWidth}, RVW1 ${rd('R6-RVW1').halfWidth}`);
console.log(fails ? 'FAILED' : 'ALL OK');
process.exit(fails ? 1 : 0);
