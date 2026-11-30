import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { box, building, cyl, sphere } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L, SITE } from '../layout';

export function tree(g: THREE.Object3D, m: Mats, x: number, z: number, s = 1): void {
  cyl(g, 0.22 * s, 3.2 * s, m.trunk, x, 0, z, 6);
  sphere(g, 1.9 * s, m.foliage, x, 4.2 * s, z);
}

/**
 * Administration (2 floors) with a car park, the environmental laboratory (leachate, water and air samples: fume hood vent on the roof,
 * sample drums at the door, a rain gauge and a small weather mast) and a green belt of trees along the south wall and the cross road.
 */
export function buildAdmin(m: Mats): InfraPart {
  const g = new THREE.Group();
  g.name = 'admin';
  const A = L.admin, B = L.lab;
  building(g, m, { x: A.x, z: A.z, w: A.w, d: A.d, h: A.h, floors: 2, door: 'N' });
  box(g, A.w + 6, 0.05, 6, m.asphalt, A.x, 0, A.z - A.d / 2 - 4);
  for (let i = 0; i < 8; i++) box(g, 0.12, 0.05, 2.4, m.white, A.x - 12 + i * 3.4, 0.06, A.z - A.d / 2 - 4);
  const sa = makeSign('Administration', 12, 1.4);
  sa.position.set(A.x, A.h - 1.4, A.z - A.d / 2 - 0.1);
  sa.rotation.y = Math.PI;
  g.add(sa);

  building(g, m, { x: B.x, z: B.z, w: B.w, d: B.d, h: B.h, door: 'N' });
  cyl(g, 0.45, 2.4, m.chimney, B.x + 6, B.h + 0.2, B.z + 2, 10); // fume hood vent
  box(g, 3.2, 1.2, 2.2, m.steel, B.x - 6, B.h + 0.2, B.z); // air handling unit
  for (let i = 0; i < 4; i++) cyl(g, 0.45, 0.9, i % 2 ? m.motor : m.steel, B.x - 6 + i * 1.3, 0, B.z - B.d / 2 - 1.6, 10); // sample drums
  cyl(g, 0.06, 6, m.steel, B.x + 11, 0, B.z - B.d / 2 - 2, 6); // weather mast
  box(g, 0.6, 0.05, 0.6, m.white, B.x + 11, 6, B.z - B.d / 2 - 2);
  const sb = makeSign('Environmental Lab', 11, 1.3);
  sb.position.set(B.x, B.h - 0.9, B.z - B.d / 2 - 0.1);
  sb.rotation.y = Math.PI;
  g.add(sb);

  // green belt: trees along the south wall and the cross road (not across the lanes)
  for (let x = SITE.minX + 6; x <= SITE.maxX - 6; x += 14) if (Math.abs(x) > 18) {
    tree(g, m, x, SITE.maxZ - 2);
    tree(g, m, x, L.crossZ - 8.5, 0.85);
  }
  return { id: 'admin', nameBn: 'Administration & Environmental Lab', group: g };
}
