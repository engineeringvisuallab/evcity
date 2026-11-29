// POWER LINES, STEP P1: the real world (TerrainGenerator: ground, water, roads, rail, site pads, mall, airport ...) seen as a PowerWorld for the router. Headless: no three.js needed.
// ASSUMED: the no-go areas are the engineering pads (+10 m), the mall (+30 m), EVLab (+30 m), the airports (+30 m), the city cores, the J1 junction (360 m round); the port, the farm pads and
// the 300 ft junction are NOT listed yet (limitations of P1, see HANDOFF_POWER_LINES_BN.md).
import type { TerrainGenerator } from '../terrain/TerrainGenerator';
import { J1_SITE } from '../roads/junction/GroundJ1Geometry';
import type { PowerWorld } from './PowerRouter';
import { CITY_SUBS, citySubLocal } from './PowerCitySubs';
import type { PoleWorld, RoadLine } from './PolePlanner';
import { placementContains } from '../buildings/Placements';
import { farmCovers } from '../farm/FarmFields';
import { farmAreaAt } from '../farm/FarmAreas';

export function terrainPowerWorld(gen: TerrainGenerator, half = 5000, citySubPads = true): PowerWorld {
  const sc = { h: 0, water: NaN, fx: 0, fz: 0 };
  // road + rail edge distance: points every <= 15 m along every road / rail, bucketed in 100 m cells
  const B = 100, bucket = new Map<number, { x: number; z: number; r: number }[]>();
  const key = (bx: number, bz: number): number => (bx + 200) * 1000 + (bz + 200);
  const add = (x: number, z: number, r: number): void => { const k = key(Math.floor(x / B), Math.floor(z / B)); let l = bucket.get(k); if (!l) { l = []; bucket.set(k, l); } l.push({ x, z, r }); };
  const line = (xs: ArrayLike<number>, zs: ArrayLike<number>, r: number): void => {
    for (let i = 0; i + 1 < xs.length; i++) { const L = Math.hypot(xs[i + 1] - xs[i], zs[i + 1] - zs[i]), n = Math.max(1, Math.ceil(L / 15)); for (let k = 0; k <= n; k++) add(xs[i] + ((xs[i + 1] - xs[i]) * k) / n, zs[i] + ((zs[i + 1] - zs[i]) * k) / n, r); }
  };
  for (const r of gen.roads.roads as any[]) line(r.xs, r.zs, (r.section?.halfWidth ?? r.halfWidth ?? 7) + (r.shoulder ?? 1.5) + 2);
  for (const e of gen.rail.edges) line(e.xs, e.zs, 8);
  const inRect = (id: number, x: number, z: number, m: number): boolean => { const s = gen.infra[id], l = { x: 0, z: 0 }; s.toLocal(x, z, l); return l.x > s.rect.x0 - m && l.x < s.rect.x1 + m && l.z > s.rect.z0 - m && l.z < s.rect.z1 + m; };
  return {
    half,
    ground(x, z) { gen.sample(x, z, sc); return { h: sc.h, wet: !Number.isNaN(sc.water) && sc.water > sc.h }; }, // the water check first: wet = water > ground
    roadDist(x, z) {
      let best = 999;
      const bx = Math.floor(x / B), bz = Math.floor(z / B);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = bucket.get(key(bx + i, bz + j)); if (l) for (const p of l) best = Math.min(best, Math.hypot(p.x - x, p.z - z) - p.r); }
      return Math.max(0, best);
    },
    keepOut(x, z) {
      for (let i = 0; i < gen.infra.length; i++) if (inRect(i, x, z, 10)) return true;
      if (gen.mall.contains(x, z, 30) || gen.evlab.contains(x, z, 30) || gen.airport.contains(x, z, 30) || gen.airportSea.contains(x, z, 30)) return true;
      for (const s of gen.sites) if (Math.hypot(x - s.x, z - s.z) < s.coreRadius) return true;
      if (citySubPads) for (const c of CITY_SUBS) { const l = citySubLocal(c, x, z); if (Math.abs(l.x) < c.padW / 2 + 15 && Math.abs(l.z) < c.padD / 2 + 15) return true; } // the city substation pads (+15 m)
      return Math.hypot(x - J1_SITE.x, z - J1_SITE.z) < 360;
    },
  };
}

/** STEP P4c: the same real world for the 11 kV pole planner: the roads as polylines (corridor edge = half width + shoulder + 2 m, the same number the road distance uses) and the places where NO pole may stand
 *  (building plots, engineering site pads, mall, EVLab, library, airports, farm pads, the rail corridor, the city substation pads). The city core is NOT a no-go area here: the poles go into the city. */
export function terrainPoleWorld(gen: TerrainGenerator, half = 5000): PoleWorld {
  const base = terrainPowerWorld(gen, half, false);
  const roads: RoadLine[] = (gen.roads.roads as any[]).map((r) => ({ name: String(r.name), kind: String(r.kind), xs: r.xs, zs: r.zs, edge: (r.section?.halfWidth ?? r.halfWidth ?? 7) + (r.shoulder ?? 1.5) + 2 }));
  const inRect = (id: number, x: number, z: number, m: number): boolean => { const s = gen.infra[id], l = { x: 0, z: 0 }; s.toLocal(x, z, l); return l.x > s.rect.x0 - m && l.x < s.rect.x1 + m && l.z > s.rect.z0 - m && l.z < s.rect.z1 + m; };
  return {
    half, roads, ground: base.ground, roadDist: base.roadDist, keepOut: base.keepOut,
    blocked(x, z) {
      for (let i = 0; i < gen.infra.length; i++) if (inRect(i, x, z, 4)) return true;
      if (gen.mall.contains(x, z, 6) || gen.evlab.contains(x, z, 6) || gen.library.contains(x, z, 6) || gen.protoBuilding.contains(x, z, 6) || gen.agro.contains(x, z, 6) || gen.airport.contains(x, z, 6) || gen.airportSea.contains(x, z, 6)) return true;
      if (placementContains(x, z, 0.5) || farmCovers(x, z, 1.5) || farmAreaAt(x, z, 2) || gen.railForm.inCorridor(x, z, 5)) return true;
      for (const c of CITY_SUBS) { const l = citySubLocal(c, x, z); if (Math.abs(l.x) < c.padW / 2 + 8 && Math.abs(l.z) < c.padD / 2 + 8) return true; }
      return false;
    },
  };
}
