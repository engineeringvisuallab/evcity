import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { AnimSet, every, spin } from '../../../core/anim';
import { box, building, cyl, cylH } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L } from '../layout';

/**
 * Mechanical workshop (the institute's "mechanical unit"): open to the south, so the machines are seen from the yard.
 * 6 lathes (north row), 3 milling machines (middle row), workbenches with vices along the north wall and an overhead
 * travelling crane (bridge runs along x, the trolley and hook move along z) that carries a steel block.
 */
export function buildWorkshop(m: Mats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'workshop';
  const B = L.workshop;
  building(g, m, { x: B.x, z: B.z, w: B.w, d: B.d, h: B.h, open: 'S', door: 'N' });
  const x0 = B.x - B.w / 2 + 5;

  // 6 lathes: bed, legs, headstock (blue), spinning chuck, tailstock
  for (let i = 0; i < 6; i++) {
    const x = x0 + i * 8.6, z = B.z - 8;
    box(g, 4.4, 0.35, 1.1, m.steel, x, 0.85, z);
    for (const dx of [-1.9, 1.9]) box(g, 0.4, 0.85, 0.9, m.casing, x + dx, 0, z);
    box(g, 1.2, 1.1, 1.0, m.motor, x - 1.5, 1.2, z);
    const chuck = cylH(g, 0.28, 0.25, m.steel, x - 0.8, 1.85, z, 'x', 12);
    spin(anim, chuck, 'x', 14 + i);
    box(g, 0.7, 0.7, 0.8, m.casing, x + 1.7, 1.2, z);
  }
  // 3 milling machines: base, column, table, head with spindle
  for (let i = 0; i < 3; i++) {
    const x = x0 + 6 + i * 14, z = B.z + 2;
    box(g, 2.4, 0.5, 1.8, m.casing, x, 0, z);
    box(g, 0.7, 2.6, 0.7, m.motor, x, 0.5, z - 0.6);
    box(g, 1.8, 0.3, 1.0, m.steel, x, 1.1, z + 0.2);
    box(g, 0.9, 0.7, 0.8, m.motor, x, 2.5, z - 0.1);
    const sp = cyl(g, 0.12, 0.7, m.steel, x, 1.8, z + 0.2, 8);
    spin(anim, sp, 'y', 20);
  }
  // benches with vices along the north wall
  for (let i = 0; i < 5; i++) {
    const x = x0 + 4 + i * 10;
    box(g, 4, 0.12, 1.0, m.concreteDark, x, 0.95, B.z - B.d / 2 + 1.1);
    box(g, 3.8, 0.95, 0.9, m.casing, x, 0, B.z - B.d / 2 + 1.1);
    box(g, 0.5, 0.3, 0.4, m.red, x + 1, 1.07, B.z - B.d / 2 + 1.1);
  }
  // overhead crane: two runway rails along x, a bridge beam across (z), a trolley + hook, a steel block hanging from it
  const ry = B.h - 1.2;
  for (const dz of [-B.d / 2 + 1, B.d / 2 - 1]) box(g, B.w - 2, 0.5, 0.5, m.yellow, B.x, ry, B.z + dz);
  const bridge = new THREE.Group();
  box(bridge, 0.7, 0.7, B.d - 1.6, m.yellow, 0, 0, 0);
  const trolley = new THREE.Group();
  box(trolley, 1.6, 0.5, 1.6, m.red, 0, -0.5, 0);
  box(trolley, 0.06, 3.2, 0.06, m.steel, 0, -3.7, 0);
  box(trolley, 0.5, 0.4, 0.5, m.steel, 0, -3.9, 0);
  box(trolley, 1.4, 0.9, 1.4, m.casing, 0, -4.5, 0);
  bridge.add(trolley);
  bridge.position.set(B.x, ry, B.z);
  g.add(bridge);
  every(anim, (t) => {
    bridge.position.x = B.x + Math.sin(t * 0.18) * (B.w / 2 - 6);
    trolley.position.z = Math.sin(t * 0.31) * (B.d / 2 - 7);
  });
  const sg = makeSign('Mechanical Workshop', 14, 1.6);
  sg.position.set(B.x, B.h + 1.6, B.z + B.d / 2);
  g.add(sg);
  return { id: 'workshop', nameBn: 'Mechanical Workshop', group: g };
}
