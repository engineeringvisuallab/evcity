import { writeFileSync, readFileSync } from 'fs';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
const g = new TerrainGenerator(Config.world.seed);
const r1 = JSON.parse(readFileSync('docs/river_r1.json', 'utf8'));
const rows = r1.rows as any[];
// natural land beside river at +-150 m (before any river carving)
const out = rows.map((r, i) => {
  const a = rows[Math.max(0, i - 1)], b = rows[Math.min(rows.length - 1, i + 1)];
  const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
  const nx = -dz / l, nz = dx / l;
  const n = (o: number) => g.baseHeightAt(r.x + nx * o, r.z + nz * o);
  const c = n(0), p = n(150), m = n(-150);
  return { ...r, natC: +c.toFixed(1), natMin: +Math.min(p, m, c).toFixed(1), natMax: +Math.max(p, m).toFixed(1) };
});
// profile: envelope = natMin - 2 ; running min from source ; then min slope backward from mouth
const SM = 0.0008; // 0.8 m per km
const env = out.map((r) => Math.max(0, r.natMin - 2));
const ws: number[] = [];
let run = Infinity;
for (let i = 0; i < env.length; i++) { run = Math.min(run, env[i]); ws.push(run); }
ws[ws.length - 1] = 0;
for (let i = ws.length - 2; i >= 0; i--) ws[i] = Math.max(ws[i], ws[i + 1] + SM * 100);
// smooth (keep monotone)
for (let it = 0; it < 30; it++) { const n = ws.slice(); for (let i = 1; i < ws.length - 1; i++) n[i] = (ws[i - 1] + 2 * ws[i] + ws[i + 1]) / 4; for (let i = ws.length - 2; i >= 0; i--) n[i] = Math.max(n[i], n[i + 1] + 0.05); ws.splice(0, ws.length, ...n); }
out.forEach((r, i) => { (r as any).wsNew2 = +ws[i].toFixed(1); (r as any).dikeNeed = +Math.max(0, ws[i] + 1 - r.natMin).toFixed(1); });
writeFileSync('docs/river_r1b.json', JSON.stringify(out, null, 1));
console.log(out.filter((_, i) => i % 4 === 0).map((r: any) => `d=${r.d} natC ${r.natC} natMin ${r.natMin} wsOld ${r.wsOld} wsNew2 ${r.wsNew2} dike ${r.dikeNeed}`).join('\n'));
console.log('max dike', Math.max(...out.map((r: any) => r.dikeNeed)), 'stations with dike>0.3', out.filter((r: any) => r.dikeNeed > 0.3).length);
process.exit(0);
