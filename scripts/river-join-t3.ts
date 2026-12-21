// T3a: join R6-RVW1 + R6-RVW2 past the district court, under the raised south-1 rail. npx tsx scripts/river-join-t3.ts  (rerun after scripts/river-roads.ts write)
import { writeFileSync, readFileSync } from 'node:fs';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { R6_RIVER_DATA as D } from '../src/roads/r6/R6RiverData';
import { BUILDING_PLACEMENTS } from '../src/buildings/Placements';
import { FILL_PLACEMENTS } from '../src/buildings/PlacementsFill';
import { DRAWN_FILL_PLACEMENTS } from '../src/buildings/PlacementsResidential';
const a = D.find((d) => d.name === 'R6-RVW1')!, b = D.find((d) => d.name === 'R6-RVW2');
if (!b || Math.hypot(a.pts[a.pts.length - 1][0] - 196, a.pts[a.pts.length - 1][1] - 702) > 25 || Math.hypot(b.pts[0][0] - 62, b.pts[0][1] - 937) > 25) { console.log('nothing to join (already joined or ends moved)'); process.exit(0); }
(Config.roads as any).riverRoads.enabled = false;
const g: any = new TerrainGenerator(Config.world.seed), o = g.makeSample();
const p0 = a.pts[a.pts.length - 1], p1 = b.pts[0], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
const tan = (u: number[], v: number[]) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]); return [(v[0] - u[0]) / l * L, (v[1] - u[1]) / l * L]; };
const m0 = tan(a.pts[a.pts.length - 2], p0), m1 = tan(p1, b.pts[1]), N = Math.round(L / 10), mid: number[][] = [];
for (let k = 1; k < N; k++) { const t = k / N, t2 = t * t, t3 = t2 * t; mid.push([0, 1].map((i) => Math.round(((2*t3-3*t2+1)*p0[i] + (t3-2*t2+t)*m0[i] + (-2*t3+3*t2)*p1[i] + (t3-t2)*m1[i]) * 10) / 10)); }
const pts = [...a.pts, ...mid, ...b.pts];
const ys = [...a.ys, ...mid.map(() => 0), ...b.ys];
const i0 = a.pts.length - 15, i1 = a.pts.length + mid.length + 4;
for (let i = i0 + 1; i < i1; i++) { g.sample(pts[i][0], pts[i][1], o); ys[i] = o.h + 0.1; }
for (let k = 0; k < 40; k++) for (let i = i0 + 1; i < i1; i++) ys[i] = (ys[i-1] + 2 * ys[i] + ys[i+1]) / 4;
const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i-1] + Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]));
const data = D.filter((d) => d !== b).map((d) => d !== a ? d : { ...a, s: s.map((v) => Math.round(v * 10) / 10), pts, ys: ys.map((v) => Math.round(v * 100) / 100) });
const f = 'src/roads/r6/R6RiverData.ts';
writeFileSync(f, readFileSync(f, 'utf8').replace(/R6_RIVER_DATA: R6LineData\[\] = .*;/, () => `R6_RIVER_DATA: R6LineData[] = ${JSON.stringify(data)};`));
let gr = 0, off = 0; for (let i = i0 + 1; i <= i1; i++) { gr = Math.max(gr, Math.abs(ys[i] - ys[i-1]) / (s[i] - s[i-1])); g.sample(pts[i][0], pts[i][1], o); off = Math.max(off, Math.abs(ys[i] - o.h)); }
console.log('joined: new points', mid.length, 'max grade %', (gr * 100).toFixed(2), 'max off ground m', off.toFixed(2));
const hit = [...BUILDING_PLACEMENTS, ...FILL_PLACEMENTS, ...DRAWN_FILL_PLACEMENTS].filter((h: any) => mid.some((q) => Math.hypot(q[0] - h.x, q[1] - h.z) < Math.max(h.W, h.D) / 2 + 24));
console.log('buildings within 24 m of new piece', hit.map((h: any) => `${h.id}|${h.x}|${h.z}`));
