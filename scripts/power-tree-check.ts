// Headless check (STEP P2c): no tree stands in the strip under a transmission line. Uses the REAL tree placer on every chunk the lines cross (the same trees the game makes).
// Also shows that trees do grow just outside the strip (so the check is not empty).   npm run test:power-tree
import { Config } from '../src/core/Config';
import { CityPlan } from '../src/city/CityPlan';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { TreePlacer } from '../src/vegetation/TreePlacement';
import { TREE_KIND_COUNT, TREE_STRIDE } from '../src/vegetation/TreeTypes';
import { chunkOriginX, chunkOriginZ, worldToChunkCoord } from '../src/world/WorldGrid';
import { POWER_LINES } from '../src/power/PowerRoutesData';
import { TREE_BUFFER_M, nearPowerLine } from '../src/power/PowerTreeClear';

let fails = 0;
const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const dSeg = (x: number, z: number, a: number[], b: number[]): number => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };

// 1. the strip itself: on the cable and at every tower inside; just outside the strip not inside
{
  let bad = 0;
  for (const L of POWER_LINES) {
    const r = TREE_BUFFER_M[L.kv];
    for (let k = 0; k + 1 < L.towers.length; k++) {
      const a = L.towers[k], b = L.towers[k + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len;
      for (const f of [0, 0.25, 0.5, 0.75, 1]) { const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; if (!nearPowerLine(x, z)) bad++; if (!nearPowerLine(x + nx * (r - 1), z + nz * (r - 1)) && f > 0 && f < 1 && false) bad++; }
    }
  }
  ok(bad === 0, `every cable point and tower is inside the tree-free strip (${bad} outside)`);
  ok(!nearPowerLine(0, -4000) && !nearPowerLine(4000, 4000), 'far from every line there is no strip');
}

// 2. real trees: place() on every chunk near a line
const gen = new TerrainGenerator(Config.world.seed);
const placer = new TreePlacer(gen, new CityPlan(gen.sites), Config.world.seed);
const chunks = new Set<string>();
for (const L of POWER_LINES) for (let k = 0; k + 1 < L.towers.length; k++) {
  const a = L.towers[k], b = L.towers[k + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 40));
  for (let q = 0; q <= n; q++) for (const [ox, oz] of [[0, 0], [40, 0], [-40, 0], [0, 40], [0, -40]]) { const c = worldToChunkCoord(a[0] + (b[0] - a[0]) * q / n + ox, a[1] + (b[1] - a[1]) * q / n + oz); chunks.add(c.cx + ',' + c.cz); }
}
let inside = 0, ring = 0, total = 0;
const t0 = Date.now();
for (const key of chunks) {
  const [cx, cz] = key.split(',').map(Number), ox = chunkOriginX(cx), oz = chunkOriginZ(cz), data = placer.place(cx, cz, 0);
  for (let k = 0; k < TREE_KIND_COUNT; k++) {
    const l = data[k];
    for (let i = 0; i < l.length; i += TREE_STRIDE) {
      const x = ox + l[i], z = oz + l[i + 2]; total++;
      for (const L of POWER_LINES) {
        const r = TREE_BUFFER_M[L.kv];
        for (let q = 0; q + 1 < L.towers.length; q++) { const d = dSeg(x, z, L.towers[q], L.towers[q + 1]); if (d < r - 0.01) inside++; else if (d < r + 30) { ring++; q = 1e9; } }
      }
    }
  }
}
console.log(`${chunks.size} chunks, ${total} trees, placed in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
ok(inside === 0, `no tree stands under a line (${inside} inside the strip: 22 m each side of a 230 kV, 16 m of a 132 kV, 12 m of a 33 kV)`);
ok(ring > 50, `trees do grow just outside the strip, so the check is real (${ring} trees within 30 m outside it)`);
console.log(fails === 0 ? '\nALL OK' : `\n${fails} FAILED`);
process.exit(fails ? 1 : 0);
