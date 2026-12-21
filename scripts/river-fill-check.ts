// W1 check: earth under the walkway, level against the road, water below, wall foot under the river bed
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { WALK, walkAt, walkBanks } from '../src/park/RiverWalk';
import { USER_RIVER_LEVEL } from '../src/terrain/UserRiver';
import { Config } from '../src/core/Config';

const t = new TerrainGenerator(Config.world.seed);
let n = 0, open = 0, hole = 0, high = 0, bed = 0, worstHole = 0, road = 0, maxStep = 0, low = 99, stp = 0;
for (const b of walkBanks()) for (const p of b) {
  if (p.open || t.heightAt(...walkAt(p, 0)) > p.y + 0.4) { open++; continue; }
  n++;
  low = Math.min(low, p.y - USER_RIVER_LEVEL);
  for (let d = WALK.water + 6; d <= p.e - 0.5; d += 1) {
    const gap = p.y - t.heightAt(...walkAt(p, d));
    if (gap > 0.5) { if (process.env.DBG && hole % 12 === 0) { const [x, z] = walkAt(p, d); const s = t.makeSample(); t.sample(x, z, s); console.log("H", Math.round(x), Math.round(z), "d", d, "e", p.e.toFixed(0), "y", p.y.toFixed(1), "h", s.h.toFixed(1), "w", s.water.toFixed(1), "rd", (await import("../src/terrain/UserRiver")).userRiverDist(x, z).toFixed(0)); } hole++; worstHole = Math.max(worstHole, gap); }
    if (gap < -0.4) high++;
  }
  if (t.heightAt(...walkAt(p, WALK.water - 0.5)) < USER_RIVER_LEVEL - 8) bed++;
  if (p.e > WALK.land) { road++; if (Math.abs(t.heightAt(...walkAt(p, p.e + 0.6)) - p.y) > 0.3) stp++; maxStep = Math.max(maxStep, Math.abs(t.heightAt(...walkAt(p, p.e + 0.6)) - p.y)); }
}
console.log({ samples: n, open, beside_road: road, holes: hole, worstHole: +worstHole.toFixed(2), ground_above: high, wall_short: bed, steps_over_03m: stp, road_edge_step_m: +maxStep.toFixed(2), min_above_water_m: +low.toFixed(2) });
