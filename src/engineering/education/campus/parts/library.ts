import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { box, building, cyl } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L } from '../layout';

/** Central library: 3 floors, glass reading front on the south side, entrance steps and a small book-return kiosk. */
export function buildLibrary(m: Mats): InfraPart {
  const g = new THREE.Group();
  g.name = 'library';
  const B = L.library;
  building(g, m, { x: B.x, z: B.z, w: B.w, d: B.d, h: B.h, floors: 3, door: 'S' });
  const fz = B.z + B.d / 2;
  // glass reading-room front (a lit curtain wall in front of the south wall) with steel mullions
  box(g, B.w - 10, 7.2, 0.15, m.glass, B.x, 3.2, fz + 0.5);
  for (let i = 0; i <= 8; i++) box(g, 0.2, 7.2, 0.25, m.steel, B.x - (B.w - 10) / 2 + (i * (B.w - 10)) / 8, 3.2, fz + 0.5);
  box(g, B.w - 6, 0.4, 3, m.concreteDark, B.x, 10.6, fz + 1.5);
  for (let s = 0; s < 3; s++) box(g, 10, 0.18, 2.4 - s * 0.7, m.concrete, B.x, s * 0.18, fz + 2.4);
  // book-return kiosk
  box(g, 2, 1.6, 1.2, m.door, B.x + B.w / 2 - 3, 0, fz + 4);
  cyl(g, 0.12, 3.2, m.steel, B.x - B.w / 2 + 3, 0, fz + 4, 8);
  const sg = makeSign('Central Library', 12, 1.6);
  sg.position.set(B.x, 12.9, fz + 0.1);
  g.add(sg);
  return { id: 'library', nameBn: 'Central Library', group: g };
}
