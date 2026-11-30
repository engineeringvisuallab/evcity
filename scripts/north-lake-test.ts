// RIVER R3 test: npx tsx scripts/north-lake-test.ts. The lake inside the north hill: water there, nothing that exists is touched.
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { NORTH_LAKE_POLY } from '../src/terrain/BigWater';
let fails = 0;
const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const g: any = new TerrainGenerator(Config.world.seed);
const bw = g.bigWater;
const NL = Config.terrain.bigWater.northLake;
console.log('stats', JSON.stringify(bw.stats));
ok(bw.stats.northLakeAreaM2 > 1e5, `north lake area ${(bw.stats.northLakeAreaM2 / 1e6).toFixed(2)} km2`);
const a = g.makeSample(), b = g.makeSample();
const diff = (x: number, z: number): boolean => {
  bw.planned = true; g.sample(x, z, a);
  bw.planned = false; g.sample(x, z, b);
  bw.planned = true;
  return Math.abs(a.h - b.h) > 0.02 || Number.isNaN(a.water) !== Number.isNaN(b.water);
};
let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
for (const [x, z] of NORTH_LAKE_POLY) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
const m = NL.wall + 20;
let changedBlocked = 0, changed = 0, tot = 0;
for (let x = x0 - m; x <= x1 + m; x += 20) for (let z = z0 - m; z <= z1 + m; z += 20) { tot++; if (diff(x, z)) { changed++; if (g.bwBlocked(x, z)) changedBlocked++; } }
ok(changedBlocked === 0, `changed ground where something exists: ${changedBlocked} (changed ${changed} of ${tot} grid points)`);
// lake: inside the outline, water at level and ground below it
const inside = (x: number, z: number): boolean => { let c = false; const P = NORTH_LAKE_POLY; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
let wet = 0, inN = 0;
for (let x = x0; x <= x1; x += 20) for (let z = z0; z <= z1; z += 20) if (inside(x, z)) { inN++; g.sample(x, z, a); if (Math.abs(a.water - NL.level) < 0.01 && a.h < NL.level - 0.2) wet++; }
ok(wet / inN > 0.97, `lake points wet: ${wet} of ${inN}`);
// the rim: natural hill goes on above the water just outside the wall
let low = 0;
for (const [x, z] of NORTH_LAKE_POLY) { g.sample(x, z, a); if (!(a.water >= NL.level - 0.01)) low++; }
ok(low === 0, `outline vertices without water: ${low}`);
console.log(fails ? 'FAILED' : 'ALL OK');
process.exit(fails ? 1 : 0);
