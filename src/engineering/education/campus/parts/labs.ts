import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { AnimSet, every, spin } from '../../../core/anim';
import { box, building, cyl } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L } from '../layout';

/**
 * Materials & structures testing lab (open to the south) with a universal testing machine (its cross-head moves),
 * a concrete cube compression machine, a beam bending rig, a sieve shaker (vibrates) and a curing tank.
 */
export function buildMaterialsLab(m: Mats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'matlab';
  const B = L.matlab;
  building(g, m, { x: B.x, z: B.z, w: B.w, d: B.d, h: B.h, open: 'S', door: 'N' });
  const z = B.z - 2;

  // universal testing machine: base, two columns, fixed top beam, moving cross-head
  const ux = B.x - 20;
  box(g, 3, 0.8, 1.6, m.casing, ux, 0, z);
  for (const dx of [-1, 1]) box(g, 0.3, 4.4, 0.3, m.steel, ux + dx, 0.8, z);
  box(g, 2.8, 0.5, 0.9, m.motor, ux, 5.2, z);
  const head = box(g, 2.4, 0.4, 0.8, m.yellow, ux, 2.4, z);
  box(g, 0.3, 1.6, 0.3, m.steel, ux, 0.8, z);
  every(anim, (t) => {
    head.position.y = 2.4 + (0.5 + 0.5 * Math.sin(t * 0.5)) * 1.1;
  });

  // concrete cube compression machine (red frame) with a cube between the plates
  const cx = B.x - 8;
  box(g, 1.8, 0.7, 1.4, m.casing, cx, 0, z);
  for (const dx of [-0.7, 0.7]) box(g, 0.25, 2.6, 0.25, m.red, cx + dx, 0.7, z);
  box(g, 1.9, 0.4, 1.0, m.red, cx, 3.1, z);
  box(g, 0.5, 0.5, 0.5, m.concrete, cx, 0.7, z);

  // beam bending rig: concrete beam on two supports, a hydraulic jack and loading frame in the middle
  const bx = B.x + 6;
  box(g, 7, 0.5, 0.6, m.concrete, bx, 0.9, z);
  for (const dx of [-2.9, 2.9]) box(g, 0.5, 0.9, 0.8, m.steel, bx + dx, 0, z);
  for (const dx of [-1.2, 1.2]) box(g, 0.3, 3, 0.3, m.steel, bx + dx, 0, z - 0.8);
  box(g, 3, 0.3, 0.3, m.steel, bx, 3, z - 0.8);
  cyl(g, 0.22, 1.2, m.motor, bx, 1.6, z, 10);

  // sieve shaker: a stack of sieves that vibrates
  const sv = new THREE.Group();
  for (let i = 0; i < 4; i++) cyl(sv, 0.55, 0.3, i % 2 ? m.steel : m.casing, 0, 0.6 + i * 0.35, 0, 14);
  sv.position.set(B.x + 20, 0, z);
  box(g, 1.4, 0.6, 1.4, m.motor, B.x + 20, 0, z);
  g.add(sv);
  every(anim, (t) => {
    sv.position.x = B.x + 20 + Math.sin(t * 38) * 0.012;
  });

  // curing tank (water) along the north wall
  box(g, 6, 0.9, 1.8, m.concreteDark, B.x - 8, 0, B.z - B.d / 2 + 1.5);
  box(g, 5.6, 0.05, 1.4, m.waterClear, B.x - 8, 0.85, B.z - B.d / 2 + 1.5);
  const sg = makeSign('Materials & Structures Lab', 16, 1.6);
  sg.position.set(B.x, B.h + 1.6, B.z + B.d / 2);
  g.add(sg);
  return { id: 'matlab', nameBn: 'Materials & Structures Lab', group: g };
}

/** Electrical & electronics lab: closed building, solar panels on the roof, a test transformer, and a mini wind turbine whose blades turn. */
export function buildElectricalLab(m: Mats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'elab';
  const B = L.elab;
  building(g, m, { x: B.x, z: B.z, w: B.w, d: B.d, h: B.h, door: 'S' });
  // 2 rows of 8 solar panels on the roof, tilted to the south
  for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) {
    const p = box(g, 4.4, 0.08, 2.2, m.motor, B.x - 24.5 + i * 7, B.h + 0.6, B.z - 3 + r * 5.2);
    p.rotation.x = -0.35;
  }
  // test transformer at the west end
  const trx = B.x - B.w / 2 - 4;
  box(g, 3, 2.6, 2.2, m.steel, trx, 0, B.z);
  for (const dx of [-0.9, 0, 0.9]) cyl(g, 0.15, 1, m.yellow, trx + dx, 2.6, B.z, 8);
  // mini wind turbine on the west edge (pole 12 m, three blades)
  const tx = -131, tz = -6;
  cyl(g, 0.3, 12, m.white, tx, 0, tz, 10);
  const hub = new THREE.Group();
  hub.position.set(tx, 12.2, tz + 0.6);
  cyl(hub, 0.35, 0.8, m.steel, 0, -0.4, 0, 10).rotation.x = Math.PI / 2;
  for (let k = 0; k < 3; k++) {
    const arm = new THREE.Group();
    box(arm, 0.3, 4.6, 0.08, m.white, 0, 0.3, 0);
    arm.rotation.z = (k * Math.PI * 2) / 3;
    hub.add(arm);
  }
  g.add(hub);
  spin(anim, hub, 'z', 1.6);
  const sg = makeSign('Electrical & Electronics Lab', 16, 1.6);
  sg.position.set(B.x, B.h + 1.6, B.z + B.d / 2 + 0.1);
  g.add(sg);
  // yard roads between the lab rows and the service road to the spine road
  const roadMat = m.asphalt;
  for (const rz of L.yardRoads) box(g, 66, 0.06, 6, roadMat, -99, 0, rz);
  box(g, 6, 0.06, 140, roadMat, L.serviceX, 0, -10);
  return { id: 'elab', nameBn: 'Electrical & Electronics Lab', group: g };
}
