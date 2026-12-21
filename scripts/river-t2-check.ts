// T2 check: npx tsx scripts/river-t2-check.ts
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { VACANT_PLOTS } from '../src/buildings/PlacementsVacant';
const g: any = new TerrainGenerator(Config.world.seed);
const R = (n: string) => g.roads.roads.find((r: any) => r.name === n), m = R('R6-RVW1');
const near = (x: number, z: number, r = m) => { let b = 1e9, y = 0; for (let k = 1; k < r.xs.length; k++) { const ax = r.xs[k-1], az = r.zs[k-1], dx = r.xs[k]-ax, dz = r.zs[k]-az, t = Math.max(0, Math.min(1, ((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))), d = Math.hypot(ax+dx*t-x, az+dz*t-z); if (d < b) { b = d; y = r.ys[k-1] + (r.ys[k]-r.ys[k-1])*t; } } return { d: b, y }; };
for (const n of ['R2-18', 'SH-23+24', 'SH-21+22', 'L-31', 'C-5', 'R2-19']) {
  const r = R(n), e = n === 'R2-19' ? 0 : r.xs.length - 1, t = near(r.xs[e], r.zs[e]);
  let gr = 0; for (let i = 1; i < r.xs.length; i++) if (n !== 'R2-19' ? r.cum[i] > r.length - 120 : r.cum[i] < 160) gr = Math.max(gr, Math.abs(r.ys[i]-r.ys[i-1]) / (r.cum[i]-r.cum[i-1]));
  console.log(n, 'end', Math.round(r.xs[e]), Math.round(r.zs[e]), 'gap', t.d.toFixed(1), 'level diff', (r.ys[e]-t.y).toFixed(2), 'grade near end %', (gr*100).toFixed(1));
}
const hit = (VACANT_PLOTS as any[]).filter((p) => p.poly.some((q: number[]) => near(q[0], q[1]).d < m.halfWidth + m.shoulder));
console.log('vacant plots on R6-RVW1:', hit.length, hit.map((p) => p.id).join(' '));
