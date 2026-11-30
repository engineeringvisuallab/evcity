// SOUTH SEA step 1 (HANDOFF_SEA_SOUTH_BN.md): the 20 km x 10 km sea and its islands (headless, numbers only).
// Run: npx tsx scripts/sea-south-check.ts [outDir]   (writes <outDir>/sea_south_height.bin = Float32 grid 50 m, for the preview picture)
import { writeFileSync } from 'node:fs';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { SEA_ISLANDS } from '../src/terrain/SeaIslands';
import { insidePlayable, isChunkInRange, playableOvershoot, PLAY_BOX } from '../src/world/WorldGrid';

const outDir = process.argv[2] ?? '/tmp';
let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
Config.world.seaAll.enabled = false; // this check is about the 10 km x 10 km south sea alone (the 20 x 30 km SEA ALL map has its own test: sea-all-test.ts)
const SS = Config.world.southSea;
const gen = new TerrainGenerator(Config.world.seed);
const o = { h: 0, water: NaN, fx: 0, fz: 0 };
const h = (x: number, z: number): number => { gen.sampleGround(x, z, o); return o.h; };

// 1 bounds / chunk grid
ok(SS.enabled && SS.x1 - SS.x0 === 10_000 && SS.z1 - SS.z0 === 10_000, `sea rectangle 10 km x 10 km (x ${SS.x0}..${SS.x1}, z ${SS.z0}..${SS.z1})`);
ok(insidePlayable(0, 0) && insidePlayable(4500, 14000) && insidePlayable(-4900, 5200) && insidePlayable(4900, 3000) && !insidePlayable(5100, 3000) && !insidePlayable(0, 15100) && !insidePlayable(5100, 10000) && !insidePlayable(-5100, 10000), 'playable area = 10 km east-west x 20 km north-south (x -5000..5000, z -5000..15000)');
const po = playableOvershoot(0, 15100, 0);
ok(po.x === 0 && Math.abs(po.z - 100) < 1e-9, `overshoot at the south edge = ${po.z} m`);
ok(isChunkInRange(0, 30) && isChunkInRange(0, 39) && !isChunkInRange(-10, 39) && !isChunkInRange(29, 30) && !isChunkInRange(-20, 30) && isChunkInRange(0, 0), 'chunk grid reaches the south sea');
ok(PLAY_BOX.x0 === -5_000 && PLAY_BOX.x1 === 5_000 && PLAY_BOX.z0 === -5_000 && PLAY_BOX.z1 === 15_000, 'play box -5000..5000 x -5000..15000');

// 2 old square unchanged (z < 5200): compare with the switch off
const pts: [number, number][] = [];
let s = 12345;
const rnd = (): number => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
for (let i = 0; i < 4000; i++) pts.push([(rnd() * 2 - 1) * 5000, -5000 + rnd() * 10200]);
const on = pts.map(([x, z]) => h(x, z));
SS.enabled = false;
const off = pts.map(([x, z]) => h(x, z));
SS.enabled = true;
let diff = 0;
for (let i = 0; i < pts.length; i++) diff = Math.max(diff, Math.abs(on[i] - off[i]));
ok(diff === 0, `old 10 km square (4000 random points up to z 5200) identical with the sea switch on / off (max diff ${diff})`);
ok(Math.abs(h(-1400, 4050) - (h(-1400, 4050))) < 1e-9 && h(-1400, 4050) > 5, `main island centre still land (${h(-1400, 4050).toFixed(1)} m)`);

// 3 grid 50 m over the sea
const STEP = 50, NX = (SS.x1 - SS.x0) / STEP, NZ = (SS.z1 - SS.z0) / STEP;
const grid = new Float32Array(NX * NZ);
let minH = Infinity, maxH = -Infinity;
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const v = h(SS.x0 + (i + 0.5) * STEP, SS.z0 + (j + 0.5) * STEP);
  grid[j * NX + i] = v;
  minH = Math.min(minH, v); maxH = Math.max(maxH, v);
}
writeFileSync(`${outDir}/sea_south_height.bin`, Buffer.from(grid.buffer));
console.log(`grid ${NX} x ${NZ}, height ${minH.toFixed(1)} .. ${maxH.toFixed(1)} m`);
ok(minH > -140 && minH < -60, `deepest sea floor ${minH.toFixed(1)} m (between -140 and -60)`);
ok(maxH > 30 && maxH < 80, `highest island point ${maxH.toFixed(1)} m (the hilly island / sea stacks)`);

// 4 land islands: connected components of h > 0.6
const LAND = 0.6;
const comp = new Int32Array(NX * NZ).fill(-1);
const comps: { n: number; sx: number; sz: number; peak: number; minI: number; maxI: number; minJ: number; maxJ: number }[] = [];
for (let j0 = 0; j0 < NZ; j0++) for (let i0 = 0; i0 < NX; i0++) {
  if (grid[j0 * NX + i0] <= LAND || comp[j0 * NX + i0] >= 0) continue;
  const id = comps.length;
  const c = { n: 0, sx: 0, sz: 0, peak: -Infinity, minI: i0, maxI: i0, minJ: j0, maxJ: j0 };
  const st = [j0 * NX + i0];
  comp[j0 * NX + i0] = id;
  while (st.length) {
    const k = st.pop()!;
    const i = k % NX, j = (k - i) / NX;
    c.n++; c.sx += i; c.sz += j; c.peak = Math.max(c.peak, grid[k]);
    c.minI = Math.min(c.minI, i); c.maxI = Math.max(c.maxI, i); c.minJ = Math.min(c.minJ, j); c.maxJ = Math.max(c.maxJ, j);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ) continue;
      const nk = nj * NX + ni;
      if (grid[nk] > LAND && comp[nk] < 0) { comp[nk] = id; st.push(nk); }
    }
  }
  comps.push(c);
}
console.log(`land bodies in the south sea: ${comps.length}`);
let touching = 0;
for (const c of comps) {
  const km2 = (c.n * STEP * STEP) / 1e6;
  const cx = SS.x0 + (c.sx / c.n + 0.5) * STEP, cz = SS.z0 + (c.sz / c.n + 0.5) * STEP;
  const near = SEA_ISLANDS.map((d) => ({ d, k: Math.min(...d.paths.flat().map((p) => Math.hypot(p[0] - cx, p[1] - cz))) })).sort((a, b) => a.k - b.k)[0].d;
  const x0 = SS.x0 + c.minI * STEP, x1 = SS.x0 + (c.maxI + 1) * STEP, z0 = SS.z0 + c.minJ * STEP, z1 = SS.z0 + (c.maxJ + 1) * STEP;
  if (x0 < SS.x0 + 500 || x1 > SS.x1 - 500 || z0 < SS.z0 + 500 || z1 > SS.z1 - 500) touching++;
  if (km2 >= 0.05) console.log(`  ${near.nameEn.padEnd(18)} ${km2.toFixed(2).padStart(6)} km2  peak ${c.peak.toFixed(1).padStart(5)} m  box ${(x1 - x0).toFixed(0)} x ${(z1 - z0).toFixed(0)} m`);
}
ok(comps.filter((c) => (c.n * STEP * STEP) / 1e6 >= 0.05).length >= SEA_ISLANDS.length, `at least ${SEA_ISLANDS.length} island groups of 0.05 km2 or more`);
ok(touching === 0, `no island within 500 m of the sea edge (${touching} too close)`);

// 5 every island is really on the map, with land at its spine
for (const d of SEA_ISLANDS) {
  const p = d.paths[0][Math.floor(d.paths[0].length / 2)];
  const hh = h(p[0], p[1]);
  ok(hh > 0.6 || !!d.lakes || !!d.shallows, `${d.nameEn}: spine point (${p[0]}, ${p[1]}) is ${hh > 0.6 ? 'land' : 'water (lagoon / ring)'} (${hh.toFixed(1)} m)`);
  ok(d.paths.every((pa) => pa.every(([x, z, r]) => x - r > SS.x0 + 800 && x + r < SS.x1 - 800 && z - r > SS.z0 + 400 && z + r < SS.z1 - 800)), `${d.nameEn}: inside the sea with room to the edge`);
}

// 6 water flag: sea cells carry the sea level, island land does not
gen.sampleGround(0, 14000, o);
ok(o.water === Config.terrain.seaLevel, 'open sea has the water level');

console.log(fails === 0 ? 'ALL PASS' : `${fails} FAIL`);
process.exit(fails === 0 ? 0 : 1);
