import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { box, building } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L } from '../layout';

/**
 * Academic extras of a real campus: two department buildings (Civil Engineering, Computer Science & Engineering) behind the lecture hall,
 * and the auditorium (a hall for convocation and big events, a raised stage house at the back, entrance canopy and steps).
 */
export function buildAcademic(m: Mats): InfraPart {
  const g = new THREE.Group();
  g.name = 'academic';
  for (const [B, name] of [[L.civil, 'Dept. of Civil Engineering'], [L.cse, 'Dept. of Computer Science & Engineering']] as const) {
    building(g, m, { x: B.x, z: B.z, w: B.w, d: B.d, h: B.h, floors: 3, door: 'S' });
    const fz = B.z + B.d / 2;
    box(g, 8, 0.4, 2.4, m.concreteDark, B.x, 3.6, fz + 1.2);
    for (const dx of [-3.4, 3.4]) box(g, 0.4, 3.6, 0.4, m.concrete, B.x + dx, 0, fz + 2.2);
    const sg = makeSign(name, 13, 1.4);
    sg.position.set(B.x, B.h - 1.0, fz + 0.15);
    g.add(sg);
  }
  const A = L.audit;
  building(g, m, { x: A.x, z: A.z, w: A.w, d: A.d, h: A.h, door: 'S' });
  box(g, 24, 4.2, 10, m.wall, A.x, A.h, A.z - 4); // raised stage house
  const fz = A.z + A.d / 2;
  box(g, 18, 0.5, 5, m.concreteDark, A.x, 5.2, fz + 2.5);
  for (const dx of [-8, -4, 0, 4, 8]) box(g, 0.5, 5.2, 0.5, m.concrete, A.x + dx, 0, fz + 4.6);
  for (let s = 0; s < 3; s++) box(g, 20, 0.18, 1.4, m.concrete, A.x, s * 0.18, fz + 5.8 + (2 - s) * 0.5);
  const sg = makeSign('Auditorium', 14, 1.8);
  sg.position.set(A.x, 8.4, fz + 0.15);
  g.add(sg);
  return { id: 'academic', nameBn: 'Departments & Auditorium', group: g };
}
