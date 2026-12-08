// Dev: print a coarse grid of natural heights. X0 Z0 X1 Z1 STEP
import { TerrainGenerator } from '../../src/terrain/TerrainGenerator';
import { Config } from '../../src/core/Config';
const [x0, z0, x1, z1, st] = ['X0', 'Z0', 'X1', 'Z1', 'STEP'].map((k) => +(process.env[k] ?? 0));
const g = new TerrainGenerator(Config.world.seed); const s = g.makeSample();
let hdr = '       ';
for (let x = x0; x <= x1; x += st) hdr += String(x).padStart(6);
console.log(hdr);
for (let z = z0; z <= z1; z += st) { let row = String(z).padStart(7); for (let x = x0; x <= x1; x += st) { g.sample(x, z, s); row += (Number.isNaN(s.water) || s.h > s.water ? s.h.toFixed(0) : '~' + s.h.toFixed(0)).padStart(6); } console.log(row); }
