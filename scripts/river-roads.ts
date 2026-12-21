// RIVER ROADS step 1 (21 Dec 2026): 6-lane roads on BOTH banks, 40 m landward of the yellow bank lines.
// npx tsx scripts/river-roads.ts [write]
import { writeFileSync, readFileSync } from 'node:fs';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { collectCentreSet } from '../src/roads/debug/RoadCentreSet';
import { BUILDING_PLACEMENTS } from '../src/buildings/Placements';
import { FILL_PLACEMENTS } from '../src/buildings/PlacementsFill';
import { DRAWN_FILL_PLACEMENTS } from '../src/buildings/PlacementsResidential';
(Config.roads as any).riverRoads.enabled = false; // plan against the world without them
const g: any = new TerrainGenerator(Config.world.seed); const o = g.makeSample();
const S = [[1585,-280],[1003,-307],[883,-252],[703,-133],[548,58],[480,205],[404,329],[318,581],[104,930],[6,1160],[-57,1419]];
const N = [[1585,-105],[1112,-118],[966,-83],[860,-15],[746,73],[667,298],[632,470],[561,634],[375,925],[290,1085],[209,1402]];
const OFF = 40;
const resample = (c: number[][], step = 10) => { const cum = [0]; for (let i = 1; i < c.length; i++) cum.push(cum[i-1] + Math.hypot(c[i][0]-c[i-1][0], c[i][1]-c[i-1][1])); const L = cum[c.length-1], n = Math.round(L/step); const r: number[][] = []; let j = 0; for (let k = 0; k <= n; k++) { const d = L*k/n; while (j < c.length-2 && cum[j+1] < d) j++; const t = (d-cum[j])/(cum[j+1]-cum[j]||1); r.push([c[j][0]+(c[j+1][0]-c[j][0])*t, c[j][1]+(c[j+1][1]-c[j][1])*t]); } return r; };
const smooth = (p: number[][], it: number) => { for (let k = 0; k < it; k++) p = p.map((q, i) => i === 0 || i === p.length-1 ? q : [(p[i-1][0]+2*q[0]+p[i+1][0])/4, (p[i-1][1]+2*q[1]+p[i+1][1])/4]); return p; };
// side = which normal points to land (away from the other bank)
const offset = (p: number[][], other: number[][]) => p.map((q, i) => { const a = p[Math.max(0,i-1)], b = p[Math.min(p.length-1,i+1)]; const l = Math.hypot(b[0]-a[0], b[1]-a[1]); let nx = -(b[1]-a[1])/l, nz = (b[0]-a[0])/l; let m = other[0]; for (const r of other) if (Math.hypot(r[0]-q[0], r[1]-q[1]) < Math.hypot(m[0]-q[0], m[1]-q[1])) m = r; return { q, nx, nz, s: (m[0]-q[0])*nx + (m[1]-q[1])*nz }; }).map((e, _i, all) => { const sign = all.reduce((s, x) => s + Math.sign(x.s), 0) > 0 ? -1 : 1; return [e.q[0] + e.nx*OFF*sign, e.q[1] + e.nz*OFF*sign]; });
const minR = (p: number[][]) => { let r = 1e9; for (let i = 3; i+3 < p.length; i++) { const a = p[i-3], b = p[i], c = p[i+3]; const ar = Math.abs((b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]))/2; if (ar > 1e-3) r = Math.min(r, Math.hypot(b[0]-a[0],b[1]-a[1])*Math.hypot(c[0]-b[0],c[1]-b[1])*Math.hypot(c[0]-a[0],c[1]-a[1])/(4*ar)); } return r; };
const roads = collectCentreSet(g).lines.filter((l) => l.source === 'built');
const big = roads.filter((l) => ['6','8'].includes(l.cls));
const near = (pts: number[][], x: number, z: number, d: number) => pts.some((r) => Math.hypot(r[0]-x, r[1]-z) < d);
const bigPts: number[][] = []; for (const l of big) for (const p of l.pts) { g.sample(p[0], p[1], o); const d = p[2] - o.h; if (d > 4 && d < 6.5) bigPts.push([p[0], p[1]]); }
const railPts: number[][] = []; for (const e of g.rail.edges) for (let i = 1; i < e.xs.length; i++) { g.sample(e.xs[i], e.zs[i], o); if (e.design[i] - o.h < 7) railPts.push([e.xs[i], e.zs[i]]); }
const solid = (x: number, z: number): string => {
  if (Math.hypot(x-473, z-127) > 45 && near(bigPts, x, z, 25)) return 'big-road';
  if (near(railPts, x, z, 30)) return 'rail';
  for (const b of BUILDING_PLACEMENTS as any[]) if (b.id === 'district_court' && Math.hypot(b.x-x, b.z-z) < Math.max(b.W, b.D)/2 + 20) return 'building:' + b.id;
  for (const p of g.residentialFlat.plotPads) if (Math.hypot(p.x-940, p.z-20) > 60 && Math.hypot(p.x-x, p.z-z) < Math.max(p.hw, p.hd) + 20) return 'plot';
  return '';
};
const data: any[] = [], removed = new Set<string>();
for (const [bank, line, other] of [['W', S, N], ['E', N, S]] as any) {
  const pts = smooth(resample(offset(smooth(resample(line), 60), resample(other))), 120);
  for (const b of BUILDING_PLACEMENTS as any[]) {
    if (b.id === 'district_court') continue;
    let i = 0; for (let j = 1; j < pts.length; j++) if (Math.hypot(pts[j][0]-b.x, pts[j][1]-b.z) < Math.hypot(pts[i][0]-b.x, pts[i][1]-b.z)) i = j;
    const d = Math.hypot(pts[i][0]-b.x, pts[i][1]-b.z), def = Math.max(b.W, b.D)/2 + 20 - d; if (def <= 0) continue;
    const ux = (pts[i][0]-b.x)/d, uz = (pts[i][1]-b.z)/d;
    for (let j = Math.max(1, i-20); j < Math.min(pts.length-1, i+21); j++) { const w = 0.5 + 0.5*Math.cos(Math.PI*(j-i)/21); pts[j] = [pts[j][0]+ux*def*w, pts[j][1]+uz*def*w]; }
    console.log(bank, 'bend round', b.id, def.toFixed(0), 'm');
  }
  const why = pts.map((p) => solid(p[0], p[1]));
  let start = -1, part = 0; const gaps: string[] = [];
  for (let i = 0; i <= pts.length; i++) {
    const bad = i === pts.length || why[i] !== '';
    if (!bad && start < 0) start = i;
    if (bad && i < pts.length && (i === 0 || why[i-1] === '')) gaps.push(`${why[i]}@${Math.round(pts[i][0])},${Math.round(pts[i][1])}`);
    if (bad && start >= 0) {
      if (i - start >= 15) {
        const seg = pts.slice(start, i); const n = seg.length;
        const lo = seg.map((p) => { g.sample(p[0], p[1], o); return !Number.isNaN(o.water) && o.h < o.water + 0.3 ? o.water + 6 : o.h; });
        let ys = lo.slice(); for (let k = 0; k < 300; k++) ys = ys.map((y, j) => j === 0 || j === n-1 ? y : (ys[j-1]+2*y+ys[j+1])/4);
        for (let j = 1; j < n; j++) ys[j] = Math.min(ys[j-1]+0.35, Math.max(ys[j-1]-0.35, ys[j]));
        // meet the old small roads at their own level (blend 130 m each side)
        for (const r of g.roads.roads) for (let j = 1; j < n; j++) for (let k = 1; k < r.xs.length; k++) {
          const [x1, z1] = seg[j-1], dx = seg[j][0]-x1, dz = seg[j][1]-z1, x3 = r.xs[k-1], z3 = r.zs[k-1], ex = r.xs[k]-x3, ez = r.zs[k]-z3, den = dx*ez - dz*ex; if (!den) continue;
          const u = ((x3-x1)*ez - (z3-z1)*ex)/den, v = ((x3-x1)*dz - (z3-z1)*dx)/den; if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
          const d = r.ys[k-1] + (r.ys[k]-r.ys[k-1])*v - ys[j];
          const atGrade = Math.hypot(x1-470, z1-143) < 60; // J1-E is on an embankment here (no bridge): meet it level
          if (Math.abs(d) > 4 && !atGrade) continue;
          ys = ys.map((y, i) => { const q = Math.abs(i - (j - 0.5)); return y + d * (q <= 2 ? 1 : Math.max(0, 1 - (q-2)/(atGrade ? 28 : 11))); });
        }
        const s = [0]; for (let j = 1; j < n; j++) s.push(s[j-1] + Math.hypot(seg[j][0]-seg[j-1][0], seg[j][1]-seg[j-1][1]));
        const name = `R6-RV${bank}${++part}`;
        const r1 = (v: number) => Math.round(v*10)/10;
        data.push({ name, src: 'RIVER', s: s.map(r1), pts: seg.map((p) => p.map(r1)), ys: ys.map((v) => Math.round(v*100)/100) });
        let cut = 0, fill = 0; seg.forEach((p, j) => { g.sample(p[0], p[1], o); cut = Math.max(cut, o.h - ys[j]); fill = Math.max(fill, ys[j] - o.h); });
        console.log(name, Math.round(s[n-1]), 'm', 'from', seg[0].map(Math.round), 'to', seg[n-1].map(Math.round), 'minR', Math.round(minR(seg)), 'cut', cut.toFixed(1), 'fill', fill.toFixed(1));
        for (const b of [...FILL_PLACEMENTS, ...DRAWN_FILL_PLACEMENTS] as any[]) if (near(seg, b.x, b.z, Math.max(b.W, b.D)/2 + 24)) removed.add(`${b.id}|${b.x}|${b.z}`);
      }
      start = -1;
    }
  }
  console.log(bank, 'gaps', gaps.join(' ; '));
}
console.log('fill buildings to remove', removed.size);
if (process.argv[2] === 'write') {
  writeFileSync('src/roads/r6/R6RiverData.ts', `// GENERATED by scripts/river-roads.ts. Do not edit: rerun the script.\r\n// 6-lane riverside roads on both banks (user 21 Dec 2026: "age road bosai 2 pase"). Gaps at rail / big road / hand-placed buildings are deliberate (later step).\r\nimport type { R6LineData } from './R6LineData';\r\nexport const R6_RIVER_DATA: R6LineData[] = ${JSON.stringify(data)};\r\n`);
  const f = 'src/buildings/RiverRemoved.ts'; let t = readFileSync(f, 'utf8');
  const add = [...removed].filter((k) => !t.includes(JSON.stringify(k))).map((k) => `  ${JSON.stringify(k)},\r\n`).join('');
  t = t.replace(/(new Set<string>\(\[\r?\n)/, (m) => m + add); writeFileSync(f, t);
}
