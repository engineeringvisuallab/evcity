// Dev: every road structure in the structure layer: design, road, length, span, width, straightness, deck heights.
import { TerrainGenerator } from '../../src/terrain/TerrainGenerator';
import { Config } from '../../src/core/Config';
import { ringStructures, otherRoadStructures, isNodeViaduct, RING_DESIGNS } from '../../src/roads/ring/RingBridgeGeometry';
const g = new TerrainGenerator(Config.world.seed);
const roads = g.roads as any;
const all = [...ringStructures(roads), ...otherRoadStructures(roads)];
all.forEach((b: any, k: number) => {
  const r = roads.roads.find((q: any) => q.id === b.roadId);
  const ax = r.xs[b.i0], az = r.zs[b.i0], bx = r.xs[b.i1], bz = r.zs[b.i1];
  const L = Math.hypot(bx - ax, bz - az);
  let dev = 0;
  for (let i = b.i0; i <= b.i1; i++) { const t = ((r.xs[i] - ax) * (bx - ax) + (r.zs[i] - az) * (bz - az)) / (L * L); const px = ax + t * (bx - ax), pz = az + t * (bz - az); dev = Math.max(dev, Math.hypot(r.xs[i] - px, r.zs[i] - pz)); }
  const design = isNodeViaduct(roads, b) ? 'node' : ((RING_DESIGNS as any)[k] ?? 'plain');
  console.log(k, design, r.name ?? r.id, b.type, 'len', b.lengthM.toFixed(0), 'span', b.spanM.toFixed(0), 'hw', b.deckHalfWidth.toFixed(1), 'chord', L.toFixed(0), 'dev', dev.toFixed(1), 'y', r.ys[b.i0].toFixed(1), r.ys[b.i1].toFixed(1), 'water', b.waterY.toFixed(1), 'clr', b.clearanceM.toFixed(1), 'c', b.centerX.toFixed(0), b.centerZ.toFixed(0));
});
