/**
 * Integrated Solid Waste Management Complex, metres. Local frame: x east, y up, z south, origin = site centre.
 * Pad 320 x 210 m at world (210, -2735). The gate is on the SOUTH side (the 6-lane road R6-13 passes 39 m south of the pad). Step plan: HANDOFF_WASTE_BN.md.
 *
 *  z = 100            gate: in lane (x -9, north-bound) and out lane (x +9, south-bound) of the 26 m haul road, gate house between them
 *  z = 83 .. 97       weighbridges (one per lane);  z = 52 .. 62 wheel wash on the out lane
 *  z = 70             cross road (10 m, x -150 .. 150)
 *  z = 81 .. 95       administration (west) and environmental lab (east), doors to the cross road
 *  x = 0, z 100 .. -90  haul road (26 m, two lanes) to the treatment area
 *  W2  x -150 .. -30, z -95 .. 55: tipping apron x -50..-14, z -88..-40; tipping hall x -120..-50, z -84..-44 (open to the east);
 *      recycling building (MRF) x -120..-50, z -26..10 (open to the south); material bays x -118..-48, z 16..30; forklift lane z 37; branch road z 48;
 *      fire water tank (-140, 40)
 *  W3  x 25 .. 150, z -35 .. 55: waste-to-energy plant z -28..0 (bunker hall x 28..55, boiler house x 56..80, turbine hall x 81..104, flue gas cleaning x 106..128,
 *      stack (126, -8) 45 m, cooling tower (141, -14), switchyard x 132..148, z 0..10); east branch road z 14 (8 m, x 13..152) with the tipping apron z 0..10;
 *      compost yard x 28..92, z 22..52 (5 windrows + turner + bagging shed); biogas: 2 digesters (112, 38) and (134, 38) r 8, CHP container, flare; north-south road x 100 (z 14..70)
 *  W4  x 25 .. 150, z -95 .. -40: sanitary landfill cell x 32..114, z -92..-44 (clay bund 3 m with 1:2 slopes; working face x 36..60 next to
 *      the haul road with compactor + dozer, ramp z -68 through the WEST bund gap; closed east part x 60..110 with grass cover + 6 gas wells, gas flare (151, -52));
 *      leachate pond x 124..148, z -93..-62, treatment container (132, -50); access drive from the gate to the end of R6-13 (parts/drive.ts)
 */
import type { Rect } from '../../core/Site';

export const SITE: Rect = { minX: -155, maxX: 155, minZ: -100, maxZ: 100 };
export const PAD: Rect = { minX: -160, maxX: 160, minZ: -105, maxZ: 105 };

export const L = {
  gate: { x: 0, z: 100 },
  laneIn: -9,
  laneOut: 9,
  haulHalf: 13,
  haulZ0: 104,
  haulZ1: -90,
  crossZ: 70,
  weigh: { z: 90, len: 14, w: 3.6 },
  wash: { z: 57, len: 10, w: 4.2 },
  admin: { x: -70, z: 88, w: 34, d: 14, h: 8 },
  lab: { x: 70, z: 88, w: 28, d: 14, h: 5 },
  turnZ: -60,
  hall: { x: -85, z: -64, w: 70, d: 40, h: 14 },
  mrf: { x: -85, z: -8, w: 70, d: 36, h: 10 },
  apron: { x0: -50, x1: -14, z0: -88, z1: -40 },
  bays: { x0: -118, z0: 16, z1: 30, w: 16, gap: 2 },
  branchZ: 48,
  forkZ: 37,
  eastZ: 14,
  bunker: { x: 41.5, z: -14, w: 27, d: 28, h: 15 },
  boiler: { x: 68, z: -14, w: 24, d: 28, h: 28 },
  turb: { x: 92.5, z: -17, w: 23, d: 22, h: 12 },
  stack: { x: 126, z: -8, r: 1.6, h: 45 },
  cool: { x: 141, z: -14 },
  compost: { x0: 28, x1: 92, z0: 22, z1: 52 },
  dig1: { x: 112, z: 38, r: 8, h: 9 },
  dig2: { x: 134, z: 38, r: 8, h: 9 },
  roadX: 100,
  fill: { x0: 32, x1: 114, z0: -92, z1: -44, workX1: 60, rampZ: -68, flare: { x: 151, z: -52 } },
  leach: { x0: 124, x1: 148, z0: -93, z1: -62, tx: 132, tz: -49 },
} as const;
