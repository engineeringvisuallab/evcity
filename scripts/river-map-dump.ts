import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { writeFileSync } from 'fs';
const g = new TerrainGenerator(Config.world.seed);
const segs = g.rivers.segments.map((s) => ({ ax: s.ax, az: s.az, bx: s.bx, bz: s.bz, hwA: s.hwA, hwB: s.hwB, wsA: s.wsA, wsB: s.wsB, fixed: !!s.fixed }));
const lakes = (g.lakes as any).lakes.map((l: any) => ({ x: l.x, z: l.z, R: l.R }));
writeFileSync('/home/claude/river_dump.json', JSON.stringify({ segs, lakes }));
console.log(segs.length, 'segments', lakes.length, 'lakes');
