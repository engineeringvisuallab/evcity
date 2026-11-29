import * as THREE from 'three';
import type { Mats } from '../../core/materials';
import type { SolidShape } from '../../core/solids';
import { AnimSet, every } from '../../core/anim';
import { box, cyl, pipe, building, lightPole, V } from '../../core/prims';

/**
 * GAS-5: GATE, OFFICE and SAFETY (zone 'gate', local x -135..-10, z 85..155, plus the free gravel corner east of the main road). Local frame as in index.ts.
 *   gatehouse + boom barrier at the entrance, admin office (2 floors), central control room with antenna mast and dish, car park with bays and parked vehicles,
 *   fire water tank + fire pump house + a fire main with hydrants along the north side of the pad (z = 81.5), windsock, emergency assembly point, street lights.
 */
export const GATEHOUSE = { cx: -14, cz: 150, w: 4, d: 5, h: 3 };
export const ADMIN = { cx: -100, cz: 120, w: 30, d: 12, h: 7.5 };
export const CONTROL = { cx: -60, cz: 120, w: 18, d: 10, h: 4.5 };
export const FIRE_TANK = { cx: -125, cz: 96, r: 6, h: 8 };
export const PUMPHOUSE = { cx: -105, cz: 96, w: 8, d: 6, h: 3.5 };
/** Fire main: from the pump house north to z, then east along z. It is buried between x = buryFrom and buryTo (under the main road). */
export const FIRE_MAIN = { z: 81.5, x0: -98, x1: 140, buryFrom: -8, buryTo: 8 };
export const HYDRANTS: readonly number[] = [-80, -45, -12, 14, 45, 80, 110, 140];
export const HYDRANT_Z = 83.5;
export const PARKING = { x0: 14, x1: 80, z0: 92, z1: 150 };
export const WINDSOCK = { x: 12, z: 160, h: 9 };
export const ASSEMBLY = { x: -22, z: 160 };
/** Parked vehicles: [x, z, length along x, colour key]. */
export const CARS: readonly [number, number, number, 'white' | 'red' | 'motor' | 'yellow'][] = [
  [24, 100, 4.4, 'white'], [31, 100, 4.4, 'motor'], [38, 100, 4.4, 'red'], [52, 100, 5.2, 'yellow'], [24, 140, 4.4, 'white'], [45, 140, 4.4, 'motor'],
];
/** Street lights: [x, z, arm direction]. West side of the main road, plus a few inside the plant. */
export const LIGHTS: readonly [number, number, number][] = [
  [-7, 150, 1], [-7, 110, 1], [-7, 60, 1], [-7, 0, 1], [-7, -50, 1], [-7, -100, 1], [-7, -150, 1],
  [60, 62, 1], [110, 62, 1], [140, 10, -1], [30, -45, 1], [100, -50, 1], [80, -125, 1],
];

type Sol = (cx: number, cy: number, cz: number, hx: number, hy: number, hz: number) => void;

export function buildOffice(g: THREE.Object3D, m: Mats, anim: AnimSet, solids: SolidShape[]): void {
  const sol: Sol = (cx, cy, cz, hx, hy, hz) => { solids.push({ kind: 'box', c: [cx, cy, cz], q: [0, 0, 0, 1], h: [hx, hy, hz] }); };

  // ---- gatehouse and boom barrier (the arm is raised: the road is open, the guard checks every vehicle)
  const G = GATEHOUSE;
  building(g, m, { x: G.cx, z: G.cz, w: G.w, d: G.d, h: G.h, door: 'E' });
  sol(G.cx, G.h / 2, G.cz, G.w / 2, G.h / 2, G.d / 2);
  box(g, 0.4, 1.1, 0.4, m.steel, -6.2, 0, G.cz);
  const arm = new THREE.Group(); arm.position.set(-6.2, 1.0, G.cz); arm.rotation.z = Math.PI * 0.44; g.add(arm);
  box(arm, 5.2, 0.14, 0.14, m.red, 2.6, 0, 0);
  for (const x of [1, 2.2, 3.4, 4.6]) box(arm, 0.5, 0.15, 0.15, m.white, x, 0, 0);
  box(g, 0.4, 1.1, 0.4, m.steel, 6.2, 0, G.cz); // the post on the other side catches the lowered arm

  // ---- admin office (two floors) and central control room (low and strong, with an antenna mast and a satellite dish)
  const A = ADMIN;
  building(g, m, { x: A.cx, z: A.cz, w: A.w, d: A.d, h: A.h, floors: 2, door: 'E' });
  sol(A.cx, A.h / 2, A.cz, A.w / 2, A.h / 2, A.d / 2);
  const C = CONTROL;
  building(g, m, { x: C.cx, z: C.cz, w: C.w, d: C.d, h: C.h, door: 'E', wall: m.concrete });
  sol(C.cx, C.h / 2, C.cz, C.w / 2, C.h / 2, C.d / 2);
  for (const dx of [-4, 4]) box(g, 2, 0.9, 1.6, m.steel, C.cx + dx, C.h + 0.2, C.cz); // air conditioners on the roof
  cyl(g, 0.12, 14, m.steel, C.cx + 6, C.h + 0.2, C.cz - 3, 8); // antenna mast
  for (const y of [8, 11, 14]) box(g, 2.2 - (y - 8) * 0.15, 0.08, 0.08, m.steel, C.cx + 6, C.h + y - 4, C.cz - 3);
  const dish = cyl(g, 1.1, 0.15, m.white, C.cx - 6, C.h + 1.6, C.cz + 3, 20); dish.rotation.x = 0.8; // satellite dish
  cyl(g, 0.08, 1.4, m.steel, C.cx - 6, C.h + 0.2, C.cz + 3, 6);
  for (const [x, z] of [[A.cx, A.cz + A.d / 2 + 3], [C.cx, C.cz + C.d / 2 + 3]]) box(g, 4, 0.03, 3, m.concrete, x, 0, z); // paving at the doors (south side)

  // ---- fire water: tank, pump house, fire main with hydrants
  const T = FIRE_TANK;
  cyl(g, T.r, T.h, m.steel, T.cx, 0.1, T.cz, 28);
  cyl(g, T.r + 0.05, 0.6, m.red, T.cx, 3.5, T.cz, 28); // red band: fire water
  cyl(g, T.r + 0.1, 0.3, m.roof, T.cx, T.h + 0.1, T.cz, 28);
  box(g, 0.5, T.h, 0.9, m.yellow, T.cx + T.r + 0.2, 0.1, T.cz + 1.5); // ladder cage
  solids.push({ kind: 'cyl', c: [T.cx, (T.h + 0.4) / 2, T.cz], r: T.r + 0.1, hh: (T.h + 0.4) / 2 });
  const P = PUMPHOUSE;
  building(g, m, { x: P.cx, z: P.cz, w: P.w, d: P.d, h: P.h, door: 'N' });
  sol(P.cx, P.h / 2, P.cz, P.w / 2, P.h / 2, P.d / 2);
  cyl(g, 0.12, 2.5, m.steel, P.cx - 3, P.h + 0.2, P.cz - 2, 8); // diesel pump exhaust
  pipe(g, [V(T.cx + T.r, 1.4, T.cz), V(P.cx - P.w / 2 - 0.3, 1.4, T.cz)], 0.22, m.pipe.feedwater); // tank to pump suction
  const F = FIRE_MAIN;
  pipe(g, [V(P.cx + P.w / 2 + 0.3, 1.4, P.cz), V(F.x0, 1.4, P.cz), V(F.x0, 0.9, F.z), V(F.buryFrom, 0.9, F.z)], 0.2, m.pipe.feedwater, m.concreteDark);
  pipe(g, [V(F.buryTo, 0.9, F.z), V(F.x1, 0.9, F.z)], 0.2, m.pipe.feedwater, m.concreteDark);
  for (const x of [F.buryFrom, F.buryTo]) { box(g, 0.9, 0.4, 0.9, m.concreteDark, x, 0.9, F.z); } // the main goes under the road here
  for (const x of HYDRANTS) {
    pipe(g, [V(x, 0.9, F.z), V(x, 0.9, HYDRANT_Z)], 0.1, m.pipe.feedwater);
    cyl(g, 0.16, 1.0, m.red, x, 0, HYDRANT_Z, 10);
    cyl(g, 0.2, 0.15, m.red, x, 1.0, HYDRANT_Z, 10);
    for (const s of [-1, 1]) cyl(g, 0.09, 0.3, m.steel, x + s * 0.22, 0.6, HYDRANT_Z, 8).rotation.z = Math.PI / 2;
  }

  // ---- car park: asphalt, painted bays, parked vehicles
  const K = PARKING;
  box(g, K.x1 - K.x0, 0.05, K.z1 - K.z0, m.asphalt, (K.x0 + K.x1) / 2, 0, (K.z0 + K.z1) / 2);
  for (const z of [100, 140]) for (let x = K.x0 + 4; x <= K.x1 - 4; x += 2.8) box(g, 0.12, 0.02, 5, m.white, x - 1.4, 0.06, z);
  for (const [x, z, len, c] of CARS) {
    box(g, len, 0.9, 1.9, m[c], x, 0.25, z);
    box(g, len * 0.5, 0.75, 1.7, m.glass, x - len * 0.05, 1.15, z);
    sol(x, 0.9, z, len / 2, 0.9, 0.95);
  }

  // ---- windsock (shows the wind direction: important on a gas site) and the emergency assembly point (a sign where people gather)
  const W = WINDSOCK;
  cyl(g, 0.09, W.h, m.steel, W.x, 0, W.z, 8);
  const sockMat = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.8, side: THREE.DoubleSide });
  anim.disposables.push(sockMat);
  const swivel = new THREE.Group(); swivel.position.set(W.x, W.h, W.z); g.add(swivel);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3, 12, 1, true), sockMat);
  sock.rotation.z = -Math.PI / 2; sock.position.x = 1.6;
  swivel.add(sock);
  for (const x of [0.9, 2.1]) cyl(swivel, 0.56 - (x - 0.9) * 0.15, 0.25, m.white, x, -0.12, 0, 12).rotation.z = Math.PI / 2;
  every(anim, (t) => { swivel.rotation.y = 0.6 * Math.sin(t * 0.25) + 0.2 * Math.sin(t * 0.7); sock.rotation.z = -Math.PI / 2 + 0.28 + 0.14 * Math.sin(t * 2.1); });
  const S = ASSEMBLY;
  for (const dx of [-1.8, 1.8]) cyl(g, 0.08, 3, m.steel, S.x + dx, 0, S.z, 6);
  box(g, 4, 1.6, 0.1, m.foliage, S.x, 1.4, S.z); // green board
  box(g, 3.4, 0.9, 0.12, m.white, S.x, 1.75, S.z);

  // ---- street lights
  for (const [x, z, dir] of LIGHTS) lightPole(g, m, x, z, dir);
}
