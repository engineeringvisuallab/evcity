import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
const g = new TerrainGenerator(Config.world.seed);
const segs = g.rivers.segments;
const key = (x: number, z: number) => `${Math.round(x)},${Math.round(z)}`;
const byA = new Map<string, number>(); segs.forEach((s, i) => byA.set(key(s.ax, s.az), i));
const inB = new Set(segs.map((s) => key(s.bx, s.bz)));
const inReg = (x: number, z: number) => x > 2700 && x < 4400 && z > -3400 && z < -2600;
// chain heads (no upstream) in the region
const heads = segs.map((s, i) => ({ s, i })).filter(({ s }) => inReg(s.ax, s.az) && !inBset(s));
function inBset(s: any) { return inB.has(key(s.ax, s.az)); }
for (const { s, i } of heads) {
  let j: number | undefined = i, d = 0; const out: string[] = [];
  for (let n = 0; n < 400 && j !== undefined; n++) { const q = segs[j]; out.push(`(${q.ax.toFixed(0)},${q.az.toFixed(0)}) ws${q.wsA.toFixed(0)}${q.steps ? ' S' + q.steps : ''}`); d += q.len; j = byA.get(key(q.bx, q.bz)); if (j === undefined) out.push(`END(${q.bx.toFixed(0)},${q.bz.toFixed(0)}) ws${q.wsB.toFixed(0)}`); }
  console.log(`HEAD ${i} len ${d.toFixed(0)} :: ` + out.filter((_, k) => k % 4 === 0 || k >= out.length - 2).join(' > '));
}
// ponds
const ponds = (g.rivers as any).ponds ?? (g.rivers as any).pondList ?? [];
console.log('ponds in region', JSON.stringify(ponds.filter((p: any) => inReg(p.x, p.z))));
process.exit(0);
