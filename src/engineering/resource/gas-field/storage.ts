import * as THREE from 'three';
import type { Mats } from '../../core/materials';
import type { SolidShape } from '../../core/solids';
import { AnimSet, flow, every } from '../../core/anim';
import { box, cyl, cylH, pipe, valve, V } from '../../core/prims';
import { CONDENSATE_END, SALES_END } from './processing';

/**
 * GAS-4: STORAGE, METERING, EXPORT and FLARE (zone 'storage', local x 25..145, z -145..-55). Local frame as in index.ts (x east, z south, floor 0).
 *   condensate  : line from the separator (CONDENSATE_END) -> two tanks inside a concrete dike
 *   sales gas   : line from the air cooler (SALES_END) -> metering station (two meter runs under a roof) -> pig launcher -> BURIED export pipeline east, out of the pad
 *   flare       : relief branch of the sales gas line -> knock-out drum -> flare stack (tall, with a flickering flame), far from the tanks and the people
 */
export const DIKE = { x0: 30, x1: 70, z0: -135, z1: -80, h: 1.2, t: 0.4 };
export const TANKS: readonly { id: string; cx: number; cz: number; r: number; h: number }[] = [
  { id: 'T-201', cx: 55, cz: -120, r: 7, h: 9 },
  { id: 'T-202', cx: 55, cz: -98, r: 7, h: 9 },
];
export const METER = { cx: 126, cz: -68, w: 14, d: 16, roofY: 4.2 };
export const PIG = { cx: 131, cz: -118, len: 6, r: 0.5 };
export const FLARE = { x: 140, z: -141, h: 35 };
export const KO_DRUM = { x: 140, z: -129, len: 7, r: 1.2 };
/** The buried export pipeline: from the pad edge east along z = EXPORT.z to x = EXPORT.xEnd (the area fence is further east). */
export const EXPORT = { z: PIG.cz, xStart: 160, xEnd: 300, every: 28 };

type Sol = (cx: number, cy: number, cz: number, hx: number, hy: number, hz: number) => void;

export function buildStorage(g: THREE.Object3D, m: Mats, anim: AnimSet, solids: SolidShape[], groundY: (lx: number, lz: number) => number): void {
  const sol: Sol = (cx, cy, cz, hx, hy, hz) => { solids.push({ kind: 'box', c: [cx, cy, cz], q: [0, 0, 0, 1], h: [hx, hy, hz] }); };
  const line = (pts: THREE.Vector3[], r: number, mat: THREE.Material, dots = 0xffe9a0, support = true): void => {
    pipe(g, pts, r, mat, support ? m.concreteDark : undefined);
    flow(anim, g, pts, { color: dots, speed: 3, spacing: 4, size: Math.max(0.12, r * 0.7) });
  };

  // ---- condensate tanks inside a dike (a wall that would hold all the liquid if a tank leaked)
  const D = DIKE, dw = D.x1 - D.x0, dd = D.z1 - D.z0, dcx = (D.x0 + D.x1) / 2, dcz = (D.z0 + D.z1) / 2;
  box(g, dw, 0.1, dd, m.gravel, dcx, 0, dcz); // gravel floor
  for (const z of [D.z0, D.z1]) { box(g, dw, D.h, D.t, m.concrete, dcx, 0, z); sol(dcx, D.h / 2, z, dw / 2, D.h / 2, D.t / 2); }
  for (const x of [D.x0, D.x1]) { box(g, D.t, D.h, dd, m.concrete, x, 0, dcz); sol(x, D.h / 2, dcz, D.t / 2, D.h / 2, dd / 2); }
  for (const t of TANKS) {
    cyl(g, t.r + 0.6, 0.3, m.concreteDark, t.cx, 0.1, t.cz, 28); // ring foundation
    cyl(g, t.r, t.h, m.wall, t.cx, 0.4, t.cz, 28); // shell
    const roof = new THREE.Mesh(new THREE.ConeGeometry(t.r + 0.1, 1.6, 28), m.roof); // low cone roof
    roof.position.set(t.cx, 0.4 + t.h + 0.8, t.cz);
    g.add(roof);
    cyl(g, 0.25, 1.4, m.steel, t.cx + 2.5, 0.4 + t.h + 1.2, t.cz, 8); // vent
    box(g, 0.5, t.h, 0.9, m.yellow, t.cx - t.r - 0.2, 0.4, t.cz + 1.5); // ladder cage up the side
    solids.push({ kind: 'cyl', c: [t.cx, (t.h + 0.7) / 2, t.cz], r: t.r + 0.1, hh: (t.h + 0.7) / 2 });
  }
  const feed = [V(CONDENSATE_END.x, 0.9, CONDENSATE_END.z), V(CONDENSATE_END.x, 0.9, D.z1 + 4), V(CONDENSATE_END.x, 2.4, D.z1 + 4), V(CONDENSATE_END.x, 2.4, TANKS[0].cz), V(TANKS[0].cx - TANKS[0].r, 2.4, TANKS[0].cz)];
  line(feed, 0.14, m.pipe.sludge, 0xb98a4a);
  line([V(CONDENSATE_END.x, 2.4, TANKS[1].cz), V(TANKS[1].cx - TANKS[1].r, 2.4, TANKS[1].cz)], 0.14, m.pipe.sludge, 0xb98a4a);
  valve(g, m, CONDENSATE_END.x, 2.4, TANKS[1].cz + 8, 0.3, 'z'); // tank selector valve

  // ---- metering station: the sales gas is measured here before it leaves (two meter runs, so one can be serviced while the other works)
  const M = METER;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { box(g, 0.5, M.roofY, 0.5, m.steel, M.cx + sx * (M.w / 2 - 0.3), 0, M.cz + sz * (M.d / 2 - 0.3)); sol(M.cx + sx * (M.w / 2 - 0.3), M.roofY / 2, M.cz + sz * (M.d / 2 - 0.3), 0.25, M.roofY / 2, 0.25); }
  box(g, M.w, 0.25, M.d, m.roof, M.cx, M.roofY, M.cz);
  box(g, M.w - 1, 0.12, M.d - 1, m.concrete, M.cx, 0, M.cz);
  const zN = M.cz - M.d / 2 + 1, zS = M.cz + M.d / 2 - 1; // north (-z) and south (+z) header
  line([V(SALES_END.x, 0.9, SALES_END.z), V(SALES_END.x, 0.9, zS)], 0.3, m.pipe.gas, 0xfff5cc);
  line([V(M.cx - 4, 0.9, zS), V(M.cx + 4, 0.9, zS)], 0.26, m.pipe.gas, 0xfff5cc, false); // inlet header
  line([V(M.cx - 4, 0.9, zN), V(M.cx + 4, 0.9, zN)], 0.26, m.pipe.gas, 0xfff5cc, false); // outlet header
  for (const dx of [-4, 4]) {
    line([V(M.cx + dx, 0.9, zS), V(M.cx + dx, 0.9, zN)], 0.2, m.pipe.gas, 0xfff5cc, false); // meter run
    cylH(g, 0.45, 2.0, m.motor, M.cx + dx, 1.0, M.cz, 'z', 14); // ultrasonic flow meter body
    box(g, 0.5, 0.8, 0.5, m.white, M.cx + dx, 1.5, M.cz); // transmitter on top
    valve(g, m, M.cx + dx, 0.9, M.cz + 4, 0.3, 'z'); valve(g, m, M.cx + dx, 0.9, M.cz - 4, 0.3, 'z'); // block valves on both sides of the meter
  }
  box(g, 1.2, 2.2, 0.9, m.door, M.cx - M.w / 2 + 1.2, 0.12, M.cz - 3); // flow computer cabinet
  line([V(SALES_END.x, 0.9, zN), V(SALES_END.x, 0.9, PIG.cz + 4)], 0.3, m.pipe.gas, 0xfff5cc);
  sol(M.cx - M.w / 2 + 1.2, 1.2, M.cz - 3, 0.6, 1.1, 0.45);

  // ---- pig launcher: a short barrel with a quick-opening door. A "pig" (a plug that scrapes the pipe clean and is pushed by the gas) is loaded here
  const P = PIG;
  line([V(SALES_END.x, 0.9, PIG.cz + 4), V(SALES_END.x, 0.9, PIG.cz), V(P.cx - P.len / 2, 0.9, PIG.cz)], 0.3, m.pipe.gas, 0xfff5cc);
  cylH(g, P.r + 0.15, P.len, m.steel, P.cx, 1.0, P.cz, 'x', 16);
  cyl(g, P.r + 0.3, 0.3, m.red, P.cx - P.len / 2 - 0.1, 0.75, P.cz, 14).rotation.z = Math.PI / 2; // door
  cylH(g, 0.28, 2.4, m.steel, P.cx + P.len / 2 + 1.2, 0.9, P.cz, 'x', 10); // outgoing neck
  pipe(g, [V(P.cx + P.len / 2 + 2.4, 0.9, P.cz), V(P.cx + P.len / 2 + 5, -0.5, P.cz)], 0.3, m.pipe.gas); // goes underground
  for (const dx of [-2, 2]) box(g, 0.8, 0.8, 1.6, m.concreteDark, P.cx + dx, 0, P.cz);
  valve(g, m, P.cx + P.len / 2 + 0.4, 1.0, P.cz, 0.3, 'x');
  sol(P.cx, 0.9, P.cz, P.len / 2 + 2.5, 0.9, 0.8);
  // the export pipeline itself is buried: yellow marker posts follow the ground over the hill, east to the area fence
  for (let x = EXPORT.xStart; x <= EXPORT.xEnd; x += EXPORT.every) {
    const gy = groundY(x, EXPORT.z);
    cyl(g, 0.14, 1.4, m.yellow, x, gy, EXPORT.z, 8);
    box(g, 0.5, 0.35, 0.12, m.red, x, gy + 1.4, EXPORT.z);
  }

  // ---- flare: relief branch of the sales gas line -> knock-out drum (catches liquid drops) -> stack. If the pressure gets too high, the gas is burned safely here.
  const K = KO_DRUM, F = FLARE;
  line([V(SALES_END.x, 0.9, -50), V(F.x, 0.9, -50), V(F.x, 0.9, K.z + K.len / 2 + 2), V(F.x, 2.3, K.z + K.len / 2 + 2), V(F.x, 2.3, K.z + K.len / 2)], 0.2, m.pipe.gas, 0xffe9a0);
  valve(g, m, F.x, 0.9, -60, 0.4, 'z'); // relief valve (normally closed)
  cylH(g, K.r, K.len, m.steel, K.x, 2.3, K.z, 'z', 18);
  for (const dz of [-2.4, 2.4]) box(g, 2.4, 1.2, 0.9, m.concreteDark, K.x, 0, K.z + dz);
  sol(K.x, 2.3, K.z, K.r, K.r, K.len / 2);
  line([V(K.x, 2.3, K.z - K.len / 2), V(K.x, 2.3, F.z + 0.5)], 0.2, m.pipe.gas, 0xffe9a0, false);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.65, F.h, 12), m.steel);
  stack.position.set(F.x, F.h / 2, F.z);
  g.add(stack);
  sol(F.x, F.h / 2, F.z, 0.5, F.h / 2, 0.5);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8a1f, transparent: true, opacity: 0.85 });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.9 });
  anim.disposables.push(flameMat, coreMat);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(1.0, 5, 10), flameMat); flame.name = 'fx';
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3, 10), coreMat); core.name = 'fx';
  flame.position.set(F.x, F.h + 2.5, F.z); core.position.set(F.x, F.h + 1.5, F.z);
  g.add(flame, core);
  every(anim, (t) => { // the flame leans and flickers
    const f = 1 + 0.18 * Math.sin(t * 9) + 0.1 * Math.sin(t * 23 + 1);
    flame.scale.set(1 + 0.12 * Math.sin(t * 14), f, 1 + 0.12 * Math.cos(t * 11));
    core.scale.set(1, 0.9 + 0.8 * (f - 1) + 0.1, 1);
    flame.position.y = F.h + 2.5 * f; core.position.y = F.h + 1.5 * (0.9 + 0.8 * (f - 1) + 0.1);
  });
}
