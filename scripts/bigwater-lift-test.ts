// BIG WATER step B3: the lifted bridges (Config.terrain.bigWater.bridges) drive test. npx tsx scripts/bigwater-lift-test.ts
// For every target: the road climbs smoothly (grade <= maxGrade), the ground beside the approach follows the road (embankment), the ground under the deck stays 0.5 m below
// the slab, the river water is under the deck, and the bridge record (i0 / i1 / length / clearance) is consistent.
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
let fails = 0;
const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const g = new TerrainGenerator(Config.world.seed);
const s = g.makeSample();
console.log(g.bridgeLog.join('\n'));
ok(g.bridgeLog.every((l) => !l.includes('not found') && !l.includes('skipped')), 'every target was lifted');
for (const t of Config.terrain.bigWater.bridges) {
  const b = (g.roads.bridges as any[]).filter((q) => (g.roads.roads[q.roadId] as any).name === t.road).sort((p, q) => Math.hypot(p.centerX - t.x, p.centerZ - t.z) - Math.hypot(q.centerX - t.x, q.centerZ - t.z))[0];
  const r: any = g.roads.roads[b.roadId];
  const tag = `${t.road} (${t.x}, ${t.z})`;
  ok(b.lengthM === (b.i1 - b.i0) * r.step, `${tag}: bridge record length ${b.lengthM} m = points ${b.i0}..${b.i1}`);
  let bad = 0, worst = 0;
  for (let k = b.i0 - 40; k <= b.i1 + 40; k++) {
    if (k < 1 || k >= r.xs.length) continue;
    const gr = Math.abs(r.ys[k] - r.ys[k - 1]) / r.step;
    worst = Math.max(worst, gr);
    if (gr > r.maxGrade + 1e-6) bad++;
  }
  ok(bad === 0, `${tag}: no grade above maxGrade ${r.maxGrade} (worst ${(worst * 100).toFixed(1)} %)`);
  let hang = 0, rise = 0, wet = 0, dry = 0;
  for (let k = b.i0; k <= b.i1; k++) {
    g.sample(r.xs[k], r.zs[k], s);
    if (s.h > r.ys[k] - 0.5) rise++;
    if (!Number.isNaN(s.water) && s.h < s.water) { wet++; if (s.water > r.ys[k] - 2) hang++; } else dry++;
  }
  ok(rise === 0, `${tag}: under the deck the ground stays 0.5 m below the slab (bad ${rise} of ${b.i1 - b.i0 + 1})`);
  ok(hang === 0, `${tag}: water is at least 2 m under the deck (wet points ${wet}, dry ${dry})`);
  // approach: ground at the road centreline follows the road within 0.35 m for the 12 points beyond each end
  let off = 0;
  for (const side of [-1, 1]) for (let q = 1; q <= 12; q++) {
    const k = side < 0 ? b.i0 - q : b.i1 + q;
    if (k < 0 || k >= r.xs.length || r.bridgeOf[k] >= 0) continue;
    g.sample(r.xs[k], r.zs[k], s);
    if (Math.abs(s.h - r.ys[k]) > 0.35) off++;
  }
  ok(off === 0, `${tag}: road ground follows the road beyond both ends (bad ${off})`);
  ok(b.clearanceM >= 5, `${tag}: clearance ${b.clearanceM.toFixed(1)} m`);
}
console.log(fails ? 'FAILED' : 'ALL OK');
process.exit(fails ? 1 : 0);
