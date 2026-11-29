import * as THREE from 'three';
import type { InfraPart } from '../core/types';
import type { Mats } from '../core/materials';
import type { AnimSet } from '../core/anim';
import { every } from '../core/anim';
import { box, building, cyl } from '../core/prims';
import { makeSign } from '../core/Labels';
import { L } from './layout';
import { power, rodPos, scramLevel } from './state';
import type { NMats } from './ctx';

/**
 * N-8: control building with the main control room. Video wall on the west wall (power, rod position, temperature trend, turbine speed, status lamps),
 * three operator desks, a supervisor desk, the red SCRAM button, ceiling alarm lights.
 * The screens follow the same clock as the reactor (state.ts): when the demonstration scram happens every 90 s, the bars fall, the lamps and alarms go red.
 */
export function buildControlRoom(m: Mats, n: NMats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'control';
  const C = L.control;
  building(g, m, { x: C.x, z: C.z, w: C.w, d: C.d, h: C.h, open: 'E', door: 'S' });
  box(g, 6, 0.08, 4, m.concrete, C.x + C.w / 2 + 2.5, 0, C.z); // walkway from the spine
  const sign = makeSign('Main Control Room', 9, 1.5);
  sign.position.set(C.x, C.h + 1.6, C.z + C.d / 2 + 0.3);
  g.add(sign);

  // ---- video wall on the inside of the west wall (x = C.x - w/2 + 0.5), facing +x; bars grow upwards from their base
  const wx = C.x - C.w / 2 + 0.55;
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const bar = (z: number, w: number, y0: number, mat: THREE.Material): THREE.Mesh => {
    const b = new THREE.Mesh(unit, mat);
    b.position.set(wx + 0.08, y0, z);
    b.scale.set(0.1, 0.1, w);
    g.add(b);
    return b;
  };
  const panels = [0, 1, 2, 3, 4].map((i) => C.z - 6.4 + i * 3.2);
  for (const z of panels) box(g, 0.2, 2.6, 2.8, n.screenBg, wx, 2.2, z - 1.4);
  const good = n.screenGood.clone();
  // panel 0: reactor power, panel 1: rod position, panel 3: turbine speed (steady), panel 4: pressure (steady)
  const pw = bar(panels[0], 1.6, 2.5, good);
  pw.name = 'bar-power';
  const rd = bar(panels[1], 1.6, 2.5, good);
  const sp = bar(panels[3], 1.6, 2.5, good);
  const pr = bar(panels[4], 1.6, 2.5, good);
  // panel 2: temperature trend: 14 columns, the left ones show the past
  const cols: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) cols.push(bar(panels[2] - 0.9 + i * 0.13, 0.1, 2.5, good));
  // status lamps under the panels
  const lamps: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), good);
    l.position.set(wx + 0.12, 1.6, C.z - 7 + i * 2);
    g.add(l);
    lamps.push(l);
  }

  // ---- operator desks (face the wall), chairs, supervisor desk at the back
  for (const dz of [-4.5, 0, 4.5]) {
    box(g, 1.6, 0.9, 3.6, n.desk, C.x - 3, 0, C.z + dz);
    box(g, 0.1, 0.5, 2.6, n.screenBg, C.x - 3.5, 1.0, C.z + dz).rotation.z = -0.4;
    box(g, 0.7, 0.5, 0.7, n.chair, C.x - 1.2, 0.2, C.z + dz);
    box(g, 0.1, 0.8, 0.7, n.chair, C.x - 0.85, 0.6, C.z + dz);
  }
  box(g, 1.4, 0.9, 5, n.desk, C.x + 4, 0, C.z);
  box(g, 0.1, 0.5, 3.4, n.screenBg, C.x + 3.4, 1.0, C.z).rotation.z = 0.4;
  // red SCRAM button under a guard, on the middle desk
  box(g, 0.9, 0.12, 0.9, m.yellow, C.x - 3, 0.9, C.z - 0.9);
  cyl(g, 0.22, 0.14, n.alarm, C.x - 3, 1.02, C.z - 0.9, 16);
  const sc = makeSign('SCRAM', 2.4, 0.8);
  sc.position.set(C.x - 3, 2.3, C.z - 0.9);
  sc.rotation.y = Math.PI / 2;
  g.add(sc);
  // ceiling alarm lights
  const alarms: THREE.Mesh[] = [];
  const alarmMat = n.alarm.clone();
  for (const dz of [-5, 0, 5]) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 0.6), alarmMat);
    a.position.set(C.x - 4, C.h - 0.4, C.z + dz);
    g.add(a);
    alarms.push(a);
  }

  every(anim, (t) => {
    const s = scramLevel(t);
    const red = s > 0.4;
    const p = power(t);
    const set = (b: THREE.Mesh, h: number, w?: number): void => {
      b.scale.y = Math.max(0.05, h);
      if (w !== undefined) b.scale.z = w;
    };
    set(pw, 2 * p);
    set(rd, 2 * rodPos(t));
    set(sp, 1.9 - 0.7 * s); // turbine speed: steady, dips a little after a trip
    set(pr, 1.4 + 0.1 * Math.sin(t * 0.7));
    cols.forEach((c, i) => set(c, 0.4 + 1.6 * power(t - (13 - i) * 0.9)));
    for (const b of [pw, rd, sp, pr, ...cols]) (b.material as THREE.MeshStandardMaterial).color.setHex(red ? 0xff3a2a : 0x32e07a);
    const gm = good as THREE.MeshStandardMaterial;
    gm.color.setHex(red ? 0xff3a2a : 0x32e07a);
    gm.emissive.setHex(red ? 0xff3a2a : 0x32e07a);
    lamps.forEach((l, i) => l.scale.setScalar(red && i % 2 === 0 ? 1.0 + 0.4 * (Math.sin(t * 12) > 0 ? 1 : 0) : 1));
    const flash = red ? (Math.sin(t * 10) > 0 ? 1.8 : 0.2) : 0.0;
    (alarms[0].material as THREE.MeshStandardMaterial).emissiveIntensity = flash;
    (alarms[0].material as THREE.MeshStandardMaterial).color.setHex(red ? 0xff2a2a : 0x3a1010);
  });
  g.userData.disposables = [good, alarmMat];
  return { id: 'control', nameBn: 'Main Control Room', group: g };
}
