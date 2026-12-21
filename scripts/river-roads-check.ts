// RIVER ROADS check: npx tsx scripts/river-roads-check.ts  (world with the switch off vs on)
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
const make = (on: boolean) => { (Config.roads as any).riverRoads.enabled = on; return new TerrainGenerator(Config.world.seed) as any; };
const a = make(false), b = make(true);
let fail = 0; const ok = (n: string, v: boolean, d = '') => { console.log(v ? 'PASS' : 'FAIL', n, d); if (!v) fail++; };
const mine = b.roads.roads.filter((r: any) => String(r.name).startsWith('R6-RV'));
ok('river roads built', mine.length === 9, mine.map((r: any) => r.name).join(' '));
let rail = 0; a.rail.edges.forEach((e: any, i: number) => e.design.forEach((y: number, k: number) => { rail = Math.max(rail, Math.abs(y - b.rail.edges[i].design[k])); }));
ok('rail level unchanged', rail < 0.01, rail.toFixed(2) + ' m');
const changed: string[] = [];
for (const r of a.roads.roads) { const q = b.roads.roads.find((s: any) => s.name === r.name); if (!q) { changed.push(r.name + ' missing'); continue; } let d = 0; for (let i = 0; i < r.ys.length; i++) d = Math.max(d, Math.abs(r.ys[i] - q.ys[i])); if (d > 0.05) changed.push(`${r.name} ${d.toFixed(2)}`); }
ok('old road levels unchanged', changed.length === 0, changed.join(', '));
for (const m of mine) for (const r of a.roads.roads) for (let i = 1; i < m.xs.length; i++) for (let k = 1; k < r.xs.length; k++) {
  const x1 = m.xs[i-1], z1 = m.zs[i-1], dx = m.xs[i]-x1, dz = m.zs[i]-z1, x3 = r.xs[k-1], z3 = r.zs[k-1], ex = r.xs[k]-x3, ez = r.zs[k]-z3; const den = dx*ez - dz*ex; if (!den) continue;
  const t = ((x3-x1)*ez - (z3-z1)*ex)/den, u = ((x3-x1)*dz - (z3-z1)*dx)/den;
  if (t >= 0 && t < 1 && u >= 0 && u < 1) console.log('  crossing', m.name, 'x', r.name, Math.round(x1+dx*t), Math.round(z1+dz*t), 'level diff', (m.ys[i] - r.ys[k]).toFixed(2));
}
process.exit(fail ? 1 : 0);
