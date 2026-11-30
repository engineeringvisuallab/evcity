/**
 * Engineering Institute (campus) layout, metres. Local frame: x east, y up, z south, origin = site centre.
 * Pad 280 x 180 m. The main gate is on the SOUTH side (nearest road R6-7 is south-west). Step plan: HANDOFF_CAMPUS_BN.md.
 *  z = -61 .. -29   north row (C1): lecture hall (centre), library (east)
 *  x = -129 .. -73  west block (C2): mechanical workshop z -75..-49, materials & structures lab z -38..-14, electrical lab z -5..9;
 *                   yard roads z = -44 and z = -9.5, service road x = -66 down to the spine road; mini wind turbine at (-131, -6)
 *  x = 94 .. 122   east strip (C3): hostel A z -79..-53, hostel B z -49..-23, mess hall z -17..-3; east road x = 128 down to the spine road
 *  x = 52 .. 122, z 8 .. 44  sports ground (C3): running track, football pitch, goals, floodlights, bleachers on the north side
 *  C5 extras (what a real campus also has): z -83..-67 departments of Civil (x -34..-6) and CSE (x 6..34); auditorium x 50..90, z -84..-66;
 *      central mosque x 52..72, z -20..0 and medical centre x 76..90, z -16..-4 side by side east of the quad (between library and sports ground); student centre x -14..14, z 65..77; bank + ATM x 22..34, z 66.5..75.5;
 *      Shaheed Minar (62, 73) on a lawn x 40..84, z 62..84, pond (100, 73) r 9; bus stop (-27, 48.5) and the campus shuttle bus on the spine road (east-bound z 53, west-bound z 57)
 *      campus lake (-103, 30) beside the electrical lab, half axes 23.5 x 10.5 (+4 m sand promenade): x -133 .. -73, z 14 .. 46, island with a pavilion in the middle
 *  z = -22 .. 45    central quad (lawn, cross paths, flag, monument); the mission "meeting-campus" stands at local (-45, -35)
 *  z =  55          spine road (10 m);  z = 62 .. 76 administration + car park;  z = 85 gate
 */
import type { Rect } from '../../core/Site';

export const SITE: Rect = { minX: -135, maxX: 135, minZ: -85, maxZ: 85 };
export const PAD: Rect = { minX: -140, maxX: 140, minZ: -90, maxZ: 90 };

export const L = {
  gate: { x: -90, z: 85 },
  roadZ: 55,
  lecture: { x: 0, z: -45, w: 64, d: 32, h: 12 },
  library: { x: 68, z: -45, w: 40, d: 30, h: 12 },
  admin: { x: -45, z: 69, w: 34, d: 14, h: 8 },
  quad: { x0: -45, x1: 45, z0: -22, z1: 45 },
  workshop: { x: -101, z: -62, w: 56, d: 26, h: 9 },
  matlab: { x: -101, z: -26, w: 56, d: 24, h: 9 },
  elab: { x: -101, z: 2, w: 56, d: 14, h: 6 },
  serviceX: -66,
  eastX: 128,
  hostelA: { x: 108, z: -66, w: 28, d: 26, h: 13 },
  hostelB: { x: 108, z: -36, w: 28, d: 26, h: 13 },
  mess: { x: 108, z: -10, w: 28, d: 14, h: 5 },
  sports: { x: 87, z: 26 },
  civil: { x: -20, z: -75, w: 28, d: 16, h: 12 },
  cse: { x: 20, z: -75, w: 28, d: 16, h: 12 },
  audit: { x: 70, z: -75, w: 40, d: 18, h: 11 },
  mosque: { x: 62, z: -10, w: 20, d: 20, h: 7 },
  medical: { x: 83, z: -10, w: 14, d: 12, h: 5 },
  student: { x: 0, z: 71, w: 28, d: 12, h: 7 },
  bank: { x: 28, z: 71, w: 12, d: 9, h: 4.5 },
  minar: { x: 62, z: 73 },
  pond: { x: 100, z: 73, r: 9 },
  busStop: { x: -27, z: 48.5 },
  lake: { x: -103, z: 30, a: 23.5, b: 10.5 },
  yardRoads: [-44, -9.5],
} as const;
