// BIG WATER test: npx tsx scripts/bigwater-test.ts  (~1 min). Checks the late layer changes NOTHING under roads / buildings / pads.
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { collectCentreSet } from '../src/roads/debug/RoadCentreSet';
import { BUILDING_PLACEMENTS } from '../src/buildings/Placements';
import { FILL_PLACEMENTS } from '../src/buildings/PlacementsFill';
let fails = 0;
const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const g = new TerrainGenerator(Config.world.seed);
const bw: any = g.bigWater;
console.log('stats', JSON.stringify(bw.stats));
ok(bw.active, 'planned');
// RIVER PLAN: the designed rivers are wide already (BigWater leaves them alone), so the old extra area is smaller
ok(bw.stats.extraAreaM2 > (Config.terrain.river.plan.enabled ? (Config.terrain.river.plan.v3 ? 2e4 : 2e5) : 4e5), `extra river water ${(bw.stats.extraAreaM2 / 1e6).toFixed(2)} km2`);
ok(bw.stats.lakeAreaM2 > 4e5, `hill lake ${(bw.stats.lakeAreaM2 / 1e6).toFixed(2)} km2`);
const a = g.makeSample(), b = g.makeSample();
const diff = (x: number, z: number): boolean => {
  bw.planned = true; g.sample(x, z, a);
  bw.planned = false; g.sample(x, z, b);
  bw.planned = true;
  return Math.abs(a.h - b.h) > 0.02 || Number.isNaN(a.water) !== Number.isNaN(b.water);
};
let bad = 0, tot = 0;
for (const l of collectCentreSet(g).lines) for (const p of l.pts) { tot++; if (diff(p[0], p[1])) bad++; }
ok(bad === 0, `road centre points changed: ${bad} of ${tot}`);
let bb = 0;
const all = [...BUILDING_PLACEMENTS, ...FILL_PLACEMENTS];
for (const p of all) if (diff(p.x, p.z)) bb++;
ok(bb === 0, `building centres changed: ${bb} of ${all.length}`);
console.log(fails ? 'FAILED' : 'ALL OK');
process.exit(fails ? 1 : 0);
