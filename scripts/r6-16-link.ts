// R6-16 LINK (21 Dec 2026, user: "road ta akhane milaw"): a 6-lane road from the free end of R4-13 (860, 389) across the river to the free end of R6-8 (1530.5, 421.8).
// npx tsx scripts/r6-16-link.ts [write]   -> prints the checks; with "write" it writes src/roads/r6/R6LinkData.ts
import { writeFileSync } from 'node:fs';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { BUILDING_PLACEMENTS } from '../src/buildings/Placements';
import { FILL_PLACEMENTS } from '../src/buildings/PlacementsFill';
import { R4_NEW_LINE_DATA } from '../src/roads/r4/R4NewLineData';
import { R6_LINE_DATA } from '../src/roads/r6/R6LineData';
const g: any = new TerrainGenerator(Config.world.seed); const sc = g.makeSample(); const m = g.bwMask;
const a = R4_NEW_LINE_DATA.find((q) => q.name === 'R4-13')!; const b = R6_LINE_DATA.find((q) => q.name === 'R6-8')!;
const P0 = a.pts[a.pts.length - 1], P1 = b.pts[b.pts.length - 1]; const Y0 = a.ys[a.ys.length - 1], Y1 = b.ys[b.ys.length - 1];
const unit = (x: number, z: number) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
const T0 = unit(P0[0] - a.pts[a.pts.length - 2][0], P0[1] - a.pts[a.pts.length - 2][1]);
const T1 = unit(b.pts[b.pts.length - 2][0] - P1[0], b.pts[b.pts.length - 2][1] - P1[1]).map((v) => -v); // arriving direction = continuation of R6-8 beyond its end, reversed travel direction
// travelling P0 -> P1 we arrive heading opposite to R6-8's own direction at its end:
const arr = unit(P1[0] - b.pts[b.pts.length - 2][0], P1[1] - b.pts[b.pts.length - 2][1]); const TA = [-arr[0], -arr[1]];
const herm = (m0: number, m1: number, n: number): number[][] => { const o: number[][] = []; for (let i = 0; i <= n; i++) { const t = i / n, t2 = t * t, t3 = t2 * t; const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2; o.push([h00 * P0[0] + h10 * m0 * T0[0] + h01 * P1[0] + h11 * m1 * TA[0], h00 * P0[1] + h10 * m0 * T0[1] + h01 * P1[1] + h11 * m1 * TA[1]]); } return o; };
const resample = (c: number[][], step: number): number[][] => { const cum = [0]; for (let i = 1; i < c.length; i++) cum.push(cum[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1])); const L = cum[cum.length - 1], n = Math.max(2, Math.round(L / step)); const o: number[][] = []; let j = 0; for (let k = 0; k <= n; k++) { const d = L * k / n; while (j < c.length - 2 && cum[j + 1] < d) j++; const t = (d - cum[j]) / (cum[j + 1] - cum[j] || 1); o.push([c[j][0] + (c[j + 1][0] - c[j][0]) * t, c[j][1] + (c[j + 1][1] - c[j][1]) * t]); } return o; };
const minR = (p: number[][]): number => { let r = 1e9; for (let i = 1; i + 1 < p.length; i++) { const [x0, z0] = p[i - 1], [x1, z1] = p[i], [x2, z2] = p[i + 1]; const a1 = Math.hypot(x1 - x0, z1 - z0), a2 = Math.hypot(x2 - x1, z2 - z1), a3 = Math.hypot(x2 - x0, z2 - z0); const ar = Math.abs((x1 - x0) * (z2 - z0) - (z1 - z0) * (x2 - x0)) / 2; const R = ar < 1e-6 ? 1e9 : (a1 * a2 * a3) / (4 * ar); if (R < r) r = R; } return r; };
const bld = [...BUILDING_PLACEMENTS, ...FILL_PLACEMENTS] as any[];
const conflicts = (p: number[][]): { n: number; what: string[] } => { const w: string[] = []; let n = 0; const L = p.length; p.forEach((q, i) => { const dEnd = Math.min(i, L - 1 - i) * 10; if (dEnd < 50) return;
  g.roads.vegMaskAt(q[0], q[1], 1, m); if (m[0] > 0 || m[1] > 0.01) { n++; w.push(`road@${Math.round(q[0])},${Math.round(q[1])}`); }
  if (g.railForm.inCorridor(q[0], q[1], 30)) { n++; w.push(`rail@${Math.round(q[0])},${Math.round(q[1])}`); }
  for (const bb of bld) if (Math.hypot(bb.x - q[0], bb.z - q[1]) < Math.hypot(bb.W, bb.D) / 2 + 22) { n++; w.push(`${bb.id}@${Math.round(bb.x)},${Math.round(bb.z)}`); break; }
  for (const pd of g.residentialFlat.plotPads) { if (Math.hypot(pd.x - q[0], pd.z - q[1]) < Math.hypot(pd.hw, pd.hd) + 25) { n++; w.push(`plot-pad@${Math.round(pd.x)},${Math.round(pd.z)}`); break; } } }); return { n, what: [...new Set(w)].slice(0, 8) }; };
let best: any = null;
for (let m0 = 150; m0 <= 1100; m0 += 50) for (let m1 = 150; m1 <= 1100; m1 += 50) { const p = resample(herm(m0, m1, 400), 10); const r = minR(p), c = conflicts(p); const len = p.length * 10; const score = (c.n === 0 ? 0 : 1e6 + c.n * 1000) - Math.min(r, 400) * 3 + len * 0.2; if (!best || score < best.score) best = { m0, m1, p, r, c, score }; }
console.log('best m0', best.m0, 'm1', best.m1, 'length', best.p.length * 10, 'min radius', Math.round(best.r), 'conflicts', best.c.n, best.c.what.join(' '));
// ground / water along the route
const pts = best.p as number[][]; const hs: number[] = [], ws: number[] = [];
for (const q of pts) { g.sample(q[0], q[1], sc); hs.push(sc.h); ws.push(sc.water); }
let wet = 0; pts.forEach((_, i) => { if (!Number.isNaN(ws[i]) && hs[i] < ws[i] + 0.3) wet++; });
console.log('wet points', wet, '(', wet * 10, 'm of river)', 'water level', ws.find((v) => !Number.isNaN(v))?.toFixed(1), 'ground h min/max', Math.min(...hs).toFixed(1), Math.max(...hs).toFixed(1), 'end levels', Y0.toFixed(2), Y1.toFixed(2));
// finished heights: ground (wet: water + 8 m deck), then limit the grade to 3.5 % with fixed ends
const n = pts.length; let ys = hs.map((h, i) => (!Number.isNaN(ws[i]) && h < ws[i] + 0.3 ? ws[i] + 8 : h + 0.0));
ys = ys.map((y, i) => y);
for (let it = 0; it < 400; it++) { for (let i = 1; i < n - 1; i++) ys[i] = (ys[i - 1] + ys[i] * 2 + ys[i + 1]) / 4 * 0.5 + ys[i] * 0.5; }
// keep the deck >= 6 m above the water and the road at most 6 m below the ground; grade <= 3.5 % with BOTH ends anchored (levels of R4-13 / R6-8 ends)
const G = 0.035 * 10; const cumS: number[] = [0]; for (let i = 1; i < n; i++) cumS.push(cumS[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
const Ltot = cumS[n - 1];
for (let k = 0; k < 200; k++) {
  for (let i = 0; i < n; i++) { const wetI = !Number.isNaN(ws[i]) && hs[i] < ws[i] + 0.3; const lo = wetI ? ws[i] + 6 : hs[i] - 6; if (ys[i] < lo) ys[i] = lo; }
  for (let i = 0; i < n; i++) { const lo = Math.max(Y0 - 0.035 * cumS[i], Y1 - 0.035 * (Ltot - cumS[i])), hi = Math.min(Y0 + 0.035 * cumS[i], Y1 + 0.035 * (Ltot - cumS[i])); ys[i] = Math.min(hi, Math.max(lo, ys[i])); }
  ys[0] = Y0; ys[n - 1] = Y1;
  for (let i = 1; i < n; i++) { ys[i] = Math.min(ys[i], ys[i - 1] + G); ys[i] = Math.max(ys[i], ys[i - 1] - G); }
  for (let i = n - 2; i >= 0; i--) { ys[i] = Math.min(ys[i], ys[i + 1] + G); ys[i] = Math.max(ys[i], ys[i + 1] - G); }
}
let maxG = 0, maxCut = 0, maxFill = 0; for (let i = 1; i < n; i++) maxG = Math.max(maxG, Math.abs(ys[i] - ys[i - 1]) / 10); ys.forEach((y, i) => { const wetI = !Number.isNaN(ws[i]) && hs[i] < ws[i] + 0.3; if (!wetI) { maxCut = Math.max(maxCut, hs[i] - y); maxFill = Math.max(maxFill, y - hs[i]); } });
console.log('grade max', (maxG * 100).toFixed(1), '% ; cut max', maxCut.toFixed(1), 'm ; fill max', maxFill.toFixed(1), 'm; end ys', ys[0].toFixed(2), ys[n - 1].toFixed(2));
if (process.argv[2] === 'write') {
  const r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100;
  const s: number[] = [0]; for (let i = 1; i < n; i++) s.push(r1(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])));
  const fixedPts = pts.map((p, i) => (i === 0 ? [P0[0], P0[1]] : i === n - 1 ? [P1[0], P1[1]] : [r1(p[0]), r1(p[1])]));
  writeFileSync('src/roads/r6/R6LinkData.ts', `// GENERATED by scripts/r6-16-link.ts (21 Dec 2026). Do not edit: rerun the script.\r\n// R6-16: a 6-lane road (SECTION_M6) that joins the free end of R4-13 (860, 389) to the free end of R6-8 (1530.5, 421.8) across the river (user: "road ta akhane milaw"). Heights are used exactly like R6LineData; the river bridge comes from RoadNetwork.bridgeWetGaps.\r\nimport type { R6LineData } from './R6LineData';\r\nexport const R6_LINK_DATA: R6LineData[] = [\r\n  { name: 'R6-16', src: 'LINK', s: [${s.join(',')}], pts: ${JSON.stringify(fixedPts)}, ys: [${ys.map(r2).join(',')}] },\r\n];\r\n`);
  console.log('written src/roads/r6/R6LinkData.ts', n, 'points');
}
