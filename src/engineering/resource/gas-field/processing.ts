import * as THREE from 'three';
import type { Mats } from '../../core/materials';
import type { SolidShape } from '../../core/solids';
import { AnimSet, flow, spin } from '../../core/anim';
import { box, cyl, cylH, pipe, sphere, valve, V } from '../../core/prims';
import { HEADER_X, HEADER_END_Z } from './wells';

/**
 * GAS-3: GAS PROCESSING (zone 'process', local x 25..145, z -30..60). Local frame as in index.ts (x east, z south, floor 0).
 * The gas follows one line, west to east along z = 30:
 *   gathering header end (-28, 30) -> PIPE RACK over the main road (7.5 m up) -> inlet separator V-101 (liquids out) -> TEG contactor (dries the gas)
 *   -> compressor canopy (2 units) -> discharge header north -> air cooler -> sales gas line to the zone edge (GAS-4 storage / metering continues there).
 * Condensate leaves the separator north along x = 45 to the zone edge (GAS-4 tanks). Glycol loop: contactor <-> reboiler.
 */
export const RACK_Y = 7.5;
export const RACK_COLUMNS: readonly number[] = [-14, 14, 28];
export const SEP = { cx: 45, cz: 30, len: 12, r: 1.6, y: 2.7 };
export const TEG = { cx: 80, cz: 30, r: 1.4, h: 16 };
export const REBOILER = { cx: 80, cz: 48, len: 8, r: 1.1 };
export const CANOPY = { cx: 120, cz: 30, w: 26, d: 12, h: 6 };
export const COMPRESSOR_Z: readonly number[] = [27, 33];
export const COOLER = { cx: 125, cz: -8, w: 18, d: 8 };
export const DISCHARGE_X = 126;
/** Where the condensate and the sales gas lines leave the processing zone (GAS-4 takes over). */
export const CONDENSATE_END = { x: 45, z: -28 };
export const SALES_END = { x: DISCHARGE_X, z: -28 };

type Sol = (cx: number, cy: number, cz: number, hx: number, hy: number, hz: number) => void;

export function buildProcessing(g: THREE.Object3D, m: Mats, anim: AnimSet, solids: SolidShape[]): void {
  const sol: Sol = (cx, cy, cz, hx, hy, hz) => { solids.push({ kind: 'box', c: [cx, cy, cz], q: [0, 0, 0, 1], h: [hx, hy, hz] }); };
  const line = (pts: THREE.Vector3[], r: number, mat: THREE.Material, dots = 0xffe9a0, support = true): void => {
    pipe(g, pts, r, mat, support ? m.concreteDark : undefined);
    flow(anim, g, pts, { color: dots, speed: 3, spacing: 4, size: Math.max(0.12, r * 0.7) });
  };
  const cap = (x: number, y: number, z: number, r: number, sx: number): void => { // half-round vessel end
    const s = sphere(g, r, m.steel, x, y, z);
    s.scale.set(sx, 1, 1);
  };

  // ---- pipe rack over the main road: the gathering header climbs at its end, crosses the road at RACK_Y and comes down in the processing zone
  const inlet = [V(HEADER_X, 0.9, HEADER_END_Z), V(HEADER_X, RACK_Y, HEADER_END_Z), V(30, RACK_Y, HEADER_END_Z), V(30, SEP.y, HEADER_END_Z), V(SEP.cx - SEP.len / 2 - 1.5, SEP.y, HEADER_END_Z)];
  line(inlet, 0.32, m.pipe.gas, 0xffe9a0, false);
  for (const x of RACK_COLUMNS) { // steel frames: two columns and a cross beam
    for (const dz of [-1.8, 1.8]) { box(g, 0.5, RACK_Y - 0.4, 0.5, m.steel, x, 0, HEADER_END_Z + dz); sol(x, (RACK_Y - 0.4) / 2, HEADER_END_Z + dz, 0.25, (RACK_Y - 0.4) / 2, 0.25); }
    box(g, 0.4, 0.4, 4.6, m.steel, x, RACK_Y - 0.75, HEADER_END_Z);
  }
  box(g, 0.2, 0.15, 0.2, m.yellow, HEADER_X, RACK_Y - 0.75, HEADER_END_Z); // marker under the pipe at the riser
  box(g, 60, 0.18, 0.7, m.steel, 1, RACK_Y - 0.9, HEADER_END_Z + 1.3); // cable tray beside the gas line
  valve(g, m, HEADER_X, 5, HEADER_END_Z, 0.5, 'z'); // block valve on the riser

  // ---- inlet separator V-101: horizontal vessel on two saddles, gas in at the west end, gas out at the top, liquids out at the bottom
  cylH(g, SEP.r, SEP.len, m.steel, SEP.cx, SEP.y, SEP.cz, 'x', 24);
  cap(SEP.cx - SEP.len / 2, SEP.y, SEP.cz, SEP.r, 0.5); cap(SEP.cx + SEP.len / 2, SEP.y, SEP.cz, SEP.r, 0.5);
  for (const dx of [-3.5, 3.5]) box(g, 1.2, SEP.y - SEP.r + 0.1, 3.6, m.concreteDark, SEP.cx + dx, 0, SEP.cz);
  cyl(g, 0.4, 0.8, m.steel, SEP.cx - 2, SEP.y + SEP.r - 0.1, SEP.cz, 10); // manway
  sol(SEP.cx, SEP.y, SEP.cz, SEP.len / 2 + 0.8, SEP.r, SEP.r);
  const gasOut = [V(SEP.cx + 2, SEP.y + SEP.r, SEP.cz), V(SEP.cx + 2, 6, SEP.cz), V(TEG.cx - 10, 6, SEP.cz), V(TEG.cx - 10, 2.6, SEP.cz), V(TEG.cx - TEG.r - 0.1, 2.6, SEP.cz)];
  line(gasOut, 0.28, m.pipe.gas);
  const condensate = [V(SEP.cx, SEP.y - SEP.r, SEP.cz), V(SEP.cx, 0.9, SEP.cz), V(SEP.cx, 0.9, CONDENSATE_END.z)];
  line(condensate, 0.14, m.pipe.sludge, 0xb98a4a);
  valve(g, m, CONDENSATE_END.x, 0.9, CONDENSATE_END.z + 4, 0.3, 'z'); // isolation valve (GAS-4 continues from the end of this line)

  // ---- TEG dehydration: contactor tower (wet gas in at the bottom, dry gas out at the top) + reboiler that regenerates the glycol
  cyl(g, TEG.r, TEG.h, m.steel, TEG.cx, 0, TEG.cz, 24);
  cap(TEG.cx, TEG.h, TEG.cz, TEG.r, 1); // dome (a sphere, scaled below)
  for (const y of [3, 7, 11, 15]) cyl(g, TEG.r + 0.08, 0.15, m.concreteDark, TEG.cx, y, TEG.cz, 24); // bands
  box(g, 0.5, TEG.h - 2, 0.9, m.yellow, TEG.cx + TEG.r + 0.2, 1, TEG.cz - 0.6); // ladder cage
  cyl(g, TEG.r + 0.6, 0.3, m.concreteDark, TEG.cx, 0, TEG.cz, 24); // base
  sol(TEG.cx, TEG.h / 2, TEG.cz, TEG.r + 0.1, TEG.h / 2, TEG.r + 0.1);
  cylH(g, REBOILER.r, REBOILER.len, m.steel, REBOILER.cx, 2.1, REBOILER.cz, 'x', 20);
  cap(REBOILER.cx - REBOILER.len / 2, 2.1, REBOILER.cz, REBOILER.r, 0.5); cap(REBOILER.cx + REBOILER.len / 2, 2.1, REBOILER.cz, REBOILER.r, 0.5);
  for (const dx of [-2.5, 2.5]) box(g, 1, 1.1, 2.4, m.concreteDark, REBOILER.cx + dx, 0, REBOILER.cz);
  cyl(g, 0.5, 6, m.steel, REBOILER.cx - 1, 3.2, REBOILER.cz, 14); // still column on top
  cyl(g, 0.15, 4, m.pipe.air, REBOILER.cx - 1, 9.2, REBOILER.cz, 8); // vent stack
  sol(REBOILER.cx, 2.1, REBOILER.cz, REBOILER.len / 2 + 0.6, REBOILER.r, REBOILER.r);
  sol(REBOILER.cx - 1, 6, REBOILER.cz, 0.55, 3, 0.55);
  line([V(TEG.cx + TEG.r + 0.1, 2.4, TEG.cz), V(88, 2.4, TEG.cz), V(88, 2.4, REBOILER.cz), V(REBOILER.cx + REBOILER.len / 2 + 0.6, 2.4, REBOILER.cz)], 0.12, m.pipe.backwash, 0x9fd0b4); // rich glycol to the reboiler
  line([V(REBOILER.cx - REBOILER.len / 2 - 0.6, 2.1, REBOILER.cz), V(73, 2.1, REBOILER.cz), V(73, 10, REBOILER.cz), V(73, 10, TEG.cz), V(TEG.cx - TEG.r - 0.1, 10, TEG.cz)], 0.12, m.pipe.backwash, 0x9fd0b4); // lean glycol back to the top of the tower

  // ---- compressor canopy: roof on four columns, two compressors (casing on the west = gas in, motor on the east)
  const C = CANOPY;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { box(g, 0.6, C.h, 0.6, m.steel, C.cx + sx * (C.w / 2 - 0.3), 0, C.cz + sz * (C.d / 2 - 0.3)); sol(C.cx + sx * (C.w / 2 - 0.3), C.h / 2, C.cz + sz * (C.d / 2 - 0.3), 0.3, C.h / 2, 0.3); }
  box(g, C.w, 0.3, C.d, m.roof, C.cx, C.h, C.cz);
  const dry = [V(TEG.cx, TEG.h + 1.2, TEG.cz), V(TEG.cx, 18, TEG.cz), V(105, 18, TEG.cz), V(105, 1.8, TEG.cz)];
  line(dry, 0.28, m.pipe.gas, 0xfff5cc, false); // dry gas from the top of the tower
  for (const z of COMPRESSOR_Z) {
    box(g, 16, 0.3, 4.4, m.concrete, 114.5, 0, z); // skid
    cylH(g, 1.0, 6, m.casing, 111, 1.8, z, 'x', 18); // compressor casing
    const shaft = new THREE.Group(); shaft.position.set(115.5, 1.8, z); g.add(shaft);
    const sh = cylH(shaft, 0.25, 2.4, m.steel, 0, 0, 0, 'x', 10); sh.name = 'shaft';
    box(shaft, 0.1, 1.0, 0.1, m.yellow, 0, 0, 0); // a bar so the spin can be seen
    spin(anim, shaft, 'x', 9);
    box(g, 6, 2.4, 2.4, m.motor, 119, 0.3, z); // motor
    sol(114.5, 1.9, z, 8, 1.6, 1.8);
    line([V(105, 1.8, TEG.cz), V(105, 1.8, z), V(108, 1.8, z)], 0.24, m.pipe.gas, 0xfff5cc, false); // suction branch
    line([V(111, 2.8, z), V(111, 4.4, z), V(DISCHARGE_X, 4.4, z)], 0.2, m.pipe.gas); // discharge branch
  }
  line([V(DISCHARGE_X, 4.4, COMPRESSOR_Z[1]), V(DISCHARGE_X, 4.4, COOLER.cz + COOLER.d / 2)], 0.26, m.pipe.gas, 0xffe9a0, false); // discharge header north

  // ---- air cooler: a tube bundle on legs with two spinning fans on top; the gas is cooled before it leaves
  const K = COOLER;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { box(g, 0.5, 3.5, 0.5, m.steel, K.cx + sx * (K.w / 2 - 0.5), 0, K.cz + sz * (K.d / 2 - 0.5)); sol(K.cx + sx * (K.w / 2 - 0.5), 1.75, K.cz + sz * (K.d / 2 - 0.5), 0.25, 1.75, 0.25); }
  box(g, K.w, 1.2, K.d, m.steel, K.cx, 3.5, K.cz);
  sol(K.cx, 4.1, K.cz, K.w / 2, 0.6, K.d / 2);
  for (const dx of [-4.5, 4.5]) {
    cyl(g, 2.3, 0.4, m.concreteDark, K.cx + dx, 4.7, K.cz, 24); // fan ring
    const fan = new THREE.Group(); fan.position.set(K.cx + dx, 5.2, K.cz); g.add(fan);
    for (let b = 0; b < 4; b++) { const blade = new THREE.Mesh(new THREE.BoxGeometry(4, 0.08, 0.6), m.yellow); blade.rotation.y = (b * Math.PI) / 4; fan.add(blade); }
    spin(anim, fan, 'y', 7);
  }
  const sales = [V(DISCHARGE_X, 4.1, K.cz - K.d / 2), V(DISCHARGE_X, 4.1, K.cz - K.d / 2 - 2), V(DISCHARGE_X, 0.9, K.cz - K.d / 2 - 2), V(SALES_END.x, 0.9, SALES_END.z)];
  line(sales, 0.3, m.pipe.gas, 0xfff5cc);
  valve(g, m, SALES_END.x, 0.9, SALES_END.z + 4, 0.5, 'z'); // isolation valve (GAS-4 continues from the end of this line)
}
