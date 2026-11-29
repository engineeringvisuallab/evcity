// GAS-1 check: the natural gas field pad stands inside its engineering area, on the flat west part, at the farm level, with no crop field on it.
//   npx tsx scripts/gas-site-test.ts
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { ENGINEERING_BY_ID, ENGINEERING_GATES } from '../src/city/EngineeringZones';
import { FARM_FIELDS } from '../src/farm/FarmFields';
import * as THREE from 'three';
import { GAS_PAD, GAS_ZONES, createGasField } from '../src/engineering/resource/gas-field';
import * as A from '../src/engineering/resource/gas-field/access';
import * as AC from '../src/engineering/resource/gas-field/activity';
import * as O from '../src/engineering/resource/gas-field/office';
import * as S from '../src/engineering/resource/gas-field/storage';
import * as P from '../src/engineering/resource/gas-field/processing';
import { WELLS, WELL_PAD_SIZE, RIG_PAD, HEADER_X, HEADER_END_Z } from '../src/engineering/resource/gas-field/wells';

let bad = 0;
const ok = (c: boolean, m: string) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) bad++; };
const g = new TerrainGenerator(Config.world.seed);
const site = g.infra.find((s) => s.id === 'gas')!;
const area = ENGINEERING_BY_ID.get('eng-gasfield')!;
ok(!!site, "InfraSites has the 'gas' placement");

// pad + grading skirt inside the area
const x0 = site.x + site.rect.x0 - 30, x1 = site.x + site.rect.x1 + 30, z0 = site.z + site.rect.z0 - 30, z1 = site.z + site.rect.z1 + 30;
ok(x0 >= area.x0 && x1 <= area.x1 && z0 >= area.z0 && z1 <= area.z1, `pad + 30 m skirt inside the area (${x0}..${x1}, ${z0}..${z1})`);
ok(Math.abs(site.x - (site.x + 0)) < 1e-9 && site.rect.x1 - site.rect.x0 === GAS_PAD.maxX - GAS_PAD.minX && site.rect.z1 - site.rect.z0 === GAS_PAD.maxZ - GAS_PAD.minZ, 'model pad size = placement pad size');

// floor = the level of the South-West Farm (the pad overlaps it)
const farmY = (g as any).farmPads.floors[1] as number;
ok(Math.abs(site.floorY - farmY) < 0.05, `floor ${site.floorY.toFixed(2)} m = South-West Farm level ${farmY.toFixed(2)} m`);

// gate on the south edge, inside the pad width
const gate = ENGINEERING_GATES['eng-gasfield'];
ok(!!gate && gate.side === 'S' && gate.at - gate.width / 2 >= area.x0 && gate.at + gate.width / 2 <= area.x1, 'south gate is on the area edge');
ok(Math.abs(gate.at - site.x) < 1, 'gate is in line with the pad centre');

// no crop field on the pad or its skirt
const hit = FARM_FIELDS.filter((f) => f.cx + f.w / 2 > x0 && f.cx - f.w / 2 < x1 && f.cz + f.d / 2 > z0 && f.cz - f.d / 2 < z1);
ok(hit.length === 0, `no crop field on the pad (${hit.length} found)`);
ok(FARM_FIELDS.filter((f) => f.zone === 'agri-southwest').length === 11, `South-West Farm keeps its other 11 fields (${FARM_FIELDS.filter((f) => f.zone === 'agri-southwest').length})`);

// zones inside the pad, apart from each other and from the roads (spine x -5..5, cross road z 68..78)
const R = GAS_PAD;
let zonesOk = true;
for (const [, , cx, cz, w, d] of GAS_ZONES) {
  if (cx - w / 2 < R.minX || cx + w / 2 > R.maxX || cz - d / 2 < R.minZ || cz + d / 2 > R.maxZ) zonesOk = false;
  if (cx - w / 2 < 5 && cx + w / 2 > -5) zonesOk = false;
  if (cz - d / 2 < 78 && cz + d / 2 > 68 && cx + w / 2 > 5) zonesOk = false;
}
for (let i = 0; i < GAS_ZONES.length; i++) for (let j = i + 1; j < GAS_ZONES.length; j++) {
  const a = GAS_ZONES[i], b = GAS_ZONES[j];
  if (Math.abs(a[2] - b[2]) < (a[4] + b[4]) / 2 && Math.abs(a[3] - b[3]) < (a[5] + b[5]) / 2) zonesOk = false;
}
ok(zonesOk, 'four zones inside the pad, not on the roads, not overlapping');

// GAS-2: wells, rig and gathering header inside the well-field zone, apart from each other
const wz = GAS_ZONES.find((z) => z[0] === 'wells')!;
const zx0 = wz[2] - wz[4] / 2, zx1 = wz[2] + wz[4] / 2, zz0 = wz[3] - wz[5] / 2, zz1 = wz[3] + wz[5] / 2;
const h = WELL_PAD_SIZE / 2;
ok(WELLS.length === 6 && WELLS.every(([, x, z]) => x - h >= zx0 && x + h <= zx1 && z - h >= zz0 && z + h <= zz1), 'six well pads inside the well-field zone');
let apart = true;
for (let i = 0; i < WELLS.length; i++) for (let j = i + 1; j < WELLS.length; j++) if (Math.abs(WELLS[i][1] - WELLS[j][1]) < WELL_PAD_SIZE + 20 && Math.abs(WELLS[i][2] - WELLS[j][2]) < WELL_PAD_SIZE + 20) apart = false;
ok(apart, 'wells are at least 20 m apart (pad edge to pad edge)');
ok(RIG_PAD.cx - RIG_PAD.w / 2 >= zx0 && RIG_PAD.cx + RIG_PAD.w / 2 <= zx1 && RIG_PAD.cz + RIG_PAD.d / 2 <= zz1, 'rig pad inside the well-field zone');
ok(WELLS.every(([, x, z]) => Math.abs(x - RIG_PAD.cx) > (WELL_PAD_SIZE + RIG_PAD.w) / 2 + 5 || Math.abs(z - RIG_PAD.cz) > (WELL_PAD_SIZE + RIG_PAD.d) / 2 + 5), 'rig pad is clear of every well pad (5 m)');
ok(HEADER_X > zx1 - 10 && HEADER_X < zx1 && HEADER_END_Z <= zz1, 'gathering header runs inside the zone edge and ends in the zone');

// the built model: nothing outside the pad, a sane mesh count, the rig is tall but not absurd
const inf = createGasField({ withEnvironment: false });
const box3 = new THREE.Box3().setFromObject(inf.root);
let meshes = 0; inf.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes++; });
console.log(`INFO model: ${meshes} meshes, size x ${box3.min.x.toFixed(0)}..${box3.max.x.toFixed(0)}, y ${box3.min.y.toFixed(1)}..${box3.max.y.toFixed(1)}, z ${box3.min.z.toFixed(0)}..${box3.max.z.toFixed(0)}, ${inf.solids().length} solids`);
ok(box3.min.x >= R.minX - 2 && box3.max.x <= S.EXPORT.xEnd + 2 && box3.min.z >= R.minZ - 2 && box3.max.z <= A.DRIVE.zEnd + 12, 'model stays inside the pad (only the export markers go east, only the access drive goes south)');
let beyond = 0; inf.root.traverse((o) => { if ((o as THREE.Mesh).isMesh && new THREE.Box3().setFromObject(o).max.x > R.maxX + 1) beyond++; });
ok(beyond === Math.floor((S.EXPORT.xEnd - S.EXPORT.xStart) / S.EXPORT.every + 1) * 2, `only the export marker posts (${beyond} meshes) stand east of the pad`);
ok(box3.max.y > 35 && box3.max.y < 60, `tallest point (derrick + its label) ${box3.max.y.toFixed(1)} m`);
ok(inf.tour.length >= 5 && inf.tour.every((t) => t.text.length > 40), `tour has ${inf.tour.length} stops with text`);
let onRoad = 0;
for (const sh of inf.solids()) {
  if (sh.kind !== 'box') continue;
  const [cx, , cz] = sh.c, [hx, , hz] = sh.h;
  if (cx + hx > -6 && cx - hx < 6) onRoad++; // main road corridor (x -5..5, +1 m)
  if (cx - hx < 146 && cx + hx > 4 && cz + hz > 67 && cz - hz < 79) onRoad++; // cross road corridor (z 68..78)
}
ok(onRoad === 0, `no solid stands on the main road or the cross road (${onRoad})`);

// GAS-3: processing equipment inside the processing zone, the pipe rack clears the road, nothing solid stands on the roads
const pz = GAS_ZONES.find((z) => z[0] === 'process')!;
const px0 = pz[2] - pz[4] / 2, px1 = pz[2] + pz[4] / 2, pz0 = pz[3] - pz[5] / 2, pz1 = pz[3] + pz[5] / 2;
const inZone = (x0: number, x1: number, z0: number, z1: number): boolean => x0 >= px0 && x1 <= px1 && z0 >= pz0 && z1 <= pz1;
ok(inZone(P.SEP.cx - P.SEP.len / 2 - 1, P.SEP.cx + P.SEP.len / 2 + 1, P.SEP.cz - P.SEP.r, P.SEP.cz + P.SEP.r), 'separator inside the processing zone');
ok(inZone(P.TEG.cx - P.TEG.r - 1, P.TEG.cx + P.TEG.r + 1, P.TEG.cz - P.TEG.r, P.TEG.cz + P.TEG.r), 'dehydration tower inside the zone');
ok(inZone(P.REBOILER.cx - P.REBOILER.len / 2 - 1, P.REBOILER.cx + P.REBOILER.len / 2 + 1, P.REBOILER.cz - P.REBOILER.r, P.REBOILER.cz + P.REBOILER.r), 'reboiler inside the zone');
ok(inZone(P.CANOPY.cx - P.CANOPY.w / 2, P.CANOPY.cx + P.CANOPY.w / 2, P.CANOPY.cz - P.CANOPY.d / 2, P.CANOPY.cz + P.CANOPY.d / 2), 'compressor canopy inside the zone');
ok(inZone(P.COOLER.cx - P.COOLER.w / 2, P.COOLER.cx + P.COOLER.w / 2, P.COOLER.cz - P.COOLER.d / 2, P.COOLER.cz + P.COOLER.d / 2), 'air cooler inside the zone');
ok(P.CONDENSATE_END.z >= pz0 && P.SALES_END.z >= pz0 && P.CONDENSATE_END.z - pz0 < 5 && P.SALES_END.z - pz0 < 5, 'condensate and sales gas lines end at the north edge of the zone');
ok(P.RACK_Y - 0.32 >= 6, `pipe rack clearance over the road ${(P.RACK_Y - 0.32).toFixed(2)} m (>= 6 m)`);
ok(P.RACK_COLUMNS.every((x) => Math.abs(x) > 6), 'rack columns stand outside the main road');
ok(P.COMPRESSOR_Z.every((z) => z - 2.2 >= P.CANOPY.cz - P.CANOPY.d / 2 && z + 2.2 <= P.CANOPY.cz + P.CANOPY.d / 2), 'both compressor skids stand under the canopy');

// GAS-4: storage zone, dike, safety distances, export pipeline inside the area
const sz = GAS_ZONES.find((z) => z[0] === 'storage')!;
const sx0 = sz[2] - sz[4] / 2, sx1 = sz[2] + sz[4] / 2, sz0 = sz[3] - sz[5] / 2, sz1 = sz[3] + sz[5] / 2;
const D = S.DIKE;
ok(D.x0 >= sx0 && D.x1 <= sx1 && D.z0 >= sz0 && D.z1 <= sz1, 'tank dike inside the storage zone');
ok(S.TANKS.every((t) => t.cx - t.r - 1 > D.x0 && t.cx + t.r + 1 < D.x1 && t.cz - t.r - 1 > D.z0 && t.cz + t.r + 1 < D.z1), 'both tanks stand inside the dike with a gap to the wall');
ok(Math.hypot(S.TANKS[0].cx - S.TANKS[1].cx, S.TANKS[0].cz - S.TANKS[1].cz) - S.TANKS[0].r - S.TANKS[1].r >= 6, 'tanks are at least 6 m apart');
ok(S.METER.cx - S.METER.w / 2 >= sx0 && S.METER.cx + S.METER.w / 2 <= sx1 && S.METER.cz - S.METER.d / 2 >= sz0 && S.METER.cz + S.METER.d / 2 <= sz1, 'metering station inside the storage zone');
ok(S.FLARE.x >= sx0 && S.FLARE.x <= sx1 && S.FLARE.z >= sz0 && S.FLARE.z <= sz1, 'flare stack inside the storage zone');
const fd = (x: number, z: number): number => Math.hypot(S.FLARE.x - x, S.FLARE.z - z);
ok(S.TANKS.every((t) => fd(t.cx, t.cz) - t.r >= 50), `flare is at least 50 m from the tanks (${Math.min(...S.TANKS.map((t) => fd(t.cx, t.cz) - t.r)).toFixed(0)} m)`);
ok(fd(S.METER.cx, S.METER.cz) >= 40, `flare is at least 40 m from the metering station (${fd(S.METER.cx, S.METER.cz).toFixed(0)} m)`);
ok(fd(0, 0) > 100 && fd(-72, 120) > 150, 'flare is far from the main road and from the gate / office zone');
const areaEastLocal = area.x1 - site.x;
ok(S.EXPORT.xEnd <= areaEastLocal - 8 && S.EXPORT.xStart >= R.maxX, `export pipeline markers run from the pad edge to ${S.EXPORT.xEnd} m, inside the area fence (${areaEastLocal.toFixed(0)} m)`);
ok(S.EXPORT.z >= sz0 && S.EXPORT.z <= sz1, 'export pipeline leaves the pad on the storage-zone row');
ok(S.KO_DRUM.z - S.KO_DRUM.len / 2 > S.FLARE.z && S.KO_DRUM.z + S.KO_DRUM.len / 2 < -50, 'knock-out drum lies between the relief line and the stack');

// GAS-5: gate, office, fire protection, safety distances
const gz = GAS_ZONES.find((z) => z[0] === 'gate')!;
const gx0 = gz[2] - gz[4] / 2, gx1 = gz[2] + gz[4] / 2, gz0 = gz[3] - gz[5] / 2, gz1 = gz[3] + gz[5] / 2;
const inGate = (cx: number, cz: number, w: number, d: number): boolean => cx - w / 2 >= gx0 && cx + w / 2 <= gx1 && cz - d / 2 >= gz0 && cz + d / 2 <= gz1;
ok(inGate(O.ADMIN.cx, O.ADMIN.cz, O.ADMIN.w, O.ADMIN.d) && inGate(O.CONTROL.cx, O.CONTROL.cz, O.CONTROL.w, O.CONTROL.d), 'admin office and control room inside the gate zone');
ok(inGate(O.GATEHOUSE.cx, O.GATEHOUSE.cz, O.GATEHOUSE.w, O.GATEHOUSE.d), 'gatehouse inside the gate zone, beside the road (not on it)');
ok(inGate(O.PUMPHOUSE.cx, O.PUMPHOUSE.cz, O.PUMPHOUSE.w, O.PUMPHOUSE.d) && inGate(O.FIRE_TANK.cx, O.FIRE_TANK.cz, 2 * O.FIRE_TANK.r, 2 * O.FIRE_TANK.r), 'fire pump house and fire tank inside the gate zone');
ok(O.PARKING.x0 > 5 && O.PARKING.x1 <= R.maxX && O.PARKING.z0 > 78 && O.PARKING.z1 <= R.maxZ, 'car park is east of the main road, south of the cross road, on the pad');
ok(O.CARS.every(([x, z, len]) => x - len / 2 >= O.PARKING.x0 && x + len / 2 <= O.PARKING.x1 && z >= O.PARKING.z0 && z <= O.PARKING.z1), 'parked vehicles stand inside the car park');
const hy = [...O.HYDRANTS].sort((a, b) => a - b);
let maxGap = 0; for (let i = 1; i < hy.length; i++) maxGap = Math.max(maxGap, hy[i] - hy[i - 1]);
ok(maxGap <= 40, `hydrants at most 40 m apart (${maxGap} m)`);
ok(O.HYDRANTS.every((x) => Math.abs(x) > 6) && O.FIRE_MAIN.buryFrom <= -5 && O.FIRE_MAIN.buryTo >= 5, 'no hydrant on the main road, the fire main is buried under it');
ok(O.FIRE_MAIN.z > 78 && O.FIRE_MAIN.z < GAS_ZONES.find((z) => z[0] === 'gate')![3] - GAS_ZONES.find((z) => z[0] === 'gate')![5] / 2, 'fire main runs in the strip between the cross road and the gate zone');
const hot: [number, number][] = [...WELLS.map(([, x, z]): [number, number] => [x, z]), [RIG_PAD.cx, RIG_PAD.cz], [P.SEP.cx, P.SEP.cz], [P.TEG.cx, P.TEG.cz], [P.CANOPY.cx, P.CANOPY.cz], ...S.TANKS.map((t): [number, number] => [t.cx, t.cz]), [S.FLARE.x, S.FLARE.z]];
const nearest = (x: number, z: number): number => Math.min(...hot.map(([hx, hz]) => Math.hypot(hx - x, hz - z)));
ok(nearest(O.ADMIN.cx, O.ADMIN.cz) >= 90 && nearest(O.CONTROL.cx, O.CONTROL.cz) >= 90, `office and control room are at least 90 m from any well, vessel, tank or the flare (${Math.min(nearest(O.ADMIN.cx, O.ADMIN.cz), nearest(O.CONTROL.cx, O.CONTROL.cz)).toFixed(0)} m)`);
ok(nearest(O.PARKING.x0 + 10, O.PARKING.z0 + 10) >= 40, `car park is at least 40 m from process equipment (${nearest(O.PARKING.x0 + 10, O.PARKING.z0 + 10).toFixed(0)} m)`);
ok(O.WINDSOCK.h >= 8, 'windsock is tall enough to be seen from the whole plant');
ok(Math.hypot(O.ASSEMBLY.x - S.FLARE.x, O.ASSEMBLY.z - S.FLARE.z) > 250, 'assembly point is far from the flare');
ok(O.LIGHTS.every(([x, z]) => !(x > 4 && x < 146 && z > 66 && z < 80)) && O.LIGHTS.every(([x]) => Math.abs(x) > 5.5 || false), 'no street light on the roads');

// GAS-6: access drive, gate, loading bay, moving vehicles and people
const smp = g.makeSample();
const real = (lx: number, lz: number): number => { g.sample(site.x + lx, site.z + lz, smp); return smp.h - site.floorY; };
let maxGrade = 0, prev = real(A.DRIVE.x, A.DRIVE.zStart);
for (let z = A.DRIVE.zStart + 4; z <= A.DRIVE.zEnd; z += 4) { const y = real(A.DRIVE.x, z); maxGrade = Math.max(maxGrade, Math.abs(y - prev) / 4); prev = y; }
ok(maxGrade <= 0.12, `access drive follows the ground: steepest 4 m step is ${(maxGrade * 100).toFixed(1)} % (<= 12 %), average ~5 %`);
const collector = (g.roads.roads as any[]).find((r) => r.id === 106);
let cz = 1e9; for (let i = 0; i < collector.xs.length; i++) if (Math.abs(collector.xs[i] - site.x) < 12) cz = Math.min(cz, collector.zs[i] - site.z - collector.halfWidth);
ok(Math.abs(A.DRIVE.zEnd - cz) < 8, `access drive ends at the collector road edge (drive ${A.DRIVE.zEnd}, road edge ${cz.toFixed(0)})`);
ok(A.GATE.z === area.z1 - site.z && A.GATE.halfGap === gate.width / 2 && Math.abs(gate.at - site.x) < 1, `gate posts stand at the fence gap (z ${A.GATE.z}, half gap ${A.GATE.halfGap})`);
ok(A.DRIVE.halfWidth < A.GATE.halfGap - 3, 'the drive passes the gate with room to spare');
ok(Math.abs(A.DRIVE.zStart - R.maxZ) <= 3, 'the drive starts at the end of the main road');
ok(A.BAY.x0 >= 5 && A.BAY.x1 <= sx1 && A.BAY.z0 >= sz0 && A.BAY.z1 <= sz1, 'loading bay apron joins the main road and stays in the storage zone');
ok(A.LOAD_ARM.z >= A.BAY.z0 && A.LOAD_ARM.z < A.BAY.laneIn - 2 && A.BAY.stopX === A.LOAD_ARM.x, 'loading arm stands at the bay edge, above the stop line');
// vehicles and people: routes keep clear of every solid; left-hand lanes
const boxes = inf.solids().filter((q) => q.kind === 'box') as { kind: 'box'; c: number[]; h: number[] }[];
const cyls = inf.solids().filter((q) => q.kind === 'cyl') as { kind: 'cyl'; c: number[]; r: number; hh: number }[];
const clearance = (x: number, z: number): number => {
  let best = 1e9;
  for (const b of boxes) { if (b.c[1] - b.h[1] > 3 && b.c[1] + b.h[1] > 0) continue; const dx = Math.max(Math.abs(x - b.c[0]) - b.h[0], 0), dz = Math.max(Math.abs(z - b.c[2]) - b.h[2], 0); best = Math.min(best, Math.hypot(dx, dz)); }
  for (const c of cyls) best = Math.min(best, Math.max(0, Math.hypot(x - c.c[0], z - c.c[2]) - c.r));
  return best;
};
const routeClear = (mv: InstanceType<typeof AC.Mover>): number => { let worst = 1e9; for (let d = 0; d <= mv.length; d += 0.5) { const p = mv.pointAt(d); worst = Math.min(worst, clearance(p.x, p.z)); } return worst; };
const tmv = new AC.Mover(AC.TANKER_ROUTE, 6, 40, 5), pmv = new AC.Mover(AC.PICKUP_ROUTE, 6, 55, 4);
ok(routeClear(tmv) >= 1.6, `tanker route stays ${routeClear(tmv).toFixed(1)} m clear of every solid (>= 1.6 m)`);
ok(routeClear(pmv) >= 1.4, `pickup route stays ${routeClear(pmv).toFixed(1)} m clear of every solid (>= 1.4 m)`);
let workerWorst = 1e9;
for (const r of AC.WORKER_ROUTES) workerWorst = Math.min(workerWorst, routeClear(new AC.Mover({ pts: [...r.pts, ...r.pts.slice(0, -1).reverse()], stops: r.stops }, 1.3, 0, 0)));
ok(workerWorst >= 0.6, `all ${AC.WORKER_ROUTES.length} worker routes stay ${workerWorst.toFixed(1)} m clear of every solid (>= 0.6 m)`);
ok(clearance(AC.GUARD.x, AC.GUARD.z) >= 0.6, 'the guard does not stand inside a solid');
ok(AC.LANE.north < 0 && AC.LANE.south > 0 && AC.LANE.east < AC.LANE.west && Math.abs(AC.LANE.north) < 5 && AC.LANE.east > 68 && AC.LANE.west < 78, 'left-hand traffic: north-bound west lane, south-bound east lane, east-bound north lane, west-bound south lane');
ok(tmv.cycle > 60 && pmv.cycle > 60 && tmv.cycle !== pmv.cycle, `vehicle cycles ${tmv.cycle.toFixed(0)} s and ${pmv.cycle.toFixed(0)} s`);
let hiddenT = 0, shownT = 0; for (let t = 0; t < tmv.cycle; t += 1) { if (tmv.distanceAt(t) < 0) hiddenT++; else shownT++; }
ok(hiddenT > 20 && shownT > 60, `the tanker is away for ${hiddenT} s of ${tmv.cycle.toFixed(0)} s`);

// ground: cut and fill on the pad (final surface vs. the pad floor)
const s = g.makeSample();
let cut = 0, fill = 0, maxCut = 0;
for (let x = site.x + site.rect.x0; x <= site.x + site.rect.x1; x += 10) for (let z = site.z + site.rect.z0; z <= site.z + site.rect.z1; z += 10) {
  g.sample(x, z, s);
  if (!Number.isNaN(s.water) && s.water > s.h) { ok(false, `water on the pad at ${x},${z}`); }
  // natural-ground height is not what the pad shows: compare the floor with the ground height OUTSIDE the pad edge instead
}
for (let z = site.z + site.rect.z0; z <= site.z + site.rect.z1; z += 10) {
  const ex = site.x + site.rect.x1 + 40; g.sample(ex, z, s); const d = s.h - site.floorY; if (d > 0) { cut += d; maxCut = Math.max(maxCut, d); } else fill -= d;
}
console.log(`INFO east side 40 m beyond the pad edge: ground up to ${maxCut.toFixed(1)} m above the floor (the skirt grades it back)`);
inf.dispose();
console.log(bad === 0 ? 'ALL PASS' : `${bad} FAILURES`);
process.exit(bad === 0 ? 0 : 1);
