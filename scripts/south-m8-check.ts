// RS-2a check: npx tsx scripts/south-m8-check.ts
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { southRiverDist } from '../src/terrain/UserRiver';
let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const t = new TerrainGenerator(Config.world.seed), r = t.roads.roads.find((q) => q.name === 'M8')!, o = t.makeSample();
console.log(t.bridgeLog.join(' | '));
let wet = 0, open = 0, lo = 1e9, hi = 0, g = 0, poke = 0;
for (let i = 1; i < r.xs.length; i++) {
  if (r.xs[i] < -900 || r.xs[i] > 0 || r.zs[i] < 2000 || r.zs[i] > 2500) continue;
  g = Math.max(g, Math.abs(r.ys[i] - r.ys[i - 1]) / Math.hypot(r.xs[i] - r.xs[i - 1], r.zs[i] - r.zs[i - 1]));
  t.sample(r.xs[i], r.zs[i], o);
  if (southRiverDist(r.xs[i], r.zs[i]) < 0) { wet++; if (r.bridgeOf[i] < 0) open++; lo = Math.min(lo, r.ys[i]); hi = Math.max(hi, r.ys[i]); }
  if (r.bridgeOf[i] >= 0 && o.h > r.ys[i] - 0.3) poke++;
}
ok(open === 0, `M8 points over the new river without a bridge: ${open} of ${wet}`);
ok(hi >= 29 && hi <= 30.5, `deck over the river ${lo.toFixed(1)} .. ${hi.toFixed(1)} m above the sea`);
ok(g <= 0.0401, `steepest step ${(100 * g).toFixed(2)} %`);
ok(poke === 0, `ground poking into the deck: ${poke} points`);
console.log(fails ? 'FAILED' : 'ALL OK');
process.exit(fails ? 1 : 0);
