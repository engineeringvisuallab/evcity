// RIVER R1 (data only): main river new profile vs today. npx tsx scripts/river-r1.ts
import { writeFileSync } from 'fs';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { collectCentreSet } from '../src/roads/debug/RoadCentreSet';
const g = new TerrainGenerator(Config.world.seed);
const segs = g.rivers.segments;
const key = (x: number, z: number) => `${Math.round(x)},${Math.round(z)}`;
const inn = new Map<string, number[]>();
segs.forEach((s, i) => { const b = key(s.bx, s.bz); (inn.get(b) ?? inn.set(b, []).get(b)!).push(i); });
const memo = new Map<number, { len: number; path: number[] }>();
const best = (i: number): { len: number; path: number[] } => {
  const m = memo.get(i); if (m) return m;
  let b = { len: 0, path: [] as number[] };
  for (const u of inn.get(key(segs[i].ax, segs[i].az)) ?? []) { const r = best(u); if (r.len > b.len) b = r; }
  const r = { len: b.len + segs[i].len, path: [...b.path, i] }; memo.set(i, r); return r;
};
const path = best(363).path;
// polyline
const P: { x: number; z: number; d: number; wsOld: number; hwOld: number }[] = [];
let d = 0;
for (const i of path) { const s = segs[i]; P.push({ x: s.ax, z: s.az, d, wsOld: s.wsA, hwOld: s.hwA }); d += s.len; }
const last = segs[path[path.length - 1]]; P.push({ x: last.bx, z: last.bz, d, wsOld: last.wsB, hwOld: last.hwB });
const L = d;
const at = (dd: number) => { let k = 0; while (k < P.length - 2 && P[k + 1].d < dd) k++; const t = Math.min(1, Math.max(0, (dd - P[k].d) / (P[k + 1].d - P[k].d || 1))); const a = P[k], b = P[k + 1]; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (b.x - a.x) / Math.hypot(b.x - a.x, b.z - a.z), dz: (b.z - a.z) / Math.hypot(b.x - a.x, b.z - a.z), wsOld: a.wsOld + (b.wsOld - a.wsOld) * t, hwOld: a.hwOld + (b.hwOld - a.hwOld) * t }; };
// NEW profile
const WS0 = P[0].wsOld; // 55.4 at the source
const HW_SRC = 6, HW_MAX = 35, GROW = 6000; // half width (wet width 12 -> 70 m)
const wsNew = (dd: number) => WS0 * (1 - dd / L);
const hwNew = (dd: number) => HW_SRC + (HW_MAX - HW_SRC) * Math.min(1, dd / GROW);
const S = g.makeSample();
const H = (x: number, z: number) => { g.sample(x, z, S); return S.h; };
const set = collectCentreSet(g).lines.filter((l) => l.source === 'built');
const rows: any[] = [];
const roadHits = new Map<string, { d: number; minDist: number }>();
for (let dd = 0; dd <= L; dd += 100) {
  const c = at(dd); const hw = hwNew(dd); const ws = wsNew(dd);
  const nx = -c.dz, nz = c.dx; // left normal
  const sideN = nz < 0 ? 1 : -1; // sign so that +normal points to smaller z (north)
  const nxN = nx * sideN, nzN = nz * sideN;
  const bank = (sgn: number) => H(c.x + sgn * nxN * (hw + 12), c.z + sgn * nzN * (hw + 12));
  const hN = bank(1), hS = bank(-1), hC = H(c.x, c.z);
  rows.push({ d: dd, x: Math.round(c.x), z: Math.round(c.z), wsOld: +c.wsOld.toFixed(1), wsNew: +ws.toFixed(1), hwOld: +c.hwOld.toFixed(1), hwNew: +hw.toFixed(1), groundC: +hC.toFixed(1), bankN: +hN.toFixed(1), bankS: +hS.toFixed(1), dikeN: +Math.max(0, ws + 1 - hN).toFixed(1), dikeS: +Math.max(0, ws + 1 - hS).toFixed(1), cut: +Math.max(0, hC - (ws - 2)).toFixed(1) });
  for (const l of set) for (const p of l.pts) { const dist = Math.hypot(p[0] - c.x, p[1] - c.z); if (dist < hw + 80) { const r = roadHits.get(l.id); if (!r || dist < r.minDist) roadHits.set(l.id, { d: dd, minDist: dist }); } }
}
writeFileSync('docs/river_r1.json', JSON.stringify({ L, WS0, HW_SRC, HW_MAX, GROW, rows, roads: [...roadHits].map(([id, v]) => ({ id, ...v })) }, null, 1));
const dikeRows = rows.filter((r) => r.dikeN > 0.3 || r.dikeS > 0.3);
console.log('L', L.toFixed(0), 'stations', rows.length, 'dike stations', dikeRows.length, 'maxDikeN', Math.max(...rows.map((r) => r.dikeN)), 'maxDikeS', Math.max(...rows.map((r) => r.dikeS)), 'maxCut', Math.max(...rows.map((r) => r.cut)));
console.log('roads near', JSON.stringify([...roadHits].map(([id, v]) => `${id}@${v.d} (${v.minDist.toFixed(0)}m)`)));
console.log(rows.filter((_, i) => i % 5 === 0).map((r) => `d=${r.d} ws ${r.wsOld}->${r.wsNew} hw ${r.hwOld}->${r.hwNew} gC ${r.groundC} bN ${r.bankN} bS ${r.bankS} dikeN ${r.dikeN} dikeS ${r.dikeS} cut ${r.cut}`).join('\n'));
process.exit(0);
