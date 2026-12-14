// Pahari area check: npx tsx scripts/pahari-test.ts
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { CityPlan } from '../src/city/CityPlan';
import { Config } from '../src/core/Config';
import { TreePlacer } from '../src/vegetation/TreePlacement';
import { thinTrees } from '../src/vegetation/PahariCorridor';
import { worldToChunkCoord } from '../src/world/WorldGrid';
const seed = Config.world.seed, g = new TerrainGenerator(seed), tp = new TreePlacer(g, new CityPlan(g.sites), seed);
const c = worldToChunkCoord(-1534, -3749);
const t = tp.place(c.cx, c.cz, 0);
const count = () => t.reduce((n, l) => n + l.length / 6, 0);
const before = count();
thinTrees(g, c.cx, c.cz, t);
console.log('trees before', before, 'after', count());
process.exit(count() < before ? 0 : 1);
