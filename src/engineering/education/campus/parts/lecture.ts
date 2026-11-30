import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { box, building, cyl } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L } from '../layout';

/** Lecture hall block: 3 floors, columned entrance on the quad (south) side, steps, roof plant, name sign. */
export function buildLectureHall(m: Mats): InfraPart {
  const g = new THREE.Group();
  g.name = 'lecture';
  const B = L.lecture;
  building(g, m, { x: B.x, z: B.z, w: B.w, d: B.d, h: B.h, floors: 3, door: 'S' });
  const fz = B.z + B.d / 2;
  // portico: roof slab on 6 columns, three steps
  box(g, 26, 0.5, 6, m.concreteDark, B.x, 5.4, fz + 3);
  for (let i = 0; i < 6; i++) cyl(g, 0.45, 5.4, m.concrete, B.x - 11 + i * 4.4, 0, fz + 5.2, 12);
  for (let s = 0; s < 3; s++) box(g, 20, 0.18, 1.6 - s * 0.3, m.concrete, B.x, s * 0.18, fz + 6.4 + s * 0.0 + (2 - s) * 0.6);
  // roof plant (air handling units) and stair tower
  for (let i = 0; i < 3; i++) box(g, 4, 1.8, 3, m.steel, B.x - 16 + i * 8, B.h + 0.2, B.z);
  box(g, 5, 3.4, 5, m.wall, B.x + 24, B.h + 0.2, B.z + 6);
  const sg = makeSign('Lecture Halls', 14, 1.8);
  sg.position.set(B.x, 9.6, fz + 0.25);
  g.add(sg);
  return { id: 'lecture', nameBn: 'Lecture Hall Block', group: g };
}
