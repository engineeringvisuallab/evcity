// R2a: where is the main river buried by pads, and what stands in the way? npx tsx scripts/river-r2a.ts
import { readFileSync, writeFileSync } from 'fs';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { collectCentreSet } from '../src/roads/debug/RoadCentreSet';
import { BUILDING_PLACEMENTS } from '../src/buildings/Placements';
import { FILL_PLACEMENTS } from '../src/buildings/PlacementsFill';
const g: any = new TerrainGenerator(Config.world.seed);
const r1 = JSON.parse(readFileSync('docs/river_r1.json', 'utf8'));
const rows = r1.rows as any[];
const pts = rows.map((r) => [r.x, r.z, r.d] as number[]);
// dense centre line every 25 m
const dense: { x: number; z: number; d: number }[] = [];
for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; for (let t = 0; t < 1; t += 0.25) dense.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, d: a[2] + (b[2] - a[2]) * t }); }
const S = g.makeSample(), G = g.makeSample();
const buried: { x: number; z: number; d: number; pad: string }[] = [];
for (const p of dense) {
  g.sampleGround(p.x, p.z, G); g.sample(p.x, p.z, S);
  if (S.h > G.h + 1.5 && p.d < 10500) {
    let pad = '?';
    if (g.airport?.near(p.x, p.z)) pad = 'airport'; else if (g.padsReady && g.farmPads.near(p.x, p.z)) pad = 'farm';
    buried.push({ ...p, pad });
  }
}
// group
const groups: { d0: number; d1: number; pad: string; n: number }[] = [];
for (const b of buried) { const l = groups[groups.length - 1]; if (l && b.d - l.d1 < 80) { l.d1 = b.d; l.n++; } else groups.push({ d0: b.d, d1: b.d, pad: b.pad, n: 1 }); }
console.log('BURIED STRETCHES', JSON.stringify(groups.map((q) => `${q.pad} d ${q.d0.toFixed(0)}-${q.d1.toFixed(0)} (${(q.d1 - q.d0).toFixed(0)} m)`)));
// objects inside the corridor (half width 35 + 60 m) of the buried stretches
const COR = 95;
const objs = [...BUILDING_PLACEMENTS, ...FILL_PLACEMENTS] as any[];
const hit = (x: number, z: number) => buried.some((b) => Math.hypot(b.x - x, b.z - z) < COR);
const nb = objs.filter((o) => hit(o.x, o.z));
console.log('buildings in corridor', nb.length, JSON.stringify(nb.slice(0, 12).map((o: any) => [o.id ?? o.name ?? o.kind ?? '?', Math.round(o.x), Math.round(o.z)])));
const roads = collectCentreSet(g).lines.filter((l) => l.source === 'built');
const rh = new Set<string>();
for (const l of roads) for (const q of l.pts) if (hit(q[0], q[1])) rh.add(l.id);
console.log('roads in corridor', [...rh].join(','));
writeFileSync('docs/river_r2a.json', JSON.stringify({ groups, buildingsInCorridor: nb.length, roads: [...rh] }, null, 1));
process.exit(0);
