import { TerrainGenerator } from '../../src/terrain/TerrainGenerator';
import { Config } from '../../src/core/Config';
const g = new TerrainGenerator(Config.world.seed); const s = g.makeSample();
for (const [x, z] of [[550, 3150], [600, 3200], [700, 3150], [550, 3120]]) { g.sample(x, z, s); console.log(x, z, 'h', s.h.toFixed(2), 'water', s.water); }
