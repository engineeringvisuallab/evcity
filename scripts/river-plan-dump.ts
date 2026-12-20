import { writeFileSync } from 'fs';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { airportKeepout } from '../src/airport';
const g = new TerrainGenerator(Config.world.seed);
const S = g.makeSample();
const H = (x: number, z: number) => { g.sample(x, z, S); return S.h; };
const X0 = 1500, X1 = 4300, Z0 = -4800, Z1 = -2300, st = 50;
const rows: number[][] = [], keep: number[][] = [];
for (let z = Z0; z <= Z1; z += st) { const r: number[] = [], k: number[] = []; for (let x = X0; x <= X1; x += st) { r.push(Math.round(H(x, z))); k.push(airportKeepout(x, z) ? 1 : 0); } rows.push(r); keep.push(k); }
const route: [number, number][] = [[3450, -3350], [2950, -3330], [2650, -3310], [2430, -3320], [2231, -3332]];
const rr = route.map(([x, z]) => ({ x, z, h: Math.round(H(x, z)), keep: airportKeepout(x, z) }));
const segs = g.rivers.segments.filter((s) => s.ax > X0 && s.ax < X1 && s.az > Z0 && s.az < Z1).map((s) => [s.ax, s.az, s.bx, s.bz]);
writeFileSync('/tmp/claude-0/-home-claude/6359a3ca-131a-5eb4-99d5-b01acc2527fb/scratchpad/out/river_dump.json', JSON.stringify({ X0, X1, Z0, Z1, st, rows, keep, rr, segs }));
console.log(JSON.stringify(rr));
process.exit(0);
