// Engineering site check (default eng-campus; AREA=eng-steel for the steel mill). Numbers only, NO game file is changed.
// Run: npx tsx scripts/campus-site-check.ts
// Looks for the flattest dry pad (W x H m) inside eng-campus that keeps >= MIN_ROAD m from every road and >= 40 m from the area edge.
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { ENGINEERING_AREAS } from '../src/city/EngineeringZones';

const W = +(process.env.W ?? 330), H = +(process.env.H ?? 220), MIN_ROAD = +(process.env.MIN_ROAD ?? 45), EDGE = +(process.env.EDGE ?? 40);
const a = ENGINEERING_AREAS.find((x) => x.id === (process.env.AREA ?? 'eng-campus'))!;
console.log('area', a.id, a.x0, a.z0, a.x1, a.z1);
const g = new TerrainGenerator(Config.world.seed);
const s = g.makeSample();
const roads = (g.roads.roads as any[]).filter((r) => r.xs.some((x: number, i: number) => x > a.x0 - 80 && x < a.x1 + 80 && r.zs[i] > a.z0 - 80 && r.zs[i] < a.z1 + 80));
console.log('roads in / near the area:', roads.map((r) => `${r.id}(${r.name ?? r.kind}, halfWidth ${r.halfWidth})`).join('; '));
let rail = 1e9;
for (const e of g.rail.edges) for (let i = 0; i < e.xs.length; i++) rail = Math.min(rail, Math.hypot(Math.max(a.x0 - e.xs[i], e.xs[i] - a.x1, 0), Math.max(a.z0 - e.zs[i], e.zs[i] - a.z1, 0)));
console.log('rail clearance to the area edge (m):', rail.toFixed(0));
const res: { cx: number; cz: number; road: number; relief: number }[] = [];
for (let cx = a.x0 + EDGE + W / 2; cx <= a.x1 - EDGE - W / 2; cx += 10) for (let cz = a.z0 + EDGE + H / 2; cz <= a.z1 - EDGE - H / 2; cz += 10) {
  let md = 1e9;
  for (const r of roads) for (let i = 0; i < r.xs.length; i++) md = Math.min(md, Math.hypot(Math.max(Math.abs(r.xs[i] - cx) - W / 2, 0), Math.max(Math.abs(r.zs[i] - cz) - H / 2, 0)) - (r.halfWidth ?? 0));
  let lo = 1e9, hi = -1e9, wet = 0;
  for (let z = cz - H / 2; z <= cz + H / 2; z += 15) for (let x = cx - W / 2; x <= cx + W / 2; x += 15) { g.sampleNatural(x, z, s); lo = Math.min(lo, s.h); hi = Math.max(hi, s.h); if (!Number.isNaN(s.water) && s.h <= s.water + 0.5) wet++; }
  if (wet === 0 && md >= MIN_ROAD) res.push({ cx, cz, road: +md.toFixed(0), relief: +(hi - lo).toFixed(1) });
}
res.sort((p, q) => p.relief - q.relief || q.road - p.road);
console.log(`candidate pads ${W}x${H} m (dry, road clear >= ${MIN_ROAD} m from the road EDGE): ${res.length}`);
for (const r of res.slice(0, 6)) console.log(' ', JSON.stringify(r));
console.log(res.length ? 'RESULT PASS (a pad fits)' : 'RESULT FAIL (no pad fits: make it smaller)');
