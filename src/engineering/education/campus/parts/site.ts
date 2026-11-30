import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { box, building, cyl, lightPole, road, sphere } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L } from '../layout';

export function tree(g: THREE.Object3D, m: Mats, x: number, z: number, s = 1): void {
  cyl(g, 0.22 * s, 3.2 * s, m.trunk, x, 0, z, 6);
  sphere(g, 1.9 * s, m.foliage, x, 4.2 * s, z);
}

/** Gate, spine road, administration with car park, central quad, trees, street lights. */
export function buildSiteWorks(m: Mats): InfraPart {
  const g = new THREE.Group();
  g.name = 'gate';
  const G = L.gate;
  const rz = L.roadZ;

  // roads: spine road across the pad and the entrance drive from the gate
  road(g, m.asphalt, -136, rz, 136, rz, 10);
  road(g, m.asphalt, G.x, rz, G.x, G.z, 8);
  for (let x = -130; x < 136; x += 10) box(g, 4, 0.02, 0.2, m.white, x, 0.07, rz);
  for (let z = rz + 8; z < G.z - 4; z += 8) box(g, 0.2, 0.02, 3.5, m.white, G.x, 0.07, z);

  // gate house, barrier, gate sign on two posts
  building(g, m, { x: G.x + 8, z: G.z - 6, w: 6, d: 5, h: 3.2, door: 'W' });
  box(g, 0.4, 3.4, 0.4, m.steel, G.x + 4.4, 0, G.z - 2);
  box(g, 4.4, 0.2, 0.2, m.red, G.x + 2.2, 3.0, G.z - 2);
  const sign = makeSign('Engineering Institute', 16, 2.2);
  sign.position.set(G.x, 6.4, G.z + 3);
  g.add(sign);
  for (const dx of [-8.4, 8.4]) box(g, 0.5, 6.4, 0.5, m.steel, G.x + dx, 0, G.z + 3);

  // administration (2 floors) and car park between it and the spine road
  const A = L.admin;
  building(g, m, { x: A.x, z: A.z, w: A.w, d: A.d, h: A.h, floors: 2, door: 'N' });
  box(g, A.w + 6, 0.05, 8, m.asphalt, A.x, 0, A.z - A.d / 2 - 4.5);
  for (let i = 0; i < 8; i++) box(g, 0.12, 0.9, 1.6, m.steel, A.x - 11 + i * 3, 0, A.z - A.d / 2 - 3);

  // central quad: lawn, two crossing paths, flag pole, monument (a stone block with a bronze-coloured sphere)
  const Q = L.quad;
  const qx = (Q.x0 + Q.x1) / 2, qz = (Q.z0 + Q.z1) / 2;
  box(g, Q.x1 - Q.x0, 0.05, Q.z1 - Q.z0, m.lawn, qx, 0, qz);
  box(g, Q.x1 - Q.x0, 0.07, 3, m.concrete, qx, 0, qz);
  box(g, 3, 0.07, Q.z1 - Q.z0, m.concrete, qx, 0, qz);
  cyl(g, 7, 0.25, m.concrete, qx, 0, qz, 24);
  box(g, 2.2, 1.6, 2.2, m.concreteDark, qx, 0.25, qz);
  sphere(g, 1.2, m.yellow, qx, 2.9, qz);
  cyl(g, 0.12, 11, m.steel, qx + 18, 0, qz + 12, 8);
  box(g, 2.4, 1.4, 0.05, m.red, qx + 19.3, 9.4, qz + 12);

  // trees along both sides of the spine road and the quad
  for (let x = -126; x <= 126; x += 18) {
    tree(g, m, x, rz - 8);
    if (x < G.x - 6 || x > G.x + 6) tree(g, m, x, rz + 8);
  }
  for (const z of [-18, 0, 18, 40]) { tree(g, m, Q.x0 - 5, z, 0.9); tree(g, m, Q.x1 + 5, z, 0.9); }

  // street lights
  for (let x = -126; x <= 126; x += 36) lightPole(g, m, x, rz - 6, 1);
  for (let z = rz + 14; z < G.z - 6; z += 18) lightPole(g, m, G.x + 5, z, 1);
  return { id: 'gate', nameBn: 'Main Gate, Administration & Quad', group: g };
}
