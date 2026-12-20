import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
const g = new TerrainGenerator(Config.world.seed);
const S = g.makeSample();
const H = (x: number, z: number) => { g.sample(x, z, S); return S.h; };
console.log('FINE GRID east/north of airport, step 100');
const xs: number[] = []; for (let x = 3000; x <= 4400; x += 100) xs.push(x);
console.log('x:   ' + xs.map((x) => String(x).padStart(5)).join(''));
for (let z = -4700; z <= -3300; z += 100) console.log(String(z).padStart(5) + ' ' + xs.map((x) => String(Math.round(H(x, z))).padStart(5)).join(''));
console.log('NORTH of airport step 100');
const xn: number[] = []; for (let x = 1800; x <= 3200; x += 100) xn.push(x);
console.log('x:   ' + xn.map((x) => String(x).padStart(5)).join(''));
for (let z = -4900; z <= -4000; z += 100) console.log(String(z).padStart(5) + ' ' + xn.map((x) => String(Math.round(H(x, z))).padStart(5)).join(''));
// main river path
const segs = g.rivers.segments;
const key = (x: number, z: number) => `${Math.round(x)},${Math.round(z)}`;
const inn = new Map<string, number[]>(); segs.forEach((s, i) => { const b = key(s.bx, s.bz); (inn.get(b) ?? inn.set(b, []).get(b)!).push(i); });
const memo = new Map<number, { len: number; path: number[] }>();
const best = (i: number): { len: number; path: number[] } => { const m = memo.get(i); if (m) return m; let b = { len: 0, path: [] as number[] }; for (const u of inn.get(key(segs[i].ax, segs[i].az)) ?? []) { const r = best(u); if (r.len > b.len) b = r; } const r = { len: b.len + segs[i].len, path: [...b.path, i] }; memo.set(i, r); return r; };
const path = best(363).path; let d = 0; const out: string[] = [];
for (const i of path) { const s = segs[i]; if (Math.floor(d / 500) !== Math.floor((d + s.len) / 500) || d === 0) out.push(`d${Math.round(d)} (${s.ax.toFixed(0)},${s.az.toFixed(0)}) ws ${s.wsA.toFixed(1)} hw ${s.hwA.toFixed(1)} ground ${H(s.ax, s.az).toFixed(0)}`); d += s.len; }
const l = segs[path[path.length - 1]]; out.push(`END d${Math.round(d)} (${l.bx.toFixed(0)},${l.bz.toFixed(0)}) ws ${l.wsB.toFixed(1)} hw ${l.hwB.toFixed(1)}`);
console.log(out.join('\n'));
process.exit(0);
