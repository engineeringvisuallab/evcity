import { NO_FAKE_VEHICLES } from '../../core/noFake';
import * as THREE from 'three';
import type { InfraPart } from '../core/types';
import type { Mats } from '../core/materials';
import { box, building, lightPole, road } from '../core/prims';
import { makeSign } from '../core/Labels';
import { L } from './layout';

/** N-1: main gate house, barrier, sign and the first stretch of access road. */
export function buildNuclearGate(m: Mats): InfraPart {
  const g = new THREE.Group();
  g.name = 'gate';
  const G = L.gate;
  road(g, m.asphalt, 0, G.z + 4, 0, 62, L.spine.w);
  for (let z = G.z; z > 64; z -= 8) box(g, 0.2, 0.02, 3.5, m.white, 0, 0.07, z);
  building(g, m, { x: 9, z: G.z - 2, w: 6, d: 5, h: 3.2 });
  box(g, 0.4, 3.4, 0.4, m.steel, -3.4, 0, G.z);
  box(g, 4.4, 0.2, 0.2, m.red, -1.2, 3.0, G.z);
  const sign = makeSign('Nuclear Power Plant', 12, 2.2);
  sign.position.set(0, 6.4, G.z + 3.5);
  g.add(sign);
  for (const x of [-6.4, 6.4]) box(g, 0.5, 6.4, 0.5, m.steel, x, 0, G.z + 3.5);
  for (let z = G.z - 6; z > 66; z -= 18) {
    lightPole(g, m, 5.5, z, 1);
    lightPole(g, m, -5.5, z, -1);
  }
  return { id: 'gate', nameBn: 'Main Gate & Security', group: g };
}

/** N-2: access roads, administration building, car park with parked cars, street lights. */
export function buildNuclearSite(m: Mats): InfraPart {
  const g = new THREE.Group();
  g.name = 'siteworks';
  const S = L.spine, C = L.cross, B = L.back;
  // roads: spine from the checkpoint to the back road, cross road, back road, branch to the admin building and the car park
  road(g, m.asphalt, 0, 62, 0, B.z, S.w);
  road(g, m.asphalt, C.x0, C.z, C.x1, C.z, C.w);
  road(g, m.asphalt, B.x0, B.z, B.x1, B.z, B.w);
  for (let z = 58; z > B.z + 4; z -= 8) box(g, 0.2, 0.02, 3.5, m.white, 0, 0.07, z);
  for (let x = C.x0 + 6; x < C.x1; x += 8) if (Math.abs(x) > 6) box(g, 3.5, 0.02, 0.2, m.white, x, 0.07, C.z);
  // administration building (2 floors), entrance towards the cross road
  const A = L.admin;
  building(g, m, { x: A.x, z: A.z, w: A.w, d: A.d, h: A.h, floors: 2, door: 'N' });
  box(g, A.w + 4, 0.05, 8, m.asphalt, A.x, 0, A.z - A.d / 2 - 4.5);
  const sign = makeSign('Administration', 9, 1.6);
  sign.position.set(A.x, 9.4, A.z - A.d / 2 - 0.3);
  g.add(sign);
  // car park: asphalt, bay lines, parked cars
  const P = L.carPark;
  box(g, P.w, 0.05, P.d, m.asphalt, P.x, 0, P.z);
  road(g, m.asphalt, 4, P.z, P.x - P.w / 2, P.z, 6);
  for (let i = -5; i <= 5; i++) {
    box(g, 0.15, 0.02, 5.5, m.white, P.x + i * 4, 0.07, P.z - 5.5);
    box(g, 0.15, 0.02, 5.5, m.white, P.x + i * 4, 0.07, P.z + 5.5);
  }
  const carCols = [m.red, m.steel, m.white, m.door, m.yellow];
  for (let i = -5; i < 5; i++) {
    if (NO_FAKE_VEHICLES || (i * 7 + 3) % 3 === 0) continue;
    const mat = carCols[(i + 5) % carCols.length];
    const z = i % 2 ? P.z - 5.5 : P.z + 5.5;
    box(g, 1.8, 0.9, 4.2, mat, P.x + i * 4 + 2, 0.25, z);
    box(g, 1.6, 0.6, 2.2, m.glass, P.x + i * 4 + 2, 1.1, z);
  }
  // street lights: cross road and car park
  for (let x = -110; x <= 110; x += 28) if (Math.abs(x) > 8) lightPole(g, m, x, C.z - 5, 1);
  for (let x = P.x - 20; x <= P.x + 20; x += 20) lightPole(g, m, x, P.z + 11, -1);
  for (let z = 20; z > B.z + 10; z -= 24) {
    lightPole(g, m, 6, z, 1);
    lightPole(g, m, -6, z, -1);
  }
  return { id: 'siteworks', nameBn: 'Roads, Administration & Car Park', group: g };
}

/** N-2: protected area. Inner security fence with a gap at the checkpoint, guard booth, boom barrier, radiation sign, fence corner lights. */
export function buildNuclearSecurity(m: Mats): InfraPart {
  const g = new THREE.Group();
  g.name = 'security';
  const F = L.fence;
  const panel = (x1: number, z1: number, x2: number, z2: number): void => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const a = Math.atan2(z2 - z1, x2 - x1);
    const mesh = box(g, len, 3.2, 0.2, m.steel, (x1 + x2) / 2, 0, (z1 + z2) / 2);
    mesh.rotation.y = -a;
    const n = Math.max(1, Math.round(len / 5));
    for (let i = 0; i <= n; i++) box(g, 0.3, 3.8, 0.3, m.concreteDark, x1 + ((x2 - x1) * i) / n, 0, z1 + ((z2 - z1) * i) / n);
    // barbed top (a thin yellow strip) so the fence reads from far away
    const top = box(g, len, 0.12, 0.5, m.yellow, (x1 + x2) / 2, 3.8, (z1 + z2) / 2);
    top.rotation.y = -a;
  };
  const h = F.gap / 2;
  panel(F.x0, F.z0, F.x1, F.z0);            // north (back)
  panel(F.x0, F.z0, F.x0, F.z1);            // west
  panel(F.x1, F.z0, F.x1, F.z1);            // east
  panel(F.x0, F.z1, -h, F.z1);              // south, west of the gap
  panel(h, F.z1, F.x1, F.z1);               // south, east of the gap
  // checkpoint: two guard booths, a raised boom barrier, a gate arch with the radiation sign
  const K = L.checkpoint;
  for (const s of [-1, 1]) {
    box(g, 3.2, 3.0, 3.2, m.wall, s * 7.6, 0, K.z);
    box(g, 3.6, 0.3, 3.6, m.roof, s * 7.6, 3.0, K.z);
    box(g, 0.1, 1.2, 1.6, m.glass, s * 7.6 - s * 1.62, 1.1, K.z);
  }
  box(g, 0.4, 3.4, 0.4, m.steel, -5.2, 0, K.z + 3);
  const boom = box(g, 5, 0.2, 0.2, m.red, -2.9, 3.0, K.z + 3);
  boom.rotation.z = 0.75; // raised: the road is open
  boom.position.y = 4.1;
  box(g, 0.5, 6.6, 0.5, m.steel, -h - 1, 0, K.z - 3);
  box(g, 0.5, 6.6, 0.5, m.steel, h + 1, 0, K.z - 3);
  box(g, F.gap + 3, 0.6, 0.5, m.steel, 0, 6.6, K.z - 3);
  const sign = makeSign('Protected Area - Authorised Only', 11, 1.8);
  sign.position.set(0, 8.2, K.z - 3);
  g.add(sign);
  // radiation trefoil: yellow disc on a post beside each booth
  for (const s of [-1, 1]) {
    box(g, 0.2, 2.6, 0.2, m.steel, s * 11, 0, K.z + 2);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.1, 24), m.yellow);
    d.rotation.x = Math.PI / 2;
    d.position.set(s * 11, 3.2, K.z + 2);
    g.add(d);
  }
  // fence corner lights
  for (const [x, z] of [[F.x0, F.z0], [F.x1, F.z0], [F.x0, F.z1], [F.x1, F.z1]] as const) lightPole(g, m, x, z, x < 0 ? 1 : -1);
  return { id: 'security', nameBn: 'Protected Area Fence & Security Checkpoint', group: g };
}
