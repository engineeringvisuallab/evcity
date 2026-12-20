// RIVERSIDE ROAD scan: npx tsx scripts/river-road-scan.ts  (data only) - which roads run beside the river (edge distance 15..130 m of the final water)
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { collectCentreSet } from '../src/roads/debug/RoadCentreSet';
const g = new TerrainGenerator(Config.world.seed);
const o = g.makeSample();
const wet = (x: number, z: number): boolean => { g.sample(x, z, o); return !Number.isNaN(o.water) && o.h < o.water && o.water > 3; };
const res: any[] = [];
for (const l of collectCentreSet(g).lines) {
  if (l.source !== 'built') continue;
  let run: { i0: number; i1: number; dmin: number; dsum: number; n: number } | null = null; const runs: any[] = [];
  l.pts.forEach((p, i) => {
    const e = { d: Infinity, level: 0 }; g.rivers.edgeDistance(p[0], p[1], e);
    let d = Infinity;
    if (e.d < 300) {
      for (let a = 0; a < 16 && d > 130; a++) { const c = Math.cos(a * Math.PI / 8), s = Math.sin(a * Math.PI / 8); for (let r = 8; r <= 130; r += 8) if (wet(p[0] + c * r, p[1] + s * r)) { d = Math.min(d, r); break; } }
    }
    const near = d <= 130 && p[2] > 3;
    if (near) { if (!run) run = { i0: i, i1: i, dmin: d, dsum: 0, n: 0 }; run.i1 = i; run.dmin = Math.min(run.dmin, d); run.dsum += d; run.n++; }
    else if (run) { runs.push(run); run = null; }
  });
  if (run) runs.push(run);
  for (const r of runs) {
    let len = 0; for (let i = r.i0 + 1; i <= r.i1; i++) len += Math.hypot(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1]);
    if (len >= 150) res.push({ road: l.id, cls: l.cls, len: Math.round(len), dmin: r.dmin, dmean: Math.round(r.dsum / r.n), from: l.pts[r.i0].slice(0, 2).map(Math.round), to: l.pts[r.i1].slice(0, 2).map(Math.round) });
  }
}
res.sort((a, b) => b.len - a.len);
console.log(res.length, 'riverside stretches >= 150 m'); for (const r of res.slice(0, 40)) console.log(JSON.stringify(r));
