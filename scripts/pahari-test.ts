// Pahari corridor check: npx tsx scripts/pahari-test.ts
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { PahariCorridor } from '../src/vegetation/PahariCorridor';
const g = new TerrainGenerator(Config.world.seed);
const items = new PahariCorridor(g, Config.world.seed).all();
const road = g.roads.roads.find((r) => r.name === 'R2-2')!;
const m = new Float32Array(2);
const onRoad = items.filter((i) => (g.roads.vegMaskAt(i.x, i.z, 1, m), m[1]! > 0.01)).length;
const chunks = new Map<string, number>();
for (const i of items) { const k = `${Math.floor(i.x / Config.world.chunkSize)},${Math.floor(i.z / Config.world.chunkSize)}`; chunks.set(k, (chunks.get(k) ?? 0) + 1); }
console.log('trees', items.filter((i) => !i.rock).length, 'rocks', items.filter((i) => i.rock).length, 'onRoad', onRoad, 'max/chunk', Math.max(...chunks.values()));
console.log('start', Math.round(road.xs[0]!), Math.round(road.zs[0]!));
process.exit(onRoad || items.length === 0 ? 1 : 0);
