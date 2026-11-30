// BIG WATER step B1 (data only): every bridge / culvert, the river under it, and how much free land lies beside the road at both ends.
// npx tsx scripts/bigwater-bridges.ts   -> prints a table + writes /tmp/bw_bridges.json
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import * as fs from 'fs';
const g = new TerrainGenerator(Config.world.seed);
const blocked = g.bwBlocked!;
const roads: any[] = g.roads.roads as any[];
const rows: any[] = [];
for (const b of g.roads.bridges as any[]) {
  const r = roads[b.roadId];
  if (!r) continue;
  const p0 = [r.xs[b.i0], r.zs[b.i0]], p1 = [r.xs[b.i1], r.zs[b.i1]];
  const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
  const tx = (p1[0] - p0[0]) / L, tz = (p1[1] - p0[1]) / L; // road direction over the bridge
  // free run (m) beyond each deck end, measured on lines 45 m and 60 m beside the road (the road itself is always 'blocked')
  const free = (end: number[], sgn: number): number => {
    let best = 0;
    for (let d = 0; d <= 400; d += 20) {
      let okd = true;
      for (const off of [-60, -45, 45, 60]) if (blocked(end[0] + tx * sgn * d - tz * off, end[1] + tz * sgn * d + tx * off)) { okd = false; break; }
      if (!okd) break;
      best = d;
    }
    return best;
  };
  // river half width under the centre
  const rv: any = (g.rivers as any).nearest(b.centerX, b.centerZ);
  const hw = rv ? rv.seg.hwA + (rv.seg.hwB - rv.seg.hwA) * rv.t : 0;
  const dr = rv ? rv.d : -1;
  // true wet width of the river along the road (count wet points)
  const s = g.makeSample();
  let wet = 0;
  for (let k = b.i0; k <= b.i1; k++) { g.sampleNatural(r.xs[k], r.zs[k], s); if (!Number.isNaN(s.water) && s.h < s.water) wet++; }
  rows.push({ id: b.id, road: r.name, type: b.type, x: Math.round(b.centerX), z: Math.round(b.centerZ), len: Math.round(b.lengthM), wetW: Math.round(wet * (r.step ?? 8)), riverHw: +hw.toFixed(1), riverDist: Math.round(dr), deckY: +r.ys[(b.i0 + b.i1) >> 1].toFixed(1), waterY: +b.waterY.toFixed(1), clear: +b.clearanceM.toFixed(1), freeA: free(p0, -1), freeB: free(p1, 1) });
}
fs.writeFileSync('/tmp/bw_bridges.json', JSON.stringify(rows));
console.log('bridges', rows.length, 'culverts', (g.roads as any).culverts?.length);
console.log('id road type x z len wetW riverHw dist deckY waterY clear freeA freeB');
for (const q of rows) console.log([q.id, q.road, q.type, q.x, q.z, q.len, q.wetW, q.riverHw, q.riverDist, q.deckY, q.waterY, q.clear, q.freeA, q.freeB].join('\t'));
