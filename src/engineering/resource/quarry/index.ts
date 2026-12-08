import * as THREE from 'three';
import type { InfraPart, InfrastructureDef } from '../../core/types';
import type { Mats } from '../../core/materials';
import { AnimSet, every, flow, plume, rain, spin } from '../../core/anim';
import { accessDrive, beam, box, col, createSite, cyl, cylH, followLoop, frustum, padFence, part, person, sideGate, signBoard, truck } from '../../core/kit';
import { building, V } from '../../core/prims';
import { quarryVoice } from '../../../i18n/voice/quarry.en';

/**
 * Open-pit stone quarry (eng-mining). Pad 220 x 180 at world (-3230, -480), cut DOWN into the hillside (floor ~28 m, the ground climbs to ~105 m in the west),
 * so the graded skirt on the west / north / south is the real quarry face. Local x east, z south. Gate EAST at local z -70 (world z -550), in line with the
 * area's east gate and the Mine Fuel Load Terminal.
 *  benches x -110..-62: three 10 m benches with 8 m berms + a 10 % haul ramp, drill rig on the top bench, blast pattern
 *  pit floor: excavator (boom swings) loading 3 dump trucks that run to the primary crusher (0, -40)
 *  processing: jaw crusher on a tip platform -> conveyor -> vibrating screen -> 3 product stockpiles (40/20/10 mm) x 30..95, z 10..60
 *  services: weighbridge + office (85, -70), workshop (60, -78), settling pond + dewatering pump (-30, 60), explosive magazine with an earth bund (-90, 72)
 */
export const PAD = { minX: -110, maxX: 110, minZ: -90, maxZ: 90 };
const rock = col(0x8f8577, 1), rockD = col(0x6f675c, 1);

function benches(m: Mats, anim: AnimSet): InfraPart {
  const p = part('benches', 'Quarry Benches');
  const g = p.group;
  // bench walls rise from the pit floor against the cut face: each lift 10 m high, face angle ~75 deg, berm 8 m
  for (let k = 0; k < 3; k++) {
    const w = 48 - k * 16;
    frustum(g, w, 176, w - 2.6, 176, 10, k % 2 ? rock : rockD, -110 + w / 2, k * 10, 0);
  }
  // haul ramps: one per bench, cut along the face (z), each climbing 10 m over 80 m (12.5 %), switching back at the ends
  for (let k = 0; k < 3; k++) {
    const w = 48 - k * 16, x = -110 + w + 4.5;
    const r = box(g, 9, 0.5, 81, col(0x9c8f7c, 1), x, 0, 0);
    const up = k % 2 === 0 ? 1 : -1; // k even: low end at z +80, high end at z 0
    r.rotation.x = up * Math.atan2(10, 80);
    r.position.set(x, k * 10 + 5 - 0.25, up * 40);
  }
  // drill rig on the top bench + a blast-hole pattern (5 x 4 holes) and a blast warning flag
  const rig = new THREE.Group();
  box(rig, 3, 1.5, 6, m.yellow, 0, 0.6, 0);
  for (const dx of [-1.2, 1.2]) box(rig, 0.6, 0.8, 6.4, m.casing, dx, 0, 0);
  box(rig, 0.6, 12, 0.6, m.yellow, 0, 2, -2.6);
  box(rig, 2, 1.6, 1.8, m.glass, 0, 2.1, 1.6);
  rig.position.set(-102, 30, -20);
  g.add(rig);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) cyl(g, 0.12, 0.05, m.concreteDark, -106 + i * 3, 30.02, -5 + k * 3.5, 8);
  cyl(g, 0.05, 3, m.steel, -96, 30, 12, 6);
  box(g, 1.2, 0.8, 0.04, m.red, -95.4, 32.2, 12);
  plume(anim, g, -102, 30.5, -22.6, { count: 4, rise: 4, life: 2, size0: 0.6, size1: 2, windX: 1.5, windZ: 0, spread: 0.6, opacity: 0.45, color: 0xc8b89a });
  // excavator at the toe of the lowest bench: tracks, house, boom + stick + bucket that swing between the face and the truck
  const ex = new THREE.Group();
  for (const dz of [-1.8, 1.8]) box(ex, 6, 1.2, 1, m.casing, 0, 0, dz);
  const house = new THREE.Group();
  box(house, 4.5, 2.2, 3.6, m.yellow, -0.8, 1.2, 0);
  box(house, 1.6, 1.8, 1.4, m.glass, 1.4, 1.6, -1);
  const boom = new THREE.Group();
  boom.position.set(1.4, 2.6, 0.6);
  box(boom, 7, 0.7, 0.7, m.yellow, 3.5, -0.35, 0).rotation.z = 0;
  const stick = new THREE.Group();
  stick.position.set(7, 0, 0);
  box(stick, 0.6, 5, 0.6, m.yellow, 0, -5, 0);
  box(stick, 1.6, 1.3, 1.8, m.steel, 0.4, -6.2, 0);
  boom.add(stick);
  house.add(boom);
  ex.add(house);
  ex.position.set(-52, 0, -10);
  g.add(ex);
  every(anim, (t) => {
    const c = (t % 16) / 16;
    house.rotation.y = c < 0.4 ? Math.PI : c < 0.55 ? Math.PI * (1 - (c - 0.4) / 0.15 * 0.5) : c < 0.85 ? Math.PI / 2 : Math.PI / 2 + ((c - 0.85) / 0.15) * (Math.PI / 2);
    boom.rotation.z = c < 0.4 ? -0.35 + Math.sin(c * 15) * 0.1 : 0.25;
    stick.rotation.z = c < 0.4 ? -0.3 : 0.2;
  });
  person(g, m, -40, 0, 8, col(0xff6f00), 1, m.white);
  return p;
}

function processing(m: Mats, anim: AnimSet): InfraPart {
  const p = part('process', 'Crushing + Screening');
  const g = p.group;
  // tip platform (retaining wall + ramp), jaw crusher, hopper
  box(g, 16, 6, 14, m.concrete, 0, 0, -40);
  const r = box(g, 30, 0.4, 8, col(0x9c8f7c, 1), -22, 0, -40);
  r.rotation.z = 0.2; // ramp up to the tip platform (6 m over 30 m)
  r.position.y = 3;
  frustum(g, 7, 7, 3, 3, 3, m.steel, 0, 6, -40).rotation.x = Math.PI;
  box(g, 4, 3, 4, m.motor, 0, 2.6, -30);
  const fly = cylH(g, 1.3, 0.4, m.steel, 2.4, 4, -30, 'x', 16);
  spin(anim, fly, 'x', 5);
  // conveyor to the screen, screen (tilted, shakes), 3 radial conveyors to the stockpiles
  const a = V(0, 2, -27), b = V(40, 12, 0);
  beam(g, a, b, 1.4, col(0x9e9e9e));
  flow(anim, g, [V(0, 2.8, -27), V(40, 12.8, 0)], { color: 0x8f8577, speed: 2.5, spacing: 1.5, size: 0.35 });
  for (const [dx, dz] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) box(g, 0.5, 10, 0.5, m.steel, 44 + dx, 0, 2 + dz);
  const scr = box(g, 8, 1.4, 5, m.yellow, 44, 10, 2);
  every(anim, (t) => { scr.position.y = 10.7 + Math.sin(t * 40) * 0.05; scr.rotation.z = -0.15; });
  const piles: [number, number, THREE.Material][] = [[45, 40, rockD], [70, 40, rock], [92, 20, col(0xa59c8e, 1)]];
  for (const [x, z, mt] of piles) {
    frustum(g, 22, 22, 1, 1, 10, mt, x, 0, z);
    const top = V(x, 11, z), base = V(44, 10, 4);
    beam(g, base, top, 1.1, col(0x9e9e9e));
    flow(anim, g, [V(44, 10.8, 4), V(x, 11.8, z)], { color: 0x8f8577, speed: 2.5, spacing: 1.8, size: 0.3 });
  }
  for (const [x, z, t] of [[45, 54, '40 mm'], [70, 54, '20 mm'], [92, 34, '10 mm']] as const) signBoard(g, m, t, x, z, 3, 0.8, 1.4);
  // water cannon for dust
  cyl(g, 0.3, 3, m.steel, 20, 0, -5, 8);
  rain(anim, g, 26, -5, 4, 5, 0.3, 40, 0xcfe8f5, 6);
  // wheel loader at the 20 mm pile
  const wl = new THREE.Group();
  box(wl, 5, 1.6, 2.4, m.yellow, 0, 0.9, 0);
  box(wl, 1.6, 1.6, 2, m.glass, -1, 2.4, 0);
  box(wl, 0.8, 1.2, 3, m.steel, 3, 0.5, 0);
  for (const dx of [-1.6, 1.6]) for (const dz of [-1.3, 1.3]) cylH(wl, 0.8, 0.6, m.concreteDark, dx, 0.8, dz, 'z', 12);
  wl.userData.dynamic = true;
  g.add(wl);
  every(anim, (t) => { const c = (t * 0.1) % 2; wl.position.set(70, 0, 22 + (c < 1 ? c : 2 - c) * 6); wl.rotation.y = Math.PI / 2; });
  // dump trucks: excavator -> crusher tip -> back
  for (let i = 0; i < 3; i++) {
    const dt = truck(m, m.yellow, m.yellow, 9);
    dt.scale.set(1.2, 1.2, 1.2);
    g.add(dt);
    followLoop(anim, dt, [[-44, -12], [-44, -30], [-26, -40], [-8, -40], [-8, -46], [-30, -50], [-48, -36], [-48, -10]], 4.5, 0.05, i * 45);
  }
  return p;
}

function services(m: Mats, anim: AnimSet): InfraPart {
  const p = part('services', 'Quarry Services');
  const g = p.group;
  building(g, m, { x: 85, z: -78, w: 18, d: 8, h: 6, floors: 2, door: 'S' });
  box(g, 3.6, 0.3, 16, m.steel, 92, 0, -60);
  box(g, 3, 2.6, 3, m.wall, 98, 0, -60);
  building(g, m, { x: 55, z: -78, w: 28, d: 14, h: 9, open: 'S', wall: col(0x90a4ae) });
  const st = truck(m, m.red, col(0x777777), 10);
  g.add(st);
  followLoop(anim, st, [[108, -66], [92, -66], [80, 12], [80, 30], [76, 30], [76, 12], [88, -74], [108, -74]], 5, 0.05);
  // settling pond + dewatering pump on the pit floor
  frustum(g, 30, 20, 27, 17, 0.6, col(0x8d7a56, 1), -30, 0, 60);
  box(g, 26, 0.05, 16, col(0x8a9a7e, 0.2, 0, 0.88), -30, 0.62, 60);
  box(g, 2, 1.2, 1.4, col(0x2e7d32), -14, 0, 60);
  // explosive magazine: small strong-room behind a tall earth bund, red flag
  box(g, 6, 3, 5, m.concrete, -90, 0, 72);
  for (const [w, d, x, z] of [[16, 3, -90, 62], [16, 3, -90, 82], [3, 20, -100, 72]] as const) frustum(g, w, d + 6, w, d, 4, col(0x8d7a56, 1), x, 0, z);
  cyl(g, 0.05, 6, m.steel, -84, 0, 66, 6);
  box(g, 1.4, 0.9, 0.04, m.red, -83.3, 5, 66);
  signBoard(g, m, 'DANGER: Explosives', -80, 70, 7, 1, 2.2, Math.PI / 2);
  box(g, 200, 0.06, 9, col(0x9c8f7c, 1), 10, 0, -66);
  return p;
}

const LABELS: [string, number, number, number][] = [
  ['Quarry Benches', -95, 34, 0], ['Drill Rig', -102, 46, -20], ['Excavator', -52, 12, -10], ['Primary Crusher', 0, 12, -40], ['Vibrating Screen', 44, 16, 2],
  ['Stockpiles', 70, 14, 40], ['Weighbridge', 92, 5, -60], ['Settling Pond', -30, 4, 60], ['Explosive Magazine', -90, 9, 72],
];

export const quarryDef: InfrastructureDef = {
  id: 'quarry',
  nameBn: 'Open-Pit Stone Quarry',
  category: 'materials',
  create: (o) => createSite({
    id: 'quarry', nameBn: 'Open-Pit Stone Quarry', category: 'materials', pad: PAD, labels: LABELS, voice: quarryVoice, ground: 'gravel',
    parts: (m, anim, _s, opts) => {
      const ps = [benches(m, anim), processing(m, anim), services(m, anim)];
      const d = part('drive', 'Access Drive');
      accessDrive(d.group, m, opts.groundY, { x: 110, z: -70, dx: 1, dz: 0, half: 5 }, { x: 150, z: -70, dx: -1, dz: 0, half: 5 }, false);
      const f = part('fence', 'Fence');
      padFence(f.group, m, PAD, -70, 14, 'E');
      sideGate(f.group, m, anim, 109, -70, 10, 'Open-Pit Stone Quarry', 'E');
      ps.push(d, f);
      return ps;
    },
    stops: [
      { id: 'intro', title: 'Open-Pit Stone Quarry', az: 90, el: 40, dist: 300, target: [0, 0, 0] },
      { id: 'benches', part: 'benches', title: 'Benches and the Quarry Face', az: 90, el: 20, dist: 110, target: [-90, 15, 0] },
      { id: 'drill', part: 'benches', title: 'Drilling and Blasting', az: 100, el: 25, dist: 50, target: [-102, 31, -10] },
      { id: 'dig', part: 'benches', title: 'Excavator and Dump Trucks', az: 110, el: 20, dist: 50, target: [-48, 3, -20] },
      { id: 'crusher', part: 'process', title: 'The Primary Crusher', az: 150, el: 20, dist: 45, target: [0, 5, -38] },
      { id: 'screen', part: 'process', title: 'Screen and Stockpiles', az: 20, el: 25, dist: 90, target: [60, 6, 25] },
      { id: 'pond', part: 'services', title: 'Settling Pond and Dust Control', az: 20, el: 25, dist: 50, target: [-25, 1, 55] },
      { id: 'magazine', part: 'services', title: 'Explosive Magazine', az: 60, el: 25, dist: 40, target: [-90, 2, 72] },
    ],
  }, o),
};
