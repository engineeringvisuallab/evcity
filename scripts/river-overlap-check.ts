// Old roads lying on / beside the river roads (nearly parallel, asphalt closer than 6 m). npx tsx scripts/river-overlap-check.ts
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
const g: any = new TerrainGenerator(Config.world.seed);
const rv = g.roads.roads.filter((r: any) => String(r.name).startsWith('R6-RV'));
for (const r of g.roads.roads) {
  if (rv.includes(r)) continue;
  for (const m of rv) {
    let run: number[] = [];
    const flush = () => { if (run.length > 2) { const a = run[0], b = run[run.length-1]; console.log(r.name, 'w', r.halfWidth, 'x', m.name, 'len', Math.round(r.cum[b]-r.cum[a]), 'of', Math.round(r.length), 's', Math.round(r.cum[a]), '-', Math.round(r.cum[b]), 'from', Math.round(r.xs[a])+','+Math.round(r.zs[a]), 'to', Math.round(r.xs[b])+','+Math.round(r.zs[b])); } run = []; };
    for (let i = 1; i < r.xs.length; i++) {
      let best = 1e9, par = 0; const x = r.xs[i], z = r.zs[i], tx = x - r.xs[i-1], tz = z - r.zs[i-1];
      for (let k = 1; k < m.xs.length; k++) { const ax = m.xs[k-1], az = m.zs[k-1], dx = m.xs[k]-ax, dz = m.zs[k]-az, t = Math.max(0, Math.min(1, ((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))), d = Math.hypot(ax+dx*t-x, az+dz*t-z); if (d < best) { best = d; par = Math.abs(tx*dx+tz*dz)/(Math.hypot(tx,tz)*Math.hypot(dx,dz)||1); } }
      if (best < m.halfWidth + r.halfWidth + 6 && par > 0.85) run.push(i); else flush();
    }
    flush();
  }
}
for (const n of ['R2-18','R2-19','R2-28','SH-21+22','SH-23+24','L-31','C-5']) { const r = g.roads.roads.find((q: any) => q.name === n); if (r) console.log('ROAD', n, r.kind, 'len', Math.round(r.length), [...Array(9)].map((_, i) => { const k = Math.round((r.xs.length-1)*i/8); return Math.round(r.xs[k])+','+Math.round(r.zs[k]); }).join(' ')); }
