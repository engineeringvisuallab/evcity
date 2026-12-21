// RS-2b check: npx tsx scripts/south-r420-check.ts
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { southRiverDist, southRiverLevel } from '../src/terrain/UserRiver';
let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const t = new TerrainGenerator(Config.world.seed), o = t.makeSample();
const r = t.roads.roads.find((q) => q.name === 'R4-20')!, h = t.roads.roads.find((q) => q.name === 'R6-3')!;
console.log(t.bridgeLog.join(' | '));
let wet = 0, open = 0, low = 1e9, g = 0, poke = 0;
for (let i = 1; i < r.xs.length; i++) {
  if (r.zs[i] < 1400 || r.zs[i] > 2040) continue;
  g = Math.max(g, Math.abs(r.ys[i] - r.ys[i - 1]) / Math.hypot(r.xs[i] - r.xs[i - 1], r.zs[i] - r.zs[i - 1]));
  t.sample(r.xs[i], r.zs[i], o);
  if (southRiverDist(r.xs[i], r.zs[i]) < 0) { wet++; if (r.bridgeOf[i] < 0) open++; low = Math.min(low, r.ys[i] - southRiverLevel(r.xs[i], r.zs[i])); }
  if (r.bridgeOf[i] >= 0 && o.h > r.ys[i] - 0.3) poke++;
}
ok(open === 0, `R4-20 points over the new river without a bridge: ${open} of ${wet}`);
ok(low >= 8, `lowest deck over the water ${low.toFixed(2)} m`);
ok(g <= 0.0601, `steepest step ${(100 * g).toFixed(2)} %`);
ok(poke === 0, `ground poking into the deck: ${poke} points`);
const d = Math.min(...Array.from(h.xs, (x, i) => southRiverDist(x, h.zs[i])));
ok(d > h.halfWidth, `R6-3 nearest to the water line ${d.toFixed(0)} m, starts at ${h.xs[0].toFixed(0)}, ${h.zs[0].toFixed(0)}`);
let rail = 1e9, at = '';
for (const q of t.roads.roads) if (q.name.startsWith('R6-') && q !== h) for (let i = 0; i < q.xs.length; i++) { const e = Math.hypot(q.xs[i] - h.xs[0], q.zs[i] - h.zs[0]); if (e < rail) { rail = e; at = q.name; } }
console.log(`nearest other R6 road to the new R6-3 head: ${at} ${rail.toFixed(0)} m`);
console.log(fails ? 'FAILED' : 'ALL OK');
process.exit(fails ? 1 : 0);
