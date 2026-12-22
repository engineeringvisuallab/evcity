// check: npx tsx scripts/river-e1-join-check.ts  (CRR-E1-a joins R6-RVW1; CRR-N1-link joins R2-28 and CRR-N1-a)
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
let g = 0, gap = 0;
for (let i = 1; i <= last; i++) {
  if (e.xs[i] < 300) continue;
  g = Math.max(g, Math.abs(e.ys[i] - e.ys[i - 1]) / Math.hypot(e.xs[i] - e.xs[i - 1], e.zs[i] - e.zs[i - 1]));
  t.sample(e.xs[i], e.zs[i], o);
  gap = Math.max(gap, Math.abs(o.h - e.ys[i]));
}
ok(g <= 0.0705, `steepest step ${(100 * g).toFixed(1)} %`);
console.log(`ground to road level, worst ${gap.toFixed(2)} m; road half widths E1 ${e.halfWidth}, RVW1 ${rd('R6-RVW1').halfWidth}`);
const l = rd('CRR-N1-link'), k = l.xs.length - 1;
for (const [i, n] of [[0, 'R2-28'], [k, 'CRR-N1-a']] as const) {
  const q = near(n, l.xs[i], l.zs[i]);
  ok(q.d < 1 && Math.abs(q.y - l.ys[i]) < 0.3, `link end on ${n}: gap ${q.d.toFixed(2)} m, level step ${(l.ys[i] - q.y).toFixed(2)} m`);
}
let lg = 0, lgap = 0;
for (let i = 1; i <= k; i++) {
  lg = Math.max(lg, Math.abs(l.ys[i] - l.ys[i - 1]) / Math.hypot(l.xs[i] - l.xs[i - 1], l.zs[i] - l.zs[i - 1]));
  t.sample(l.xs[i], l.zs[i], o);
  lgap = Math.max(lgap, Math.abs(o.h - l.ys[i]));
}
ok(lg <= 0.04 && lgap < 0.5, `link steepest step ${(100 * lg).toFixed(1)} %, ground to road ${lgap.toFixed(2)} m, length ${(k * Math.hypot(l.xs[1] - l.xs[0], l.zs[1] - l.zs[0])).toFixed(0)} m`);
const sh = rd('SH-8+11'), e1c = near('CRR-E1-a', sh.xs[sh.xs.length - 1], sh.zs[sh.zs.length - 1]);
ok(e1c.d < 1.5 && Math.abs(e1c.y - sh.ys[sh.ys.length - 1]) < 0.3, `SH-8+11 end on CRR-E1-a: gap ${e1c.d.toFixed(2)} m, level step ${(sh.ys[sh.ys.length - 1] - e1c.y).toFixed(2)} m`);
const r2 = t.roads.roads.filter((q) => q.name === 'R2-28').map((q) => Math.max(...q.zs)).sort((a, b) => a - b);
const nr = t.roads.roads.filter((q) => q.name === 'R2-28' && q.zs[0] > 300 && q.zs[0] < 400 || q.name === 'R2-28' && q.zs[q.zs.length - 1] > 300 && q.zs[q.zs.length - 1] < 400)[0];
const ne = near('CRR-E1-a', nr.xs[0], nr.zs[0]);
ok(ne.d < 1.5 && Math.abs(ne.y - nr.ys[0]) < 0.3, `R2-28 (north piece) now starts on CRR-E1-a: gap ${ne.d.toFixed(2)} m, level step ${(nr.ys[0] - ne.y).toFixed(2)} m; south sliver gone: lowest point z ${Math.max(...nr.zs).toFixed(0)}`);
void r2;
console.log(fails ? 'FAILED' : 'ALL OK');
process.exit(fails ? 1 : 0);
