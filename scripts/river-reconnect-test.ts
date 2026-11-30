// RIVER R2b test: npx tsx scripts/river-reconnect-test.ts  (~1-2 min). The main river is continuous and NOTHING under roads / buildings moves.
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { collectCentreSet } from '../src/roads/debug/RoadCentreSet';
import { BUILDING_PLACEMENTS } from '../src/buildings/Placements';
import { FILL_PLACEMENTS } from '../src/buildings/PlacementsFill';
let fails = 0;
const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const g = new TerrainGenerator(Config.world.seed);
const rc: any = g.riverReconnect;
console.log('stats', JSON.stringify(rc.stats), rc.reaches.map((r: any) => `${r.dFrom.toFixed(0)}-${r.dTo.toFixed(0)}`).join(' '));
ok(rc.active, 'planned');
ok(rc.stats.stretches >= 3, `buried stretches found: ${rc.stats.stretches}`);
const a = g.makeSample(), b = g.makeSample();
const diff = (x: number, z: number): boolean => {
  rc.planned = true; g.sample(x, z, a);
  rc.planned = false; g.sample(x, z, b);
  rc.planned = true;
  return Math.abs(a.h - b.h) > 0.02 || Number.isNaN(a.water) !== Number.isNaN(b.water);
};
let bad = 0, tot = 0;
let underDeck = 0;
for (const l of collectCentreSet(g).lines) for (const p of l.pts) {
  tot++;
  if (!diff(p[0], p[1])) continue;
  // under a LIFTED bridge deck the river may be cut (the deck stays where it is, only the ground under it is the river)
  if ((g as any).roads.liftedDeckAt(p[0], p[1])) underDeck++; else bad++;
}
ok(bad === 0, `road centre points changed: ${bad} of ${tot} (${underDeck} more are under a lifted bridge deck, allowed)`);
let bb = 0;
const all = [...BUILDING_PLACEMENTS, ...FILL_PLACEMENTS];
for (const p of all) if (diff(p.x, p.z)) bb++;
ok(bb === 0, `building centres changed: ${bb} of ${all.length}`);
// continuity: every centre-line point of the main river (above the sea mouth) is wet
const path: number[] = rc.mainPath();
const segs = g.rivers.segments;
let dry = 0, n = 0, worst = 0;
const dryPts: number[][] = [];
for (const si of path) {
  const s = segs[si];
  if (Math.min(s.wsA, s.wsB) < Config.terrain.river.reconnect.minWaterLevel) continue;
  for (let t = 0; t < 1; t += 20 / s.len) {
    const x = s.ax + (s.bx - s.ax) * t, z = s.az + (s.bz - s.az) * t;
    g.sample(x, z, a); n++;
    const wet = !Number.isNaN(a.water) && a.water > a.h + 0.2;
    // a road deck / bridge over the river keeps the ground of the road: those points are not counted
    if (!wet) { dryPts.push([x, z]); dry++; worst = Math.max(worst, a.h - (Number.isNaN(a.water) ? 0 : a.water)); }
  }
}
console.log(`main river centre points ${n}, dry ${dry}, worst ground above water ${worst.toFixed(1)} m`);
// the points that stay dry must be caused by a ROAD (its own embankment, the layer never touches road ground): nearest road centre < 80 m
const roadsB = collectCentreSet(g).lines.filter((l) => l.source === 'built');
let notRoad = 0;
for (const q of dryPts) { let bd = 1e9; for (const l of roadsB) for (const p of l.pts) bd = Math.min(bd, Math.hypot(p[0] - q[0], p[1] - q[1])); if (bd > 80) notRoad++; }
ok(notRoad === 0, `dry points NOT caused by a road: ${notRoad} (dry total ${dry}, was ~${Math.round(rc.stats.lengthM / 20)} before)`);
console.log(fails ? 'FAILED' : 'ALL OK');
process.exit(fails ? 1 : 0);
