import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { AnimSet, every } from '../../../core/anim';
import { box, building, cyl, sphere } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L, SITE } from '../layout';
import { tree } from './site';

/** The campus shuttle bus: white body, green stripe, window band, 6 wheels. Faces +z. */
function bus(m: Mats): THREE.Group {
  const b = new THREE.Group();
  box(b, 2.6, 2.6, 10, m.white, 0, 0.6, 0);
  box(b, 2.62, 0.5, 10.02, m.foliage, 0, 1.0, 0);
  box(b, 2.64, 0.9, 8.6, m.glass, 0, 1.9, -0.2);
  box(b, 2.5, 1.0, 0.1, m.glass, 0, 1.6, 5.02);
  for (const z of [3.2, -3.2, -4.4]) for (const x of [-1.3, 1.3]) cyl(b, 0.55, 0.4, m.concreteDark, x, 0.55, z, 12).rotation.z = Math.PI / 2;
  b.clear(); // no decorative vehicles (user)
  return b;
}

/**
 * Community life of a real campus: central mosque (dome, 4 small domes, minaret), medical centre with an ambulance, student centre (2 floors, outdoor
 * tables), bank with an ATM booth, Shaheed Minar with a lawn, a pond with a stone rim, a bus stop and a shuttle bus that runs along the spine road
 * (left-hand traffic: east-bound on the north lane z 53, west-bound on z 57) and waits 4 s at the bus stop.
 */
export function buildCommunity(m: Mats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'community';

  // --- mosque
  const M = L.mosque;
  building(g, m, { x: M.x, z: M.z, w: M.w, d: M.d, h: M.h, door: 'S' });
  sphere(g, 5.4, m.white, M.x, M.h + 0.6, M.z).scale.y = 0.78;
  for (const [dx, dz] of [[-8.2, -8.2], [8.2, -8.2], [-8.2, 8.2], [8.2, 8.2]] as const) sphere(g, 1.6, m.white, M.x + dx, M.h + 0.3, M.z + dz).scale.y = 0.8;
  const mnx = M.x + 12, mnz = M.z + 10; // minaret at the south-east corner, clear of the quad trees
  cyl(g, 0.9, 16, m.wall, mnx, 0, mnz, 12);
  cyl(g, 1.3, 0.5, m.concreteDark, mnx, 12, mnz, 12);
  sphere(g, 1.1, m.white, mnx, 16.6, mnz);
  cyl(g, 0.06, 2.2, m.yellow, mnx, 17.6, mnz, 6);
  const ms = makeSign('Central Mosque', 10, 1.3);
  ms.position.set(M.x, M.h - 1.2, M.z + M.d / 2 + 0.15);
  g.add(ms);
  box(g, 10, 0.05, 6, m.concrete, M.x, 0, M.z + M.d / 2 + 3.5); // courtyard slab before the entrance

  // --- medical centre: red cross on the wall, an ambulance (white van, red stripe, blue light) at the door
  const D = L.medical;
  building(g, m, { x: D.x, z: D.z, w: D.w, d: D.d, h: D.h, door: 'S' });
  box(g, 2.4, 0.5, 0.1, m.red, D.x + 3.5, D.h - 1.4, D.z + D.d / 2 + 0.12);
  box(g, 0.5, 2.4, 0.1, m.red, D.x + 3.5, D.h - 2.35, D.z + D.d / 2 + 0.12);
  const amb = new THREE.Group();
  box(amb, 2.2, 2.0, 5.2, m.white, 0, 0.5, 0);
  box(amb, 2.22, 0.3, 5.22, m.red, 0, 1.2, 0);
  box(amb, 1.0, 0.25, 0.4, m.motor, 0, 2.5, 0.8);
  for (const z of [1.6, -1.6]) for (const x of [-1.1, 1.1]) cyl(amb, 0.4, 0.3, m.concreteDark, x, 0.4, z, 10).rotation.z = Math.PI / 2;
  amb.position.set(D.x, 0.05, D.z + D.d / 2 + 3.6);
  amb.rotation.y = Math.PI / 2;
  g.add(amb);
  const ds = makeSign('Medical Centre', 9, 1.2);
  ds.position.set(D.x - 3, D.h - 0.7, D.z + D.d / 2 + 0.15);
  g.add(ds);

  // --- student centre (cafeteria, club rooms) with outdoor tables, and the bank with an ATM booth
  const S = L.student;
  building(g, m, { x: S.x, z: S.z, w: S.w, d: S.d, h: S.h, floors: 2, door: 'N' });
  for (let i = 0; i < 4; i++) {
    const tx = S.x - 10 + i * 6.6;
    cyl(g, 0.8, 0.08, m.white, tx, 0.75, S.z + S.d / 2 + 3.5, 12);
    cyl(g, 0.08, 0.75, m.steel, tx, 0, S.z + S.d / 2 + 3.5, 6);
  }
  const ss = makeSign('Student Centre', 12, 1.3);
  ss.position.set(S.x, S.h - 0.9, S.z - S.d / 2 - 0.1);
  ss.rotation.y = Math.PI;
  g.add(ss);
  const K = L.bank;
  building(g, m, { x: K.x, z: K.z, w: K.w, d: K.d, h: K.h, door: 'N' });
  box(g, 2, 2.4, 1.6, m.motor, K.x + K.w / 2 + 2, 0, K.z - K.d / 2 + 1.2); // ATM booth
  box(g, 1.2, 0.8, 0.1, m.glass, K.x + K.w / 2 + 2, 1.2, K.z - K.d / 2 + 0.38);
  const bs = makeSign('Bank & ATM', 8, 1.1);
  bs.position.set(K.x, K.h - 0.8, K.z - K.d / 2 - 0.1);
  bs.rotation.y = Math.PI;
  g.add(bs);

  // --- Shaheed Minar: a stepped platform, five slender columns (tall one in the middle), a red disc behind them; lawn around it
  const N = L.minar;
  box(g, 44, 0.05, 22, m.lawn, N.x, 0, N.z);
  for (let s = 0; s < 3; s++) box(g, 16 - s * 2, 0.25, 8 - s * 1.2, m.concrete, N.x, s * 0.25, N.z);
  const hs = [5.5, 7.2, 9.5, 7.2, 5.5];
  hs.forEach((h, i) => {
    const x = N.x - 4 + i * 2;
    box(g, 0.9, h, 0.7, m.white, x, 0.75, N.z - 0.8).rotation.z = (i - 2) * 0.05;
  });
  cyl(g, 3.2, 0.2, m.red, N.x, 5.5, N.z - 1.6, 20).rotation.x = Math.PI / 2;
  const nsg = makeSign('Shaheed Minar', 8, 1.0);
  nsg.position.set(N.x, 0.6, N.z + 4.6);
  nsg.rotation.x = -0.5;
  g.add(nsg);
  for (const [dx, dz] of [[-18, -7], [-18, 7], [18, -7], [18, 7], [0, 10]] as const) tree(g, m, N.x + dx, N.z + dz, 0.9);

  // --- pond with a stone rim, two benches
  const P = L.pond;
  cyl(g, P.r + 0.9, 0.22, m.concreteDark, P.x, 0, P.z, 28);
  cyl(g, P.r, 0.26, m.waterClear, P.x, 0, P.z, 28);
  for (const a of [0.8, 3.9]) box(g, 2, 0.5, 0.6, m.concreteDark, P.x + Math.cos(a) * (P.r + 3), 0, P.z + Math.sin(a) * (P.r + 3));
  tree(g, m, P.x + 12, P.z - 4, 1.1);
  tree(g, m, P.x - 11, P.z + 6, 1);

  // --- bus stop on the north side of the spine road, and the shuttle bus
  const B = L.busStop;
  box(g, 6, 0.2, 2.4, m.steel, B.x, 3.0, B.z);
  for (const dx of [-2.8, 2.8]) box(g, 0.15, 3.0, 0.15, m.steel, B.x + dx, 0, B.z - 0.9);
  box(g, 5.6, 1.8, 0.08, m.glass, B.x, 0.5, B.z - 1.0);
  box(g, 4, 0.12, 0.7, m.concreteDark, B.x, 0.5, B.z - 0.3);
  const bsg = makeSign('Campus Bus', 6, 0.9);
  bsg.position.set(B.x, 3.7, B.z + 1.25);
  g.add(bsg);
  const shuttle = bus(m);
  g.add(shuttle);
  const zE = 53, zW = 57, xa = SITE.minX + 9, xb = SITE.maxX - 9, R = (zW - zE) / 2, v = 5, dwell = 4;
  const run = xb - xa, arc = Math.PI * R, per = 2 * run + 2 * arc, stopS = B.x - xa;
  const cycle = per / v + dwell;
  every(anim, (t) => {
    const tc = t % cycle;
    const dw = stopS / v;
    const s = tc < dw ? v * tc : tc < dw + dwell ? stopS : stopS + v * (tc - dw - dwell);
    let x: number, z: number, yaw: number;
    if (s < run) { x = xa + s; z = zE; yaw = Math.PI / 2; }
    else if (s < run + arc) { const a = (s - run) / R; x = xb + Math.sin(a) * R; z = zE + (1 - Math.cos(a)) * R; yaw = Math.PI / 2 - a; }
    else if (s < 2 * run + arc) { x = xb - (s - run - arc); z = zW; yaw = -Math.PI / 2; }
    else { const a = (s - 2 * run - arc) / R; x = xa - Math.sin(a) * R; z = zW - (1 - Math.cos(a)) * R; yaw = -Math.PI / 2 - a; }
    shuttle.position.set(x, 0.06, z);
    shuttle.rotation.y = yaw;
  });
  return { id: 'community', nameBn: 'Mosque, Medical, Student Centre, Minar & Bus', group: g };
}
