import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
const g = new TerrainGenerator(Config.world.seed);
const fixed = g.rivers.segments.filter((s) => s.fixed);
const rows: string[] = [];
fixed.forEach((s, i) => {
  if (i % 4) return;
  const x = (s.ax + s.bx) / 2, z = (s.az + s.bz) / 2;
  const b = g.baseHeightAt(x, z);
  rows.push(`${x.toFixed(0)},${z.toFixed(0)} hw=${s.hwA.toFixed(0)} ws=${s.wsA.toFixed(0)} ground=${b.toFixed(0)} cut=${(b - s.wsA).toFixed(0)}`);
});
const worst = rows.map((r) => ({ r, c: Number(r.split('cut=')[1]) })).sort((a, b) => b.c - a.c).slice(0, 14);
for (const w of worst) console.log(w.r);
