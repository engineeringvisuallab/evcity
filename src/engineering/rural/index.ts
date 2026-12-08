import * as THREE from 'three';
import type { InfraPart, InfrastructureDef } from '../core/types';
import type { Mats } from '../core/materials';
import { AnimSet, every, flow, spin } from '../core/anim';
import { accessDrive, beam, box, col, createSite, cyl, cylH, frustum, padFence, part, person, rng, sideGate, signBoard, sphere, stairs } from '../core/kit';
import { pipe, V } from '../core/prims';
import { ruralVoice } from '../../i18n/voice/rural.en';

/**
 * Rural Engineering Demonstration Village (eng-rural). Pad 260 x 180 at world (-2845, -1205), yaw 0. Local x east, z south. Gate EAST at local z 60 -> end of R6-15.
 *  village road (herring-bone brick, HBB) z 60 from the gate west to x -120, with a box culvert over the irrigation canal (x 30)
 *  irrigation canal x 30 (N-S) fed by a low-lift pump at the pond (70, -55); paddy plots x -120..20, z -80..-20
 *  8 low-cost houses (tin roof, plinth raised above flood level) x -120..-20, z 20..50 + a homestead with a biogas plant
 *  deep tube well + overhead water tank + 4 tap stands;  hand tube wells;  solar home systems + a solar mini-grid (x 60..120, z 10..50)
 *  11 kV rural line with a pole-mounted transformer;  multipurpose cyclone / flood shelter on columns (90, -40) with ramps
 */
export const PAD = { minX: -130, maxX: 130, minZ: -90, maxZ: 90 };

function water(m: Mats, anim: AnimSet): InfraPart {
  const p = part('water', 'Canal + Tube Wells');
  const g = p.group;
  const wat = col(0x4f86a3, 0.15, 0, 0.85);
  // irrigation canal (earth banks) + box culvert under the village road + pond with a low-lift pump
  for (const s of [-1, 1]) frustum(g, 3, 170, 1, 170, 1, col(0x8d7a56, 1), 30 + s * 4, 0, 0);
  box(g, 5, 0.05, 170, wat, 30, 0.6, 0);
  box(g, 10, 1.4, 11, m.concrete, 30, 0, 60);
  for (const s of [-1, 1]) box(g, 0.3, 1.8, 11, m.concrete, 30 + s * 5, 0, 60);
  box(g, 40, 0.05, 26, wat, 70, 0.3, -60);
  frustum(g, 44, 30, 40, 26, 0.3, col(0x8d7a56, 1), 70, 0, -60);
  box(g, 1.6, 1, 1.2, col(0x2e7d32), 52, 0.3, -48);
  pipe(g, [V(55, 0.6, -55), V(52, 0.8, -48), V(34, 0.8, -48)], 0.12, col(0x1565c0));
  flow(anim, g, [V(30, 0.7, -48), V(30, 0.7, 80)], { color: 0x8ecae6, speed: 1.5, spacing: 3, size: 0.25 });
  // paddy plots: green / golden squares with low bunds, a farmer, a power tiller
  const r = rng(9);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) {
    const x = -105 + i * 32, z = -65 + k * 30;
    box(g, 30, 0.1, 28, col(r() < 0.6 ? 0x6fa84a : 0xc9a640, 1), x, 0, z);
    for (const s of [-1, 1]) { box(g, 30, 0.35, 0.6, col(0x8d7a56, 1), x, 0, z + s * 14); box(g, 0.6, 0.35, 28, col(0x8d7a56, 1), x + s * 15, 0, z); }
  }
  person(g, m, -70, 0.1, -60, col(0xfafafa), 0.5);
  const til = new THREE.Group();
  box(til, 1.2, 0.8, 0.8, col(0xc62828), 0, 0.4, 0);
  cylH(til, 0.4, 0.2, m.concreteDark, 0, 0.4, 0.5, 'z', 10);
  cylH(til, 0.4, 0.2, m.concreteDark, 0, 0.4, -0.5, 'z', 10);
  beam(til, V(-0.5, 0.8, 0), V(-1.6, 1.2, 0), 0.08, m.steel, true);
  g.add(til);
  til.userData.dynamic = true;
  every(anim, (t) => { const c = (t * 0.05) % 2; til.position.set(-40 + (c < 1 ? c : 2 - c) * 24, 0.1, -38); til.rotation.y = c < 1 ? Math.PI : 0; });
  // deep tube well (pump house) + overhead tank on 4 columns with a stair + tap stands
  box(g, 4, 2.6, 4, m.wall, -40, 0, 80);
  cyl(g, 4, 3.5, col(0x90a4ae), -55, 12, 75, 20);
  for (const [dx, dz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) box(g, 0.5, 12, 0.5, m.concrete, -55 + dx, 0, 75 + dz);
  stairs(g, m, -62, 0, 81, 12, 1.0, 0, m.steel);
  pipe(g, [V(-40, 2, 78), V(-52, 2, 78), V(-52, 12, 75)], 0.1, col(0x1565c0));
  for (const x of [-110, -85, -60, -35]) { box(g, 1.2, 0.2, 1.2, m.concrete, x, 0, 10); cyl(g, 0.06, 0.9, m.steel, x, 0.2, 10, 6); }
  // hand tube wells (No. 6 pump) at two homesteads
  for (const [x, z] of [[-95, 54], [-48, 54]]) { box(g, 1.4, 0.15, 1.4, m.concrete, x, 0, z); cyl(g, 0.07, 1.1, col(0x2e7d32), x, 0.15, z, 8); box(g, 0.7, 0.07, 0.07, col(0x2e7d32), x + 0.3, 1.2, z); }
  signBoard(g, m, 'Deep Tube Well + Overhead Tank', -48, 88, 12, 1, 2.2, Math.PI);
  return p;
}

function homes(m: Mats, anim: AnimSet): InfraPart {
  const p = part('homes', 'Low-Cost Houses');
  const g = p.group;
  const tin = col(0x9aa5ad, 0.4, 0.7), plinth = col(0xa1887f, 1), wall = col(0xd7c9a7, 1), bamboo = col(0xb89b5e, 1);
  // 8 houses on 0.9 m plinths (above the flood mark): brick / bamboo walls, gabled tin roofs, a solar panel each
  for (let i = 0; i < 8; i++) {
    const x = -115 + (i % 4) * 26, z = i < 4 ? 28 : 46;
    box(g, 9, 0.9, 7, plinth, x, 0, z);
    box(g, 8, 2.6, 6, i % 2 ? wall : bamboo, x, 0.9, z);
    box(g, 1, 1.9, 0.1, m.door, x, 0.9, z + 3.02);
    for (const s of [-1, 1]) { const r = box(g, 9, 0.08, 4.1, tin, x, 3.8, z + s * 1.6); r.rotation.x = s * 0.45; }
    const sp = box(g, 1.4, 0.05, 1, col(0x0d47a1, 0.3, 0.5), x + 2, 4.5, z - 1.3);
    sp.rotation.x = -0.45;
  }
  // homestead biogas plant: fixed-dome digester (half buried dome), inlet tank, outlet, gas pipe to the kitchen + cattle shed
  const dome = sphere(g, 2.6, m.concrete, -20, 0, 30);
  dome.scale.y = 0.55;
  box(g, 1.2, 0.8, 1.2, m.concrete, -24, 0, 30);
  box(g, 1.8, 0.6, 1.8, m.concrete, -16, 0, 30);
  pipe(g, [V(-20, 1.5, 30), V(-20, 1.5, 38), V(-14, 1.5, 38)], 0.04, m.yellow);
  box(g, 8, 0.2, 5, m.concrete, -10, 0, 40);
  box(g, 8.4, 0.1, 5.4, tin, -10, 3, 40);
  for (const [dx, dz] of [[-3.8, -2.4], [3.8, -2.4], [-3.8, 2.4], [3.8, 2.4]]) box(g, 0.15, 3, 0.15, bamboo, -10 + dx, 0, 40 + dz);
  for (let i = 0; i < 2; i++) {
    const cow = new THREE.Group();
    box(cow, 1.8, 0.8, 0.7, col(0xefebe9), 0, 0.8, 0);
    const head = box(cow, 0.5, 0.45, 0.4, col(0xefebe9), 1.05, 1.25, 0);
    for (const dx of [-0.6, 0.6]) for (const dz of [-0.22, 0.22]) box(cow, 0.15, 0.8, 0.15, col(0xd7ccc8), dx, 0, dz);
    cow.position.set(-12 + i * 3.4, 0.2, 40);
    g.add(cow);
    every(anim, (t) => { head.rotation.z = -0.3 + 0.2 * Math.sin(t * 0.8 + i); });
  }
  person(g, m, -100, 0.9, 32, col(0xe91e63), 0.2);
  person(g, m, -64, 0.9, 50, col(0xffc107), 2);
  // village road: herring-bone brick pavement from the gate to the houses, over the culvert
  box(g, 245, 0.12, 6, col(0xa0522d, 1), 2.5, 0, 60);
  for (let x = -118; x < 128; x += 2) box(g, 0.25, 0.02, 6, col(0x8d4a26, 1), x, 0.12, 60);
  signBoard(g, m, 'Low-Cost Flood-Safe Houses', -75, 14, 11, 1, 2.2, Math.PI);
  return p;
}

function power(m: Mats, anim: AnimSet): InfraPart {
  const p = part('power', 'Rural Power + Shelter');
  const g = p.group;
  // solar mini-grid: 4 rows of panels on frames, battery container, inverter; 11 kV line with poles and a pole-mounted transformer
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    const x = 66 + c * 9, z = 14 + r * 8;
    box(g, 0.15, 1.2, 0.15, m.steel, x, 0, z + 1);
    const pnl = box(g, 8, 0.06, 3.2, col(0x0d47a1, 0.2, 0.6), x, 1.5, z);
    pnl.rotation.x = -0.4;
  }
  box(g, 12, 2.6, 2.5, m.white, 95, 0, 48);
  signBoard(g, m, 'Solar Mini-Grid', 95, 52, 7, 1, 3.4, 0);
  for (let i = 0; i < 7; i++) {
    const x = 120 - i * 36, z = 72;
    cyl(g, 0.14, 10, col(0x9e9e9e), x, 0, z, 8);
    box(g, 2.4, 0.12, 0.12, m.steel, x, 9.4, z);
    for (const dx of [-1, 0, 1]) cyl(g, 0.06, 0.25, m.white, x + dx, 9.5, z, 6);
    if (i < 6) for (const dx of [-1, 0, 1]) { const wire = box(g, 36, 0.02, 0.02, m.concreteDark, x - 18 + dx * 0, 9.7, z + dx * 0.02); wire.position.x = x - 18; wire.position.z = z + dx * 0.4; }
  }
  box(g, 1.2, 1.4, 1, col(0x607d8b), 48.4, 7, 72.6);
  // multipurpose cyclone / flood shelter: raised on columns (ground floor open for cattle / boats), ramps, school in normal days
  const S = { x: 92, z: -40 };
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) box(g, 0.5, 3.5, 0.5, m.concrete, S.x - 12 + i * 8, 0, S.z - 6 + k * 6);
  box(g, 26, 0.35, 14, m.concrete, S.x, 3.5, S.z);
  box(g, 24, 3.2, 12, col(0xfff3e0), S.x, 3.85, S.z);
  box(g, 26, 0.35, 14, m.concrete, S.x, 7.05, S.z);
  box(g, 26, 0.35, 14, m.concrete, S.x, 10.6, S.z);
  box(g, 24, 3.2, 12, col(0xfff3e0), S.x, 7.4, S.z);
  for (let i = 0; i < 6; i++) box(g, 2, 1.2, 0.1, m.glass, S.x - 10 + i * 4, 5, S.z + 6.05);
  const ramp = box(g, 3, 0.3, 24, m.concrete, S.x + 16, 1.6, S.z + 13);
  ramp.rotation.x = 0.15;
  signBoard(g, m, 'Cyclone / Flood Shelter', S.x, S.z + 16, 10, 1, 2.2, 0);
  const flag = box(g, 1.6, 1, 0.04, col(0x006a4e), S.x - 11.2, 13.2, S.z);
  cyl(g, 0.05, 3.2, m.steel, S.x - 12, 10.95, S.z, 6);
  sphere(g, 0.25, m.red, S.x - 11.3, 13.7, S.z + 0.03).scale.z = 0.2;
  every(anim, (t) => { flag.rotation.y = Math.sin(t * 2) * 0.15; });
  void spin;
  return p;
}

const LABELS: [string, number, number, number][] = [
  ['Irrigation Canal', 30, 4, -20], ['Box Culvert', 30, 4, 60], ['Low-Lift Pump', 52, 4, -48], ['Paddy Fields', -60, 3, -50], ['Low-Cost Houses', -75, 7, 38],
  ['Biogas Plant', -20, 4, 30], ['Overhead Water Tank', -55, 18, 75], ['Solar Mini-Grid', 88, 5, 26], ['11 kV Rural Line', 30, 12, 72], ['Cyclone Shelter', 92, 14, -40],
];

export const ruralDef: InfrastructureDef = {
  id: 'rural',
  nameBn: 'Rural Engineering Village',
  category: 'civil',
  create: (o) => createSite({
    id: 'rural', nameBn: 'Rural Engineering Village', category: 'civil', pad: PAD, labels: LABELS, voice: ruralVoice, ground: 'lawn',
    parts: (m, anim, _s, opts) => {
      const ps = [water(m, anim), homes(m, anim), power(m, anim)];
      const d = part('drive', 'Access Drive');
      accessDrive(d.group, m, opts.groundY, { x: 130, z: 60, dx: 1, dz: 0, half: 4 }, { x: 226, z: 105, dx: -0.78, dz: -0.62, half: 16 });
      const f = part('fence', 'Fence');
      padFence(f.group, m, PAD, 60, 12, 'E');
      sideGate(f.group, m, anim, 129, 60, 8, 'Rural Engineering Village', 'E');
      ps.push(d, f);
      return ps;
    },
    stops: [
      { id: 'intro', title: 'Rural Engineering Village', az: 120, el: 38, dist: 300, target: [0, 0, 0] },
      { id: 'road', part: 'homes', title: 'Brick Road and Box Culvert', az: 90, el: 15, dist: 40, target: [30, 1, 60] },
      { id: 'canal', part: 'water', title: 'Irrigation Canal and Pump', az: 100, el: 25, dist: 70, target: [45, 1, -50] },
      { id: 'tubewell', part: 'water', title: 'Tube Wells and Water Tank', az: 160, el: 20, dist: 50, target: [-50, 6, 75] },
      { id: 'houses', part: 'homes', title: 'Low-Cost Flood-Safe Houses', az: 0, el: 25, dist: 80, target: [-75, 2, 38] },
      { id: 'biogas', part: 'homes', title: 'Homestead Biogas Plant', az: 30, el: 25, dist: 30, target: [-16, 1, 34] },
      { id: 'solar', part: 'power', title: 'Solar Home Systems and Mini-Grid', az: 160, el: 25, dist: 70, target: [88, 2, 26] },
      { id: 'shelter', part: 'power', title: 'Cyclone and Flood Shelter', az: 20, el: 20, dist: 60, target: [92, 5, -40] },
    ],
  }, o),
};
