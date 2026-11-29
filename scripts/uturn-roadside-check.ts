// STEP 5 (2026-11-29): DRY check: what stands inside / beside the footprint of every U-turn unit (median lamps, street lamps, street trees, tree pits, old raised median, old footpath, placed buildings),
// and which units lie in a built-up (ZONE) stretch of an R4 road. Changes NOTHING.
// Run: node --experimental-transform-types --import ./scripts/reg.mjs scripts/uturn-roadside-check.ts [outdir]
import { writeFileSync } from 'node:fs';
import { Config } from '../src/core/Config';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { unitGeometry, utEligible } from '../src/roads/UTurnUnits';
import type { V2 } from '../src/roads/UTurnUnits';
import { planMedianLamps } from '../src/roads/Planting';
import { planStreetLights } from '../src/environment/StreetLights';
import { planCityTrees } from '../src/roads/Roadside';
import { planMedians, MS } from '../src/roads/MedianPlan';
import { planFootpaths, FS } from '../src/roads/FootpathPlan';
import { placementContains } from '../src/buildings/Placements';
import { getWorldZoneAt, BUILT_UP_KINDS } from '../src/city/WorldZones';

const out = process.argv[2] ?? 'docs';
const gen: any = new TerrainGenerator(Config.world.seed);
const roads: any = gen.roads;
const units: any[] = roads.uturnUnits ?? [];
const byId = new Map<number, any>(roads.roads.map((r: any) => [r.id, r]));
const lines: string[] = []; const L = (m: string): void => { lines.push(m); console.log(m); };
const MARGIN = 3; // m beyond the footprint polygon: a pole / trunk this close is in the way of a car (kerb lane 9.9 m, outer edge 11.5 + 2.15)
const inside = (pt: V2, p: V2[]): boolean => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > pt[1]) !== (p[j][1] > pt[1]) && pt[0] < ((p[j][0] - p[i][0]) * (pt[1] - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const dEdge = (pt: V2, p: V2[]): number => { let m = Infinity; for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length]; const dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dz) / l2)); m = Math.min(m, Math.hypot(pt[0] - a[0] - t * dx, pt[1] - a[1] - t * dz)); } return m; };
const near = (pt: V2, p: V2[], mg: number): boolean => inside(pt, p) || dEdge(pt, p) <= mg;

L(`U-TURN UNITS vs ROADSIDE (Step 5, DRY): ${units.length} units built in the network; margin ${MARGIN} m beyond the footprint`);
if (units.length === 0) { L('NO UNITS in roads.uturnUnits (Config.roads.uturnUnit.enabled / autoJunction.enabled off?)'); process.exit(1); }
const lamps = planMedianLamps(roads), lights = planStreetLights(roads), city = planCityTrees(roads), med = planMedians(roads), foot = planFootpaths(roads);
L(`planners: median lamps ${lamps.length}, street lights ${lights.length}, street trees ${city.trees.length / 8}, tree pits ${city.pits.length / 4}, median runs ${med.runs.length}, footpath runs ${foot.runs.length}`);
const tot = { medLamp: 0, light: 0, tree: 0, pit: 0, med: 0, foot: 0, bld: 0 };
const rows: string[] = [];
for (const u of units) {
  const r = byId.get(u.roadId); const g = unitGeometry(r, u); const fp = g.footprint;
  let medLamp = 0, light = 0, tree = 0, pit = 0, med0 = 0, foot0 = 0, bld = 0;
  for (const q of lamps) if (near([q.x, q.z], fp, MARGIN)) medLamp++;
  for (const q of lights) if (near([q.x, q.z], fp, MARGIN)) light++;
  for (let i = 0; i + 7 < city.trees.length; i += 8) if (near([city.trees[i], city.trees[i + 2]], fp, MARGIN)) tree++;
  for (let i = 0; i + 3 < city.pits.length; i += 4) if (near([city.pits[i], city.pits[i + 2]], fp, MARGIN)) pit++;
  for (const run of med.runs) if (run.roadId === u.roadId) for (let k = 0; k < run.n; k++) if (near([run.p[k * MS], run.p[k * MS + 2]], fp, 0)) med0++;
  for (const run of foot.runs) if (run.roadId === u.roadId) for (let k = 0; k < run.n; k++) if (near([run.p[k * FS], run.p[k * FS + 2]], fp, MARGIN)) foot0++;
  // placed buildings: sample the footprint + margin on a 4 m grid
  let xmin = 1e9, xmax = -1e9, zmin = 1e9, zmax = -1e9; for (const p of fp) { xmin = Math.min(xmin, p[0]); xmax = Math.max(xmax, p[0]); zmin = Math.min(zmin, p[1]); zmax = Math.max(zmax, p[1]); }
  for (let x = xmin - MARGIN; x <= xmax + MARGIN; x += 4) for (let z = zmin - MARGIN; z <= zmax + MARGIN; z += 4) if (near([x, z], fp, MARGIN) && placementContains(x, z, 0)) bld++;
  // ZONE (built-up) test, same rule as scripts/centre-use.ts: stations every 10 m over the footprint length, built-up majority
  let builtN = 0, n = 0; const kinds: Record<string, number> = {};
  const ctr = { x: u.x, z: u.z }; const h = getWorldZoneAt(ctr.x, ctr.z); const built = BUILT_UP_KINDS.has(h.kind);
  for (const [qx, qz] of fp.filter((_, i) => i % 4 === 0)) { const hz = getWorldZoneAt(qx, qz); n++; if (BUILT_UP_KINDS.has(hz.kind)) builtN++; kinds[hz.kind] = (kinds[hz.kind] ?? 0) + 1; }
  rows.push(`${u.id} ${u.road.padEnd(6)} s=${u.s.toFixed(0).padStart(5)}  zone ${h.kind.padEnd(12)} ${built ? 'BUILT-UP' : 'open    '} (${builtN}/${n} footprint points built-up)  median lamps ${medLamp}  street lights ${light}  street trees ${tree}  pits ${pit}  old median samples ${med0}  old footpath samples ${foot0}  building cells ${bld}`);
  tot.medLamp += medLamp; tot.light += light; tot.tree += tree; tot.pit += pit; tot.med += med0; tot.foot += foot0; tot.bld += bld;
}
for (const rw of rows) L(rw);
L(`TOTAL  median lamps ${tot.medLamp}  street lights ${tot.light}  street trees ${tot.tree}  pits ${tot.pit}  old median samples ${tot.med}  old footpath samples ${tot.foot}  building cells ${tot.bld}`);
L(`R4 eligible roads: ${utEligible(roads.roads).map((r: any) => `${r.name} halfWidth ${r.halfWidth}`).join(', ')}`);
writeFileSync(`${out}/UTURN_ROADSIDE.txt`, lines.join('\n') + '\n');
process.exit(0);
