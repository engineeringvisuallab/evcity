// River walk: npx tsx scripts/river-walk-check.ts
import * as THREE from 'three';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { RiverWalkLayer } from '../src/park/RiverWalkLayer';
import { WALK, walkAt, walkBanks, riverWalkTrees } from '../src/park/RiverWalk';
const g: any = new TerrainGenerator(Config.world.seed), o = g.makeSample();
let n = 0, overWater = 0;
for (const b of walkBanks()) for (const p of b) { n++; const [x, z] = walkAt(p, WALK.water); g.sample(x, z, o); if (o.h < o.water) overWater++; }
const root = new THREE.Group(), l = new RiverWalkLayer(root, (x, z) => { g.sample(x, z, o); return o.h; }, g.roads);
let tri = 0; root.traverse((m: any) => { if (m.isMesh) tri += m.geometry.index.count / 3; });
console.log({ samples: n, waterEdgeOverWater: overWater, skipped: l.skipped, pieces: l.solids.length, triangles: tri, trees: riverWalkTrees().length, metres: walkBanks().map((b) => Math.round(b[b.length - 1].s)) });
