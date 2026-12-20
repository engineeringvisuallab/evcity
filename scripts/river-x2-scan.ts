// RIVER x2 scan: npx tsx scripts/river-x2-scan.ts  (data only) - how much wider can the river get with nothing disturbed
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
const set = process.argv[2] ? JSON.parse(process.argv[2]) : {};
Object.assign(Config.terrain.bigWater.river, set);
const g = new TerrainGenerator(Config.world.seed);
const bw: any = g.bigWater;
let oldA = 0;
for (const s of g.rivers.segments as any[]) oldA += s.len * (s.hwA + s.hwB);
const parts: any[] = bw.parts;
let widths: number[] = [];
let ratioSum = 0, n = 0, wide = 0;
for (const q of parts) { const r = ((q.w2A + q.w2B) / (q.hwA + q.hwB)); ratioSum += r; n++; if (r > 2) wide++; widths.push(q.w2A + q.w2B); }
widths.sort((a, b) => a - b);
console.log(JSON.stringify(set), 'oldArea km2', (oldA / 1e6).toFixed(2), 'extra km2', (bw.stats.extraAreaM2 / 1e6).toFixed(2), 'parts', n, 'meanRatio', (ratioSum / n).toFixed(2), 'parts>2x', wide, 'wet width median/p90/max', (widths[n >> 1]).toFixed(0), (widths[Math.floor(n * .9)]).toFixed(0), widths[n - 1].toFixed(0));
