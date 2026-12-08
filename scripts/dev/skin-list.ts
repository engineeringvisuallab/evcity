import { TerrainGenerator } from '../../src/terrain/TerrainGenerator';
import { Config } from '../../src/core/Config';
import { ringStructures, otherRoadStructures, hasSignatureDesign } from '../../src/roads/ring/RingBridgeGeometry';
import { planSkin, buildSkin } from '../../src/roads/ring/BoguraBridgeSkins';
const g = new TerrainGenerator(Config.world.seed);
const roads = g.roads as any;
let tris = 0;
[...ringStructures(roads), ...otherRoadStructures(roads)].forEach((b: any, k: number) => {
  const p = planSkin(roads, b, hasSignatureDesign(roads, b, k), k);
  if (!p) { console.log(k, '-'); return; }
  const grp = buildSkin(roads, p); let t = 0; grp.traverse((o: any) => { if (o.isMesh) t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  tris += t;
  console.log(k, roads.roads[p.roadId].name, p.kind, 'L', (p.joints[p.joints.length-1]-p.joints[0]).toFixed(0), 'subs', p.joints.length-1, 'tris', t);
});
console.log('total tris', tris);
