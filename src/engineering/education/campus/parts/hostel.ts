import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { box, building, cyl } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L } from '../layout';
import { tree } from './site';

/** Two 4-floor student hostels (balcony rail on every floor, roof water tank, door to the east road), the mess hall, bicycle racks and the east road. */
export function buildHostel(m: Mats): InfraPart {
  const g = new THREE.Group();
  g.name = 'hostel';
  for (const [H, name] of [[L.hostelA, 'Hostel A'], [L.hostelB, 'Hostel B']] as const) {
    building(g, m, { x: H.x, z: H.z, w: H.w, d: H.d, h: H.h, floors: 4, door: 'E' });
    const fx = H.x + H.w / 2;
    for (let f = 0; f < 4; f++) {
      box(g, 1.2, 0.2, H.d - 4, m.concreteDark, fx + 0.6, f * (H.h / 4) + 0.4, H.z);
      box(g, 0.08, 0.9, H.d - 4, m.steel, fx + 1.15, f * (H.h / 4) + 0.6, H.z);
    }
    cyl(g, 1.8, 2.6, m.white, H.x - 6, H.h + 0.2, H.z, 16);
    box(g, 5, 3, 5, m.wall, H.x + 6, H.h + 0.2, H.z);
    const sg = makeSign(name, 8, 1.4);
    sg.position.set(fx + 0.15, H.h - 1.6, H.z);
    sg.rotation.y = Math.PI / 2;
    g.add(sg);
    // bicycle racks in front of the door
    for (let i = 0; i < 8; i++) if (Math.abs(i * 2.6 - 10) > 2.5) box(g, 0.12, 0.9, 1.6, m.steel, fx + 2.8, 0, H.z - 10 + i * 2.6);
  }
  // mess hall: low hall with a kitchen vent
  const M = L.mess;
  building(g, m, { x: M.x, z: M.z, w: M.w, d: M.d, h: M.h, door: 'E' });
  cyl(g, 0.5, 3, m.chimney, M.x - 8, M.h + 0.2, M.z - 3, 10);
  const ms = makeSign('Mess Hall', 8, 1.4);
  ms.position.set(M.x + M.w / 2 + 0.15, M.h - 0.8, M.z);
  ms.rotation.y = Math.PI / 2;
  g.add(ms);
  // east road (joins the spine road) and trees along it
  box(g, 6, 0.06, 144, m.asphalt, L.eastX, 0, -14);
  for (let z = -78; z <= 48; z += 18) tree(g, m, L.eastX + 6, z, 0.9);
  return { id: 'hostel', nameBn: 'Student Hostels & Mess Hall', group: g };
}
