import { writeFileSync } from 'fs';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { airportKeepout } from '../src/airport';
const g = new TerrainGenerator(Config.world.seed);
const S = g.makeSample(); const H = (x: number, z: number) => { g.sample(x, z, S); return S.h; };
const segs = g.rivers.segments;
const key = (x: number, z: number) => `${Math.round(x)},${Math.round(z)}`;
const byA = new Map<string, number>(); segs.forEach((s, i) => byA.set(key(s.ax, s.az), i));
const inn = new Map<string, number[]>(); segs.forEach((s, i) => { const b = key(s.bx, s.bz); (inn.get(b) ?? inn.set(b, []).get(b)!).push(i); });
const memo = new Map<number, { len: number; path: number[] }>();
const best = (i: number): { len: number; path: number[] } => { const m = memo.get(i); if (m) return m; let b = { len: 0, path: [] as number[] }; for (const u of inn.get(key(segs[i].ax, segs[i].az)) ?? []) { const r = best(u); if (r.len > b.len) b = r; } const r = { len: b.len + segs[i].len, path: [...b.path, i] }; memo.set(i, r); return r; };
const main = best(363).path; let md = 0; const mainStart = new Map<string, number>(); const mainPts: any[] = [];
for (const i of main) { const s = segs[i]; mainStart.set(key(s.ax, s.az), md); mainPts.push({ x: s.ax, z: s.az, d: md }); md += s.len; }
let j: number | undefined = 13, d = 0; const ch: any[] = []; let join: any = null;
while (j !== undefined) {
  const s = segs[j]; const k = key(s.ax, s.az);
  if (!join && mainStart.has(k) && ch.length > 0) join = { x: s.ax, z: s.az, mainD: mainStart.get(k), chainD: d };
  ch.push({ x: Math.round(s.ax), z: Math.round(s.az), d: Math.round(d), ws: +s.wsA.toFixed(1), hw: +s.hwA.toFixed(1), steps: s.steps, g: Math.round(H(s.ax, s.az)) });
  d += s.len; j = byA.get(key(s.bx, s.bz));
}
console.log('chain length', d.toFixed(0), 'join with old main', JSON.stringify(join));
let minK = 1e9; for (const c of ch.slice(0, 40)) { for (let a = -900; a >= -4200; a -= 50) { /* sampled below */ } }
console.log(ch.slice(0, 30).map((c) => `d${c.d} (${c.x},${c.z}) ws${c.ws} hw${c.hw} S${c.steps} g${c.g}`).join('\n'));
// min distance of the first 3 km of chain 13 to the airport keepout
let md2 = 1e9;
for (const c of ch.filter((q) => q.d < 3000)) for (let x = 1600; x <= 3400; x += 40) for (let z = -4200; z <= -3500; z += 40) if (airportKeepout(x, z)) md2 = Math.min(md2, Math.hypot(c.x - x, c.z - z));
console.log('min dist chain(first 3km) -> airport keepout', md2.toFixed(0));
// old main upstream part (to be removed): main nodes before the join
writeFileSync('/tmp/claude-0/-home-claude/6359a3ca-131a-5eb4-99d5-b01acc2527fb/scratchpad/out/chain13.json', JSON.stringify({ ch, join, mainPts: mainPts.filter((p) => p.d < (join?.mainD ?? 3000) + 200) }));
process.exit(0);
