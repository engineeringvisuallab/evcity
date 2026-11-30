import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
const g: any = new TerrainGenerator(Config.world.seed);
const N = 100, C = 100; // 10 km grid, 100 m
const h = (i: number, j: number) => g.baseHeightAt(-5000 + i * C, -5000 + j * C);
const grid: number[][] = [];
for (let j = 0; j <= N; j++) { grid.push([]); for (let i = 0; i <= N; i++) grid[j].push(h(i, j)); }
const peaks: { x: number; z: number; h: number }[] = [];
for (let j = 3; j < N - 3; j++) for (let i = 3; i < N - 3; i++) {
  const v = grid[j][i]; if (v < 100) continue;
  let top = true; for (let dj = -3; dj <= 3 && top; dj++) for (let di = -3; di <= 3; di++) if (grid[j + dj][i + di] > v) { top = false; break; }
  if (top) peaks.push({ x: -5000 + i * C, z: -5000 + j * C, h: Math.round(v) });
}
peaks.sort((a, b) => b.h - a.h);
console.log('PEAKS', JSON.stringify(peaks.slice(0, 14)));
const north = peaks.filter((p) => p.z < -2000);
console.log('NORTH (z<-2000)', JSON.stringify(north));
process.exit(0);
