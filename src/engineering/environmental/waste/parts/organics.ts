import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { AnimSet, every, flow, spin } from '../../../core/anim';
import { box, building, cyl, cylH, lightPole, sphere } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L } from '../layout';
import { belt } from './helpers';
import { tree } from './admin';

/**
 * Organic waste: the compost yard (5 windrows, a windrow turner that drives along one row with a spinning drum, a bagging shed with pallets, a screen) and
 * the biogas plant (reception pit with a feed belt, 2 digesters, one with a green membrane roof and one with a white gas holder, a gas engine container, a
 * flare whose flame flickers), joined by the north-south road x 100 that links the east branch road to the cross road.
 */
export function buildOrganics(m: Mats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'organics';
  const C = L.compost;

  // road x 100 (z 14 .. 70) with lamps
  box(g, 6, 0.06, 56, m.asphalt, L.roadX, 0, 42);
  for (const z of [30, 55]) lightPole(g, m, L.roadX + 4, z, -1);

  // compost yard: slab, 5 windrows (half-buried cylinders), turner
  box(g, 58, 0.08, 30, m.concreteDark, 59, 0, 37);
  const zs = [26, 31, 36, 41, 46];
  for (const z of zs) cylH(g, 1.7, 46, m.trunk, 53, 0, z, 'x', 12);
  const turner = new THREE.Group();
  for (const dz of [-2.6, 2.6]) box(turner, 0.6, 2.6, 0.6, m.yellow, 0, 0, dz);
  box(turner, 0.8, 0.7, 6.4, m.yellow, 0, 2.6, 0);
  box(turner, 1.6, 1.4, 1.8, m.motor, 0, 3.3, 1.8);
  const drum = cylH(turner, 0.55, 4.4, m.steel, 0, 1.0, 0, 'z', 12);
  spin(anim, drum, 'z', 6);
  g.add(turner);
  every(anim, (t) => {
    const x0 = 33, x1 = 73, span = x1 - x0, p = (t * 1.4) % (2 * span);
    turner.position.set(p < span ? x0 + p : x1 - (p - span), 0.05, 36);
  });
  // bagging shed (open to the windrows) with pallets of bagged compost, outside stacks and a rotating screen with a short belt
  building(g, m, { x: 84, z: 30, w: 14, d: 16, h: 6, open: 'W', door: 'E' });
  for (let i = 0; i < 6; i++) box(g, 1.2, 1.1, 1.2, m.white, 80 + (i % 3) * 2.6, 0, 26 + Math.floor(i / 3) * 2.6);
  for (let i = 0; i < 4; i++) box(g, 1.2, 1.1, 1.2, m.white, 80 + i * 1.6, 1.12, 26);
  box(g, 3.5, 2.2, 2, m.motor, 84, 0, 35);
  const sc = cylH(g, 1.1, 6, m.steel, 84, 1.8, 46, 'x', 14);
  spin(anim, sc, 'x', 1.4);
  for (const dz of [-1.4, 1.4]) box(g, 0.3, 1.6, 0.3, m.casing, 81.5, 0, 46 + dz);
  for (const dz of [-1.4, 1.4]) box(g, 0.3, 1.6, 0.3, m.casing, 86.5, 0, 46 + dz);
  const cs = makeSign('Compost Yard', 9, 1.2);
  cs.position.set(60, 3.4, C.z1 + 0.3);
  g.add(cs);
  for (const x of [56, 64]) box(g, 0.25, 3.4, 0.25, m.steel, x - 4.6 + (x > 60 ? 9.2 : 0), 0, C.z1 + 0.3);

  // biogas: reception pit + feed belt, two digesters, pipes, gas engine container with an exhaust, flare
  const D1 = L.dig1, D2 = L.dig2;
  box(g, 8, 1.2, 6, m.concrete, 118, 0, 26);
  box(g, 7, 0.1, 5, m.trunk, 118, 1.1, 26);
  const feed = [new THREE.Vector3(121, 1.6, 26), new THREE.Vector3(D1.x + 2, D1.h + 2.8, D1.z - 6)];
  belt(g, m, feed[0], feed[1], 1.0);
  flow(anim, g, feed, { color: 0x7a5c2e, speed: 1.1, spacing: 1.6, size: 0.22 });
  for (const [D, mat, k] of [[D1, m.foliage, 0.5], [D2, m.white, 0.95]] as const) {
    cyl(g, D.r, D.h, m.concrete, D.x, 0, D.z, 28);
    cyl(g, D.r + 0.15, 0.4, m.concreteDark, D.x, D.h - 0.2, D.z, 28);
    sphere(g, D.r - 0.3, mat, D.x, D.h, D.z).scale.y = k;
    box(g, 2, 1.2, 2, m.motor, D.x, D.h + D.r * k - 0.4, D.z);
    for (let i = 0; i < 8; i++) cyl(g, 0.12, D.h, m.steel, D.x + Math.cos((i / 8) * Math.PI * 2) * (D.r + 0.1), 0, D.z + Math.sin((i / 8) * Math.PI * 2) * (D.r + 0.1), 6);
  }
  cylH(g, 0.3, D2.x - D1.x - 2 * D1.r, m.steel, (D1.x + D2.x) / 2, 3.2, D1.z, 'x', 8);
  cylH(g, 0.3, D1.z - 26 + 3, m.steel, D1.x - 4, 3.6, (D1.z + 26 - 3) / 2, 'z', 8);
  box(g, 9, 3, 3.2, m.white, 123, 0, 52);
  box(g, 9.2, 0.3, 3.4, m.steel, 123, 3, 52);
  cyl(g, 0.35, 7, m.steel, 120, 3, 52, 8);
  for (let i = 0; i < 4; i++) box(g, 0.2, 2, 1.6, m.casing, 126 + i * 0.7, 0.4, 53.8);
  cyl(g, 0.5, 8, m.steel, 146, 0, 50, 10);
  const flame = sphere(g, 0.7, m.yellow, 146, 8.6, 50);
  const fl = sphere(g, 0.45, m.red, 146, 9.2, 50);
  every(anim, (t) => {
    flame.scale.set(1 + Math.sin(t * 17) * 0.15, 1.5 + Math.sin(t * 11) * 0.35, 1 + Math.cos(t * 13) * 0.15);
    fl.scale.setScalar(1 + Math.sin(t * 9) * 0.2);
  });
  const bs = makeSign('Biogas Plant', 10, 1.3);
  bs.position.set(123, 12, 28.3);
  g.add(bs);
  for (const [x, z] of [[30, 56], [48, 56], [66, 56], [96, 60], [108, 60], [146, 30]] as const) tree(g, m, x, z, 0.9);
  return { id: 'organics', nameBn: 'Compost Yard & Biogas Plant', group: g };
}
