// npx tsx scripts/river-x2-ratio.ts : per part, new width / old widened width; which parts are limited by what
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
Config.terrain.bigWater.river.x2.enabled = false;
const g0 = new TerrainGenerator(Config.world.seed);
const old = new Map<string, any>();
for (const q of (g0.bigWater as any).parts) old.set(`${Math.round(q.ax)},${Math.round(q.az)}`, q);
Config.terrain.bigWater.river.x2.enabled = true;
const g1 = new TerrainGenerator(Config.world.seed);
const bins = [0, 0, 0, 0, 0, 0]; let n = 0; const hist: Record<string, number> = {};
let lenBy = [0, 0, 0, 0];
for (const q of (g1.bigWater as any).parts) {
  const o = old.get(`${Math.round(q.ax)},${Math.round(q.az)}`);
  const wn = q.w2A + q.w2B, wo = o ? o.w2A + o.w2B : q.hwA + q.hwB;
  const r = wn / wo; n++;
  const k = r < 1.05 ? '1.0' : r < 1.5 ? '1.05-1.5' : r < 2 ? '1.5-2' : r < 2.4 ? '2-2.4' : '2.4+';
  hist[k] = (hist[k] || 0) + q.len;
}
console.log('length (m) by new/old ratio', JSON.stringify(hist), 'parts', n);
