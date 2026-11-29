// Headless check (STEP P4a): the 4 city substations (src/power/PowerCitySubs.ts) stand on free, flat, dry land on the REAL world: not in water, not in the rail corridor, not on a building / plot / farm / site pad / road,
// not inside a transmission-line strip, ground within 3 m over the pad, near a road, and far enough from each other.   npm run test:power-city
import { Config } from '../src/core/Config';
import { CityPlan } from '../src/city/CityPlan';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { terrainPowerWorld } from '../src/power/PowerWorldAdapter';
import { placementContains } from '../src/buildings/Placements';
import { farmCovers } from '../src/farm/FarmFields';
import { farmAreaAt } from '../src/farm/FarmAreas';
import { nearPowerLine } from '../src/power/PowerTreeClear';
import { CITY_SUBS, citySubYaw } from '../src/power/PowerCitySubs';

let fails = 0;
const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const gen = new TerrainGenerator(Config.world.seed);
const plan = new CityPlan(gen.sites);
const W = terrainPowerWorld(gen, 5000, false); // false: the city substation pads themselves are not 'no-go' for this check
const sc = gen.makeSample();
ok(CITY_SUBS.length === 4 && CITY_SUBS.filter((s) => s.kind === 'main').length === 1, '4 city substations: 1 main (132/33 kV) + 3 distribution (33/11 kV)');
for (const S of CITY_SUBS) {
  const yaw = citySubYaw(S), c = Math.cos(yaw), s = Math.sin(yaw), why = new Set<string>(); // the same pad frame as the router (local x = (c, -s), local z = (s, c))
  let hmin = 1e9, hmax = -1e9, rdMin = 1e9;
  for (let a = -S.padW / 2 - 10; a <= S.padW / 2 + 10; a += 5) for (let b = -S.padD / 2 - 10; b <= S.padD / 2 + 10; b += 5) { // the pad + a 10 m margin
    const px = S.x + a * c + b * s, pz = S.z - a * s + b * c;
    gen.sample(px, pz, sc); hmin = Math.min(hmin, sc.h); hmax = Math.max(hmax, sc.h);
    if (!Number.isNaN(sc.water) && sc.water > sc.h - 0.5) why.add('water');
    if (gen.railForm.inCorridor(px, pz, 12)) why.add('rail');
    if (placementContains(px, pz, 8)) why.add('building / plot');
    if (farmCovers(px, pz, 8) || farmAreaAt(px, pz, 10)) why.add('farm');
    if (W.keepOut(px, pz)) why.add('no-go area (site pad, mall, airport, city core ...)');
    if (W.roadDist(px, pz) < 8) why.add('road');
    if (gen.mall.contains(px, pz, 15) || gen.evlab.contains(px, pz, 15) || gen.library.contains(px, pz, 15) || gen.protoBuilding.contains(px, pz, 15) || gen.agro.contains(px, pz, 15) || gen.airport.contains(px, pz, 15)) why.add('site plot');
    for (const i of gen.infra) if (i.contains(px, pz, 15)) why.add('engineering site');
    if (plan.areaAt(px, pz)) why.add('planned city area');
    if (Math.abs(a) <= S.padW / 2 && Math.abs(b) <= S.padD / 2 && nearPowerLine(px, pz)) why.add('under a transmission line'); // the pad itself (the city feed ends 20 m outside the pad, its tree strip may touch the 10 m margin)
  }
  for (let a = 0; a < 360; a += 10) for (let d = 10; d <= 120; d += 5) rdMin = Math.min(rdMin, W.roadDist(S.x + Math.cos(a * Math.PI / 180) * d, S.z + Math.sin(a * Math.PI / 180) * d));
  ok(why.size === 0, `${S.id}: pad + 10 m margin is free (${[...why].join(', ') || 'nothing in the way'})`);
  ok(hmax - hmin <= 3, `${S.id}: ground within 3 m over the pad (${(hmax - hmin).toFixed(1)} m)`);
  gen.sample(S.x, S.z, sc);
  ok(Math.abs(sc.h - S.y) < 0.2, `${S.id}: ground height in the data is right (${S.y} vs ${sc.h.toFixed(1)})`);
  const rd = W.roadDist(S.x, S.z);
  ok(rd >= 12 && rd <= 100, `${S.id}: a road is near for access (${rd.toFixed(0)} m from the pad centre to the road edge)`);
}
let near = 0;
for (let i = 0; i < CITY_SUBS.length; i++) for (let j = i + 1; j < CITY_SUBS.length; j++) if (Math.hypot(CITY_SUBS[i].x - CITY_SUBS[j].x, CITY_SUBS[i].z - CITY_SUBS[j].z) < 500) near++;
ok(near === 0, `the substations are >= 500 m from each other (${near} too close)`);
console.log(fails === 0 ? '\nALL OK' : `\n${fails} FAILED`);
process.exit(fails ? 1 : 0);
