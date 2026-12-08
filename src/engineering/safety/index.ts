import * as THREE from 'three';
import type { InfraPart, InfrastructureDef } from '../core/types';
import type { Mats } from '../core/materials';
import { AnimSet, every, plume, rain } from '../core/anim';
import { accessDrive, beam, box, col, createSite, cyl, cylH, followLoop, padFence, part, person, rng, sideGate, signBoard, stairs, truck } from '../core/kit';
import { building, V } from '../core/prims';
import { fireVoice } from '../../i18n/voice/fire.en';

/**
 * Fire Safety & Disaster Training Ground (eng-fire-safety). Pad 140 x 200 at world (-15, -1765), yaw 0. Local x east, z south. Gate EAST at local z -25 -> R6-12.
 *  fire station with 4 bays (x -60..-10, z 50..90), 6-storey drill tower (25, 70) with outside stairs and a hose team
 *  burn building (-40, -10) with flames in two windows and smoke; LPG tank fire prop (30, -10) with a water curtain; car fire prop (40, 25)
 *  collapsed-building rubble rescue (-35, -70) with a search dog team + a tripod hoist; water tank + hydrant ring; a fire engine drives a loop
 */
export const PAD = { minX: -70, maxX: 70, minZ: -100, maxZ: 100 };
const fireMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85 });
const fireCore = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.9 });

function flame(parent: THREE.Object3D, anim: AnimSet, x: number, y: number, z: number, s = 1): THREE.Group {
  const g = new THREE.Group();
  const a = new THREE.Mesh(new THREE.ConeGeometry(0.9 * s, 3 * s, 10), fireMat);
  a.position.y = 1.5 * s;
  const b = new THREE.Mesh(new THREE.ConeGeometry(0.5 * s, 2 * s, 10), fireCore);
  b.position.y = 1 * s;
  g.add(a, b);
  g.position.set(x, y, z);
  parent.add(g);
  const ph = x * 0.37 + z * 0.11;
  every(anim, (t) => { a.scale.set(1 + 0.15 * Math.sin(t * 13 + ph), 0.85 + 0.3 * Math.sin(t * 9 + ph), 1 + 0.15 * Math.cos(t * 11 + ph)); b.scale.y = 0.8 + 0.3 * Math.sin(t * 17 + ph); });
  return g;
}

function engine(m: Mats): THREE.Group {
  const g = truck(m, m.red, m.red, 9);
  box(g, 6, 0.3, 2.2, m.steel, -1, 3.25, 0); // ladder
  box(g, 1.2, 0.25, 1.4, col(0x1565c0), 3.4, 2.75, 0);
  box(g, 6.6, 0.25, 2.6, m.white, -1.2, 1.7, 0);
  return g;
}

function station(m: Mats, anim: AnimSet): InfraPart {
  const p = part('station', 'Fire Station + Drill Tower');
  const g = p.group;
  building(g, m, { x: -35, z: 70, w: 50, d: 30, h: 9, floors: 2, door: 'W', wall: col(0xf3e5d8) });
  for (let i = 0; i < 4; i++) {
    box(g, 9, 5, 0.3, col(0xb71c1c), -53 + i * 12, 0, 55.1);
    const e = engine(m);
    e.position.set(-53 + i * 12, 0, 62);
    e.rotation.y = Math.PI / 2;
    if (i < 3) g.add(e);
  }
  signBoard(g, m, 'Fire Service & Civil Defence', -35, 54, 16, 1.4, 9.8);
  // drill tower: 6 floors, open window openings, outside steel stairs, hose team spraying the tower
  const T = { x: 25, z: 70 };
  for (let f = 0; f < 6; f++) {
    box(g, 10, 0.3, 10, m.concrete, T.x, f * 3.5 + 3.2, T.z);
    for (const [dx, dz] of [[-4.8, -4.8], [4.8, -4.8], [-4.8, 4.8], [4.8, 4.8]]) box(g, 0.4, 3.5, 0.4, m.concrete, T.x + dx, f * 3.5, T.z + dz);
    box(g, 10, 1.2, 0.25, col(0xd84315), T.x, f * 3.5, T.z - 5);
  }
  // outside steel stairs: one flight per storey, alternating along the east face (z -3 / +3)
  for (let f = 0; f < 6; f++) stairs(g, m, T.x + 5.4, f * 3.5, T.z - 3 + (f % 2) * 6, 3.5, 1.2, f % 2 ? Math.PI : 0, m.steel).position.x = T.x + 5.4 + (f % 2) * 6.5;
  person(g, m, 12, 0, 52, col(0x212121), Math.PI * 0.8, m.yellow);
  person(g, m, 13.5, 0, 50.5, col(0x212121), Math.PI * 0.8, m.yellow);
  beam(g, V(12.5, 1.2, 51), V(13.5, 1.4, 49.6), 0.15, m.red, true);
  rain(anim, g, 20, 62, 2.5, 12, 1, 60, 0xb3e5fc, 9);
  // hydrant + water tank
  cyl(g, 6, 10, col(0x90a4ae), 50, 0, 85, 24);
  for (const [x, z] of [[0, 40], [-60, 0], [55, 0], [0, -80]]) { cyl(g, 0.2, 0.8, m.red, x, 0, z, 10); cylH(g, 0.12, 0.6, m.red, x, 0.6, z, 'x', 8); }
  const fe = engine(m);
  g.add(fe);
  followLoop(anim, fe, [[60, -25], [55, -40], [-58, -40], [-58, 38], [55, 38], [60, -15]], 7, 0.05);
  return p;
}

function burn(m: Mats, anim: AnimSet): InfraPart {
  const p = part('burn', 'Burn Building + Props');
  const g = p.group;
  // burn building: 3-storey concrete with blackened windows, two burning rooms, smoke from the roof
  building(g, m, { x: -40, z: -10, w: 24, d: 16, h: 10, floors: 3, door: 'E', wall: col(0x8d8d8d) });
  for (const [x, y] of [[-46, 4.5], [-34, 7.8]]) { box(g, 3, 2.2, 0.3, col(0x1b1b1b), x, y - 0.8, -1.9); flame(g, anim, x, y - 0.9, -1.4, 0.7); }
  plume(anim, g, -40, 10.5, -10, { count: 10, rise: 26, life: 6, size0: 2, size1: 8, windX: 8, windZ: 2, spread: 3, opacity: 0.55, color: 0x3a3a3a });
  person(g, m, -36, 0, 2, col(0x212121), Math.PI, m.yellow);
  person(g, m, -38, 0, 3, col(0x212121), Math.PI, m.yellow);
  // LPG bullet tank prop with a burning valve flange and a water curtain from 2 monitors
  for (const x of [22, 38]) box(g, 1.2, 1.4, 2.6, m.concrete, x, 0, -10);
  cylH(g, 2, 18, m.white, 30, 3.2, -10, 'x', 20);
  flame(g, anim, 30, 5.2, -10, 1.3);
  for (const x of [20, 40]) { cyl(g, 0.15, 1.6, m.red, x, 0, 4, 8); }
  rain(anim, g, 30, -3, 4, 7, 0.2, 80, 0xb3e5fc, 8);
  signBoard(g, m, 'LPG Fire Prop', 30, -20, 7, 1, 2.2, Math.PI);
  // car fire prop on a steel tray
  box(g, 8, 0.3, 5, m.steel, 40, 0, 25);
  box(g, 4.2, 1.3, 1.8, col(0x3b3b3b), 40, 0.4, 25);
  flame(g, anim, 40, 1.6, 25, 0.9);
  plume(anim, g, 40, 3, 25, { count: 6, rise: 14, life: 4, size0: 1, size1: 4, windX: 4, windZ: 1, spread: 1.5, opacity: 0.5, color: 0x2e2e2e });
  return p;
}

function rubble(m: Mats, anim: AnimSet): InfraPart {
  const p = part('rubble', 'Collapse Rescue');
  const g = p.group;
  const r = rng(77);
  // collapsed building: tilted slabs, broken columns, concrete blocks; a rescue tunnel with shoring, a tripod hoist, dog team
  for (let i = 0; i < 9; i++) { const s = box(g, 8 + r() * 6, 0.35, 6 + r() * 4, col(0xa8a49a, 1), -40 + r() * 20, 0.3 + i * 0.5, -75 + r() * 14); s.rotation.set((r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6); }
  for (let i = 0; i < 30; i++) { const s = 0.4 + r() * 1.2; box(g, s, s, s, col(0x9e9a90, 1), -48 + r() * 30, 0, -82 + r() * 24).rotation.set(r(), r(), r()); }
  for (let i = 0; i < 5; i++) { const c = box(g, 0.5, 3, 0.5, col(0xa8a49a), -45 + i * 5, 0, -60); c.rotation.z = (r() - 0.5) * 1.2; }
  for (const dx of [0, 1.4]) box(g, 0.15, 1.4, 1.4, col(0xc08a3e), -25 + dx, 0, -66);
  box(g, 1.6, 0.15, 1.4, col(0xc08a3e), -24.3, 1.4, -66);
  for (let i = 0; i < 3; i++) beam(g, V(-20 + Math.cos(i * 2.1) * 1.5, 0, -72 + Math.sin(i * 2.1) * 1.5), V(-20, 3.8, -72), 0.1, m.yellow, true);
  const rope = box(g, 0.03, 3, 0.03, m.concreteDark, -20, 0.8, -72);
  every(anim, (t) => { rope.scale.y = 0.6 + 0.4 * Math.sin(t * 0.5); });
  person(g, m, -22, 0, -70, col(0xff6f00), 0.4, m.white);
  person(g, m, -18, 0, -74, col(0xff6f00), -2, m.white);
  const dog = new THREE.Group();
  box(dog, 0.9, 0.35, 0.3, col(0x6d4c41), 0, 0.45, 0);
  box(dog, 0.3, 0.25, 0.25, col(0x6d4c41), 0.55, 0.7, 0);
  for (const dx of [-0.3, 0.3]) for (const dz of [-0.1, 0.1]) box(dog, 0.08, 0.45, 0.08, col(0x5d4037), dx, 0, dz);
  dog.position.set(-30, 1.2, -68);
  g.add(dog);
  every(anim, (t) => { dog.position.x = -34 + Math.sin(t * 0.4) * 6; dog.rotation.y = Math.cos(t * 0.4) > 0 ? 0 : Math.PI; });
  signBoard(g, m, 'Urban Search & Rescue (Collapse)', -30, -50, 13, 1.1, 2.2);
  // smoke maze container + breathing apparatus room
  for (let i = 0; i < 3; i++) box(g, 12, 2.6, 2.5, col(0x5d4037), 35, 0, -60 + i * 3);
  plume(anim, g, 41, 2.8, -60, { count: 3, rise: 4, life: 3, size0: 0.6, size1: 2, windX: 1, windZ: 0, spread: 0.5, opacity: 0.4, color: 0x666666 });
  signBoard(g, m, 'Smoke Maze', 35, -50.5, 6, 1, 2.2);
  return p;
}

const LABELS: [string, number, number, number][] = [
  ['Fire Station', -35, 12, 70], ['Drill Tower', 25, 24, 70], ['Burn Building', -40, 13, -10], ['LPG Fire Prop', 30, 9, -10], ['Car Fire Prop', 40, 5, 25],
  ['Collapse Rescue', -30, 8, -70], ['Smoke Maze', 35, 5, -57], ['Water Tank', 50, 13, 85],
];

export const fireDef: InfrastructureDef = {
  id: 'fire',
  nameBn: 'Fire Safety & Disaster Training Ground',
  category: 'civil',
  create: (o) => createSite({
    id: 'fire', nameBn: 'Fire Safety & Disaster Training Ground', category: 'civil', pad: PAD, labels: LABELS, voice: fireVoice,
    parts: (m, anim, _s, opts) => {
      const ps = [station(m, anim), burn(m, anim), rubble(m, anim)];
      const d = part('drive', 'Access Drive');
      accessDrive(d.group, m, opts.groundY, { x: 70, z: -25, dx: 1, dz: 0, half: 5 }, { x: 156.9, z: -25.5, dx: -1, dz: 0, half: 8 });
      box(d.group, 130, 0.06, 10, m.asphalt, 5, 0, -25);
      box(d.group, 10, 0.06, 70, m.asphalt, -58, 0, 0);
      box(d.group, 120, 0.06, 10, m.asphalt, 0, 0, 38);
      box(d.group, 120, 0.06, 10, m.asphalt, 0, 0, -40);
      const f = part('fence', 'Fence');
      padFence(f.group, m, PAD, -25, 14, 'E');
      sideGate(f.group, m, anim, 69, -25, 10, 'Fire Safety Training Ground', 'E');
      ps.push(d, f);
      return ps;
    },
    stops: [
      { id: 'intro', title: 'Fire Safety & Disaster Training Ground', az: 100, el: 40, dist: 280, target: [0, 0, 0] },
      { id: 'station', part: 'station', title: 'The Fire Station', az: 150, el: 15, dist: 70, target: [-35, 4, 62] },
      { id: 'tower', part: 'station', title: 'The Drill Tower', az: 160, el: 15, dist: 50, target: [25, 10, 70] },
      { id: 'burn', part: 'burn', title: 'The Burn Building', az: 10, el: 15, dist: 50, target: [-40, 5, -8] },
      { id: 'lpg', part: 'burn', title: 'LPG Fire Prop', az: 10, el: 15, dist: 40, target: [30, 3, -8] },
      { id: 'car', part: 'burn', title: 'Car Fire Prop', az: 40, el: 18, dist: 25, target: [40, 1, 25] },
      { id: 'rubble', part: 'rubble', title: 'Collapse Rescue', az: 30, el: 25, dist: 50, target: [-30, 2, -70] },
      { id: 'maze', part: 'rubble', title: 'The Smoke Maze', az: 160, el: 20, dist: 30, target: [35, 1, -57] },
    ],
  }, o),
};
