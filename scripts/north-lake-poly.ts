import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
const g: any = new TerrainGenerator(Config.world.seed);
const L = 170, cx = -1000, cz = -3540, N = 24, RMAX = 340, RMIN = 100, GAP = 100; // GAP = wall 70 + 30 m margin
const r: number[] = [];
for (let k = 0; k < N; k++) {
  const a = (k / N) * 2 * Math.PI, dx = Math.cos(a), dz = Math.sin(a);
  let blocked = 1e9;
  for (let d = 0; d <= RMAX + GAP + 60; d += 10) if (g.bwBlocked(cx + dx * d, cz + dz * d)) { blocked = d; break; }
  let low = 1e9;
  for (let d = 0; d <= RMAX; d += 10) if (g.baseHeightAt(cx + dx * d, cz + dz * d) < L + 25) { low = d; break; } // the rim must stay in high ground (a lake INSIDE the hill, no dam)
  r.push(Math.max(RMIN, Math.min(RMAX, blocked - GAP, low)));
}
// smooth (min of neighbours first, so a narrow gap never gets wider)
const r2 = r.map((v, i) => Math.min(v, 0.5 * v + 0.25 * (r[(i + 1) % N] + r[(i + N - 1) % N]) + 20));
// make sure that along EVERY edge (not only along the rays) nothing that exists is within GAP m: shrink the vertices next to a bad edge point
const near = (x: number, z: number): boolean => { if (g.bwBlocked(x, z)) return true; for (let q = 0; q < 16; q++) { const a = (q / 16) * 2 * Math.PI; if (g.bwBlocked(x + Math.cos(a) * GAP, z + Math.sin(a) * GAP)) return true; } return false; };
const vx = (k: number) => cx + Math.cos((k / N) * 2 * Math.PI) * r2[k], vz = (k: number) => cz + Math.sin((k / N) * 2 * Math.PI) * r2[k];
for (let it = 0; it < 60; it++) {
  let bad = false;
  for (let k = 0; k < N; k++) {
    const k2 = (k + 1) % N;
    for (let t = 0; t <= 1.0001; t += 0.1) {
      if (near(vx(k) + (vx(k2) - vx(k)) * t, vz(k) + (vz(k2) - vz(k)) * t)) { r2[k] = Math.max(60, r2[k] - 15); r2[k2] = Math.max(60, r2[k2] - 15); bad = true; break; }
    }
  }
  if (!bad) break;
}
const poly = r2.map((v, k) => { const a = (k / N) * 2 * Math.PI; return [Math.round(cx + Math.cos(a) * v), Math.round(cz + Math.sin(a) * v)]; });
console.log('R', r2.map((v) => Math.round(v)).join(' '));
console.log(JSON.stringify(poly));
// rim height vs level
console.log('rim natural heights', poly.map((p) => Math.round(g.baseHeightAt(p[0], p[1]))).join(' '));
process.exit(0);
