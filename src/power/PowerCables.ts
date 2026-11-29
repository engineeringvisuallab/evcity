// POWER LINES, STEP P2: where the cables hang on a tower and what a cable looks like between two towers (pure maths, NO three.js, so the mesh builder, the game and the headless check share ONE truth).
// Tower frame: local +x = along the cross-arms (to the side of the line), +y up, +z along the line. The tower stands at the ground height `y`; `h` = the height of the LOWEST conductor attach point + 3 m
// (the reference of step P1: the router keeps that conductor >= 7 m above the ground). So the lowest conductor hangs at y + h - 3, the other arms are above it, the earth wire is on top.
import { sagOf, type Kv } from './PowerNetwork';

export type Shape = 'lattice' | 'pole';
export interface TowerData { x: number; z: number; y: number; h: number; type: string; yaw: number }
export interface Vec { x: number; y: number; z: number }
/** One cable: ax = sideways distance from the tower axis (m), dy = height of the attach point above h (m). */
export interface Hang { ax: number; dy: number }
export interface Layout { cond: Hang[]; earth: Hang[]; /** length of an insulator string (m): the arm is `ins` above the conductor */ ins: number; /** height of the tower peak above h */ top: number }

/** ASSUMED real-world-like layouts: 230 kV = double circuit (6 conductors on 3 arm levels, both sides) + 1 earth wire; 132 kV = single circuit (3 conductors, arms alternate sides) + 1 earth wire. */
export const LAYOUT: Record<Kv, Layout> = {
  230: { cond: [{ ax: -9, dy: -3 }, { ax: 9, dy: -3 }, { ax: -7.5, dy: 3 }, { ax: 7.5, dy: 3 }, { ax: -6, dy: 9 }, { ax: 6, dy: 9 }], earth: [{ ax: 0, dy: 15 }], ins: 2.2, top: 16 },
  132: { cond: [{ ax: -4.5, dy: -3 }, { ax: 4.5, dy: 1.5 }, { ax: -4.5, dy: 6 }], earth: [{ ax: 0, dy: 10 }], ins: 1.6, top: 11 },
  33: { cond: [{ ax: -2.2, dy: -3 }, { ax: 2.2, dy: -3 }, { ax: 0.4, dy: 0.6 }], earth: [], ins: 0.9, top: 3 }, // 33 kV: 3 conductors in a delta (2 on a cross-arm, 1 on top), no earth wire
  11: { cond: [{ ax: -1.05, dy: -3 }, { ax: 1.05, dy: -3 }, { ax: 0, dy: -0.6 }], earth: [], ins: 0.45, top: -1.0 }, // 11 kV (P4c): 2 pin insulators on a 2.4 m cross-arm (lowest conductors h - 3) + 1 on the pole top (conductor h - 0.6, pole top h - 1.0: the top pin is 2.4 m above the arm); ins = height of a pin insulator, the arm is `ins` BELOW the conductor
};

/** 11 kV: always a pole. 230 kV: always a 4-leg lattice tower. 132 kV: a single steel pole on a straight run, a 4-leg lattice tower where the line bends, ends or is tapped. */
export const shapeOf = (kv: Kv, type: string): Shape => (kv === 11 || (kv !== 230 && type === 'suspension') ? 'pole' : 'lattice'); // 11 kV: always a pole (a bend / end pole is a TWIN pole, see PowerMesh)
export const isStrain = (type: string): boolean => type !== 'suspension';
/** Half width of the base of a lattice tower (m). */
export const baseHalf = (kv: Kv, type: string, h: number): number => Math.max(kv === 33 ? 1.4 : 2.4, 0.085 * (h + LAYOUT[kv].top)) * (isStrain(type) ? 1.3 : 1);
/** The tower round the heights: h goes up to the next 0.5 m so a tower mesh can be shared. */
export const roundH = (h: number): number => Math.ceil(h * 2 - 1e-9) / 2;

/** World position of the cables on a tower: the conductors first (LAYOUT[kv].cond order), then the earth wire(s). */
export function attach(kv: Kv, t: TowerData): Vec[] {
  const L = LAYOUT[kv], sx = Math.sin(t.yaw), sz = -Math.cos(t.yaw); // local +x in world (x, z) for a tower looking along yaw
  return [...L.cond, ...L.earth].map((c) => ({ x: t.x + sx * c.ax, y: t.y + t.h + c.dy, z: t.z + sz * c.ax }));
}

/** The points of the cable between two attach points: a parabola with the sag of P1 (sag = len^2 / 13500) at mid span, a point every `step` m (at least 6 pieces). */
export function catenary(a: Vec, b: Vec, step: number): Vec[] {
  const L = Math.hypot(b.x - a.x, b.z - a.z), sag = sagOf(L), n = Math.max(6, Math.ceil(L / step)), out: Vec[] = [];
  for (let k = 0; k <= n; k++) { const t = k / n; out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - 4 * sag * t * (1 - t), z: a.z + (b.z - a.z) * t }); }
  return out;
}

/** Shortest distance (m, in x / z) from a point to the segment a - b. */
export function distToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez, t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * ex + (pz - az) * ez) / l2)) : 0;
  return Math.hypot(px - (ax + ex * t), pz - (az + ez * t));
}
