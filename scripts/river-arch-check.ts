// Arch bridge / bank road level / rail check: npx tsx scripts/river-arch-check.ts
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { userRiverDist } from '../src/terrain/UserRiver';
import { WALK } from '../src/park/RiverWalk';
const g: any = new TerrainGenerator(Config.world.seed);
const R = (n: string): any => g.roads.roads.find((r: any) => r.name === n);
const j = R('J1-E');
let top = 0, grade = 0;
for (let i = 1; i < j.xs.length; i++) if (j.xs[i] < 1000) { top = Math.max(top, j.ys[i]); grade = Math.max(grade, Math.abs(j.ys[i] - j.ys[i - 1]) / (j.cum[i] - j.cum[i - 1])); }
console.log('J1-E crest', top.toFixed(1), 'max grade %', (grade * 100).toFixed(1));
for (const n of ['R6-RVW1', 'R6-RVE1']) {
  const r = R(n), ys: number[] = [], ds: number[] = [];
  for (let i = 0; i < r.xs.length; i++) { const d = userRiverDist(r.xs[i], r.zs[i]); if (d < 45) { ys.push(r.ys[i]); ds.push(d); } }
  console.log(n, 'beside river y', Math.min(...ys).toFixed(1), '..', Math.max(...ys).toFixed(1), 'walk', WALK.y, 'centre distance from bank', Math.min(...ds).toFixed(0), '..', Math.max(...ds).toFixed(0));
  for (let i = 0; i < r.xs.length; i++) for (let k = 0; k < j.xs.length; k++) if (Math.hypot(r.xs[i] - j.xs[k], r.zs[i] - j.zs[k]) < 5) { console.log('  under J1-E: clear', (j.ys[k] - r.ys[i]).toFixed(1)); i += 20; break; }
}
for (const e of g.rail.edges) if (e.id === 'east-1') console.log('east-1 length', e.length.toFixed(0), 'max grade', e.maxGrade.toFixed(4));
console.log('rail issues', g.rail.issues);
