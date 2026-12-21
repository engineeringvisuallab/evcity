// Which buildings stand in water, in the lake margin or on a road? npx tsx scripts/object-clear-check.ts [probe x z]
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { BUILDING_PLACEMENTS } from '../src/buildings/Placements';
import { FILL_PLACEMENTS } from '../src/buildings/PlacementsFill';
import { DRAWN_FILL_PLACEMENTS } from '../src/buildings/PlacementsResidential';
import { RIVER_REMOVED } from '../src/buildings/RiverRemoved';
const g: any = new TerrainGenerator(Config.world.seed), o = g.makeSample();
const wet = (x: number, z: number) => { g.sample(x, z, o); return !Number.isNaN(o.water) && o.h < o.water; };
const onRoad = (x: number, z: number) => { for (const r of g.roads.roads) for (let i = 1; i < r.xs.length; i++) { const ax = r.xs[i-1], az = r.zs[i-1]; if (Math.abs(ax - x) > 80 || Math.abs(az - z) > 80) continue; const dx = r.xs[i]-ax, dz = r.zs[i]-az, t = Math.max(0, Math.min(1, ((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))); g.sample(x, z, o); if (Math.hypot(ax+dx*t-x, az+dz*t-z) < r.halfWidth + r.shoulder && Math.abs(r.ys[i] - o.h) < 4) return r.name; } return ''; };
for (const [list, set] of [['hand', BUILDING_PLACEMENTS], ['fill', FILL_PLACEMENTS], ['res', DRAWN_FILL_PLACEMENTS]] as const) for (const b of set as any[]) {
  if (list !== 'hand' && RIVER_REMOVED.has(`${b.id}|${b.x}|${b.z}`)) continue;
  let w = 0, n = 0, ring = 0, road = '';
  const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0);
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const u = i / 8 * b.W, v = j / 8 * b.D, x = b.x + u*c + v*s, z = b.z - u*s + v*c; n++; if (wet(x, z)) w++; road ||= onRoad(x, z); }
  for (let k = 0; k < 16; k++) if (wet(b.x + Math.cos(k*Math.PI/8) * (Math.max(b.W, b.D)/2 + 15), b.z + Math.sin(k*Math.PI/8) * (Math.max(b.W, b.D)/2 + 15))) ring++;
  if (w || road || ring > 3) console.log(list, b.id, Math.round(b.x), Math.round(b.z), 'wet', (w/n*100).toFixed(0)+'%', 'ring', ring+'/16', road);
}
