// south river (user 21 Dec 2026): what stands between the two red lines (docs/river_south_trace.json)
import { readFileSync } from 'node:fs';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { BUILDING_PLACEMENTS } from '../src/buildings/Placements';
import { Config } from '../src/core/Config';

const tr = JSON.parse(readFileSync('docs/river_south_trace.json', 'utf8'));
const poly: number[][] = [...tr.top, ...[...tr.bottom].reverse()];
const inside = (x: number, z: number): boolean => {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) r = !r;
  }
  return r;
};
const t = new TerrainGenerator(Config.world.seed), o = t.makeSample();
const lines = [
  ...t.roads.roads.map((r) => ({ name: r.name, xs: r.xs, zs: r.zs, ys: r.ys as ArrayLike<number> })),
  ...(t.rail.edges as any[]).map((e) => ({ name: 'rail ' + e.id, xs: e.xs, zs: e.zs, ys: e.design })),
];
for (const l of lines) {
  let len = 0, y0 = 1e9, y1 = -1e9, a: number[] | null = null, b: number[] = [];
  for (let i = 1; i < l.xs.length; i++) {
    const dx = l.xs[i] - l.xs[i - 1], dz = l.zs[i] - l.zs[i - 1], L = Math.hypot(dx, dz), k = Math.max(1, Math.ceil(L / 4));
    for (let j = 0; j < k; j++) {
      const x = l.xs[i - 1] + (dx * j) / k, z = l.zs[i - 1] + (dz * j) / k;
      if (!inside(x, z)) continue;
      len += L / k; y0 = Math.min(y0, l.ys[i]); y1 = Math.max(y1, l.ys[i]); b = [Math.round(x), Math.round(z)]; a ??= b;
    }
  }
  if (len > 0) console.log(l.name, 'len', Math.round(len), 'y', y0.toFixed(1), y1.toFixed(1), 'from', String(a), 'to', String(b));
}
let n = 0, wet = 0, lo = 1e9, hi = -1e9, wy = new Set<string>();
for (let x = -900; x <= 250; x += 10) for (let z = 1300; z <= 3000; z += 10) {
  if (!inside(x, z)) continue;
  t.sample(x, z, o); n++;
  if (!Number.isNaN(o.water)) { wet++; wy.add(o.water.toFixed(1)); } else { lo = Math.min(lo, o.h); hi = Math.max(hi, o.h); }
}
console.log('area_km2', ((n * 100) / 1e6).toFixed(3), 'water_km2', ((wet * 100) / 1e6).toFixed(3), 'land_h', lo.toFixed(1), hi.toFixed(1), 'water_levels', [...wy].slice(0, 8).join(','));
console.log('placed buildings inside', BUILDING_PLACEMENTS.filter((b) => inside(b.x, b.z)).length);
const { INFRA_PLACEMENTS } = await import('../src/engineering/InfraSites');
for (const s of INFRA_PLACEMENTS) {
  let hit = 0, all = 0;
  const c = Math.cos(s.yaw), q = Math.sin(s.yaw), r = s.rect;
  for (let lx = r.x0; lx <= r.x1; lx += 8) for (let lz = r.z0; lz <= r.z1; lz += 8) { all++; if (inside(s.x + lx * c + lz * q, s.z - lx * q + lz * c)) hit++; }
  if (hit) console.log('site', s.id, Math.round((100 * hit) / all) + '% inside');
}
const { POWER_LINES } = await import('../src/power/PowerRoutesData');
console.log('power', Object.keys(POWER_LINES[0]));
for (const l of POWER_LINES as any[]) { const n = (l.towers as any[]).filter((v) => inside(v.x ?? v[0], v.z ?? v[1])); if (n.length) console.log("power", l.id, l.kv, "kV towers inside", n.length, JSON.stringify(n.slice(0, 4))); }
for (const f of [0.15, 0.4, 0.65, 0.9]) {
  const at = (L: number[][]): number[] => { const i = f * (L.length - 1), k = Math.floor(i), u = i - k; return [L[k][0] + (L[k + 1][0] - L[k][0]) * u, L[k][1] + (L[k + 1][1] - L[k][1]) * u]; };
  const a = at(tr.top);
  let best = [0, 0], d = 1e9;
  for (let i = 1; i < tr.bottom.length; i++) { const [px, pz] = tr.bottom[i - 1], ex = tr.bottom[i][0] - px, ez = tr.bottom[i][1] - pz, u = Math.max(0, Math.min(1, ((a[0] - px) * ex + (a[1] - pz) * ez) / (ex * ex + ez * ez))), v = [px + ex * u, pz + ez * u], h = Math.hypot(v[0] - a[0], v[1] - a[1]); if (h < d) { d = h; best = v; } }
  let w = 0;
  for (let s = 0; s < d; s += 5) { t.sample(a[0] + ((best[0] - a[0]) * s) / d, a[1] + ((best[1] - a[1]) * s) / d, o); if (!Number.isNaN(o.water)) w += 5; }
  console.log('width at', a.map(Math.round).join(','), 'new', Math.round(d), 'water now', w);
}
