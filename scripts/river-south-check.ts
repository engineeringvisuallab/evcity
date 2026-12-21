// RS-1 check: npx tsx scripts/river-south-check.ts  (southern river mouth: wet, joined to the sea, nothing else raised)
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { SOUTH_RIVER, southRiverDist, userRiverDist } from '../src/terrain/UserRiver';
import { walkBanks } from '../src/park/RiverWalk';
let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const t = new TerrainGenerator(Config.world.seed), a = t.makeSample(), b = t.makeSample();
const both = (x: number, z: number): void => { SOUTH_RIVER.enabled = true; t.sample(x, z, a); SOUTH_RIVER.enabled = false; t.sample(x, z, b); SOUTH_RIVER.enabled = true; };
const wet = (s: typeof a): boolean => !Number.isNaN(s.water) && s.h < s.water;
const S = 8, X0 = -1000, Z0 = 1200, NX = 180, NZ = 240;
const H = new Float64Array(NX * NZ), W = new Float64Array(NX * NZ);
let inN = 0, inWet = 0, raised = 0, userChanged = 0;
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const x = X0 + i * S, z = Z0 + j * S, k = j * NX + i;
  both(x, z);
  H[k] = a.h; W[k] = a.water;
  if (southRiverDist(x, z) < -8) { inN++; if (wet(a)) inWet++; }
  if (a.h > b.h + 0.02) raised++;
  if (userRiverDist(x, z) < 0 && (Math.abs(a.h - b.h) > 0.02 || !Object.is(a.water, b.water))) userChanged++;
}
ok(inWet / inN > 0.97, `wet inside the lines ${((100 * inWet) / inN).toFixed(1)} % of ${((inN * S * S) / 1e6).toFixed(3)} km2`);
ok(raised === 0, `grid points raised: ${raised}`);
ok(userChanged === 0, `user river points changed: ${userChanged}`);
// flood fill from the sea through wet cells
const isWet = (k: number): boolean => !Number.isNaN(W[k]) && H[k] < W[k];
const seen = new Uint8Array(NX * NZ), q: number[] = [];
for (let k = 0; k < NX * NZ; k++) if (isWet(k) && W[k] < 0.05 && k % NX === 0) { seen[k] = 1; q.push(k); }
let top = false;
while (q.length) {
  const k = q.pop()!, i = k % NX, j = (k / NX) | 0;
  if (userRiverDist(X0 + i * S, Z0 + j * S) < 0) top = true;
  for (const m of [i > 0 ? k - 1 : -1, i < NX - 1 ? k + 1 : -1, k - NX, k + NX]) if (m >= 0 && m < NX * NZ && !seen[m] && isWet(m) && Math.abs(W[m] - W[k]) < 1.5) { seen[m] = 1; q.push(m); }
}
ok(top, 'water is joined: sea -> southern mouth -> user river');
let walk = 0, walkN = 0;
for (const bank of walkBanks()) for (const p of bank) { if (p.z < 1250) continue; for (const d of [0, 1.5]) { both(p.x + p.nx * d, p.z + p.nz * d); walkN++; if (Math.abs(a.h - b.h) > 0.05) walk++; } }
ok(walk === 0, `walkway ground points changed: ${walk} of ${walkN}`);
// water walls: a wet point beside dry ground that is > 1 m lower than the water (new ones only)
const walls = (on: boolean): number => {
  SOUTH_RIVER.enabled = on;
  let n = 0;
  for (let x = -950; x <= 330; x += 6) for (let z = 1280; z <= 2990; z += 6) {
    t.sample(x, z, a);
    if (!wet(a)) continue;
    for (const [dx, dz] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) { t.sample(x + dx, z + dz, b); if (!wet(b) && b.h < a.water - 1) { n++; break; } }
  }
  SOUTH_RIVER.enabled = true;
  return n;
};
const w1 = walls(true), w0 = walls(false);
console.log('water-edge walls (info): new world', w1, 'old world', w0);
// what stands in the new water (for RS-2 .. RS-5)
const { FILL_PLACEMENTS } = await import('../src/buildings/PlacementsFill');
const { BUILDING_PLACEMENTS } = await import('../src/buildings/Placements');
console.log('buildings inside the lines', [...FILL_PLACEMENTS, ...BUILDING_PLACEMENTS].filter((p) => southRiverDist(p.x, p.z) < 0).length);
console.log(fails ? 'FAILED' : 'ALL OK');
process.exit(fails ? 1 : 0);
