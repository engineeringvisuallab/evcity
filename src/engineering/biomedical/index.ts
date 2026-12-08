import * as THREE from 'three';
import type { InfraPart, InfrastructureDef } from '../core/types';
import type { Mats } from '../core/materials';
import { AnimSet, every, plume, spin } from '../core/anim';
import { accessDrive, box, col, createSite, cyl, cylH, followLoop, padFence, part, person, sideGate, signBoard, sphere, treeRow, truck } from '../core/kit';
import { building, pipe, V } from '../core/prims';
import { biomedVoice } from '../../i18n/voice/biomed.en';

/**
 * Biomedical Engineering Centre (eng-biomed). Pad 300 x 200 at world (-1355, 420), yaw 0. Local x east, z south. Gate NORTH at local x 0 -> J1-W (world -1357.6, 190.2).
 *  teaching hospital x -60..60, z -70..-20 (6 floors, rooftop helipad, ambulance bay) + ambulances on a loop
 *  imaging block x 80..140, z -80..-30 (open side: MRI magnet + CT gantry);  medical oxygen plant x 90..140, z 10..60 (VIE tank, PSA skids)
 *  medical device R&D + clean room x -140..-70, z -80..-20;  prosthetics & rehab lab with a gait track x -140..-40, z 10..70;  medical waste autoclave (40, 60)
 */
export const PAD = { minX: -150, maxX: 150, minZ: -100, maxZ: 100 };

function hospital(m: Mats, anim: AnimSet): InfraPart {
  const p = part('hospital', 'Teaching Hospital');
  const g = p.group;
  building(g, m, { x: 0, z: -45, w: 120, d: 40, h: 24, floors: 6, door: 'N', wall: col(0xf1efe8) });
  for (let f = 0; f < 6; f++) box(g, 120.4, 0.5, 0.3, col(0x2e7d32), 0, f * 4 + 3.6, -24.8);
  // helipad on the roof: H in a circle, windsock
  cyl(g, 9, 0.3, col(0x555555), 0, 24.4, -45, 32);
  const ring = new THREE.Mesh(new THREE.RingGeometry(7.6, 8.2, 32), m.yellow);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 24.75, -45);
  g.add(ring);
  box(g, 0.8, 0.05, 6, m.white, -2, 24.72, -45); box(g, 0.8, 0.05, 6, m.white, 2, 24.72, -45); box(g, 4, 0.05, 0.8, m.white, 0, 24.72, -45);
  // red crescent / cross sign and the name
  box(g, 1.2, 4, 0.3, m.red, -50, 14, -65.2); box(g, 4, 1.2, 0.3, m.red, -50, 15.4, -65.2);
  signBoard(g, m, 'EVC Teaching Hospital', 0, -70, 14, 1.4, 3, Math.PI);
  // ambulance bay canopy (north side) + 2 ambulances on a loop through the bay
  box(g, 24, 0.4, 10, m.white, 30, 5, -70);
  for (const dx of [-11, 11]) cyl(g, 0.25, 5, m.steel, 30 + dx, 0, -74, 8);
  for (let i = 0; i < 2; i++) {
    const a = truck(m, m.white, m.white, 6);
    box(a, 4, 0.4, 2.55, m.red, -1.2, 1.6, 0);
    const lb = box(a, 1, 0.25, 1.2, new THREE.MeshStandardMaterial({ color: 0x1565c0 }), 1.6, 3.1, 0);
    every(anim, (t) => { (lb.material as THREE.MeshStandardMaterial).emissive.setHex(Math.floor(t * 4) % 2 ? 0x1565c0 : 0x000000); });
    g.add(a);
    followLoop(anim, a, [[-8, -85], [60, -85], [60, -72], [5, -72], [5, -85]], 5, 0.05, i * 70);
  }
  box(g, 120, 0.06, 10, m.asphalt, 0, 0, -86);
  box(g, 10, 0.06, 14, m.asphalt, 0, 0, -94);
  return p;
}

function imaging(m: Mats, anim: AnimSet): InfraPart {
  const p = part('imaging', 'Imaging Block');
  const g = p.group;
  building(g, m, { x: 110, z: -55, w: 56, d: 46, h: 7, open: 'S', door: 'N', wall: col(0xe3f2fd) });
  // MRI: white box with a bore (ring), patient table that slides in; RF shield (copper) wall behind
  box(g, 3.2, 3.2, 2.2, m.white, 98, 0.2, -52);
  const bore = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.15, 10, 24), col(0x90a4ae));
  bore.position.set(98, 1.8, -50.85);
  g.add(bore);
  const table = box(g, 0.8, 0.2, 3, col(0x90caf9), 98, 1.0, -48);
  every(anim, (t) => { table.position.z = -48 - (Math.sin(t * 0.25) + 1) * 1.2; });
  box(g, 10, 6.5, 0.2, col(0xb87333, 0.4, 0.8), 98, 0.2, -56);
  // CT: ring gantry that spins + table
  const gantry = new THREE.Group();
  const ct = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.35, 10, 28), m.white);
  gantry.add(ct);
  gantry.position.set(122, 1.9, -50);
  g.add(gantry);
  box(g, 2.8, 3.1, 0.7, m.white, 122, 0.2, -50.2);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 6, 24), col(0x1565c0));
  ring.position.set(122, 1.9, -49.8);
  g.add(ring);
  every(anim, (t) => { ring.rotation.z = t * 6; });
  box(g, 0.7, 0.9, 3.2, col(0x90caf9), 122, 0.2, -47);
  person(g, m, 104, 0.2, -46, col(0x4fc3f7), Math.PI);
  person(g, m, 127, 0.2, -46, col(0x4fc3f7), Math.PI);
  void spin;
  return p;
}

function oxygen(m: Mats, anim: AnimSet): InfraPart {
  const p = part('oxygen', 'Medical Oxygen Plant');
  const g = p.group;
  // VIE tank (vacuum insulated liquid oxygen, white vertical), vaporisers (finned, frosty), PSA generator skid, cylinder filling shed, pipe to the hospital
  cyl(g, 1.8, 14, m.white, 100, 0, 30, 20);
  for (let i = 0; i < 2; i++) for (let k = 0; k < 6; k++) box(g, 0.15, 5, 1.4, col(0xe8f1f5), 106 + i * 2.2, 0, 26 + k * 0.5).rotation.y = (k / 6) * Math.PI;
  plume(anim, g, 107, 4, 28, { count: 3, rise: 1.5, life: 2, size0: 0.6, size1: 1.4, windX: 0.3, windZ: 0, spread: 0.5, opacity: 0.4, color: 0xffffff });
  for (let i = 0; i < 2; i++) { cyl(g, 0.8, 4.5, col(0x1565c0), 118 + i * 2.2, 0, 22, 14); cyl(g, 0.8, 4.5, col(0x1565c0), 118 + i * 2.2, 0, 25, 14); }
  box(g, 6, 2.6, 3, col(0x37474f), 130, 0, 23);
  building(g, m, { x: 120, z: 46, w: 24, d: 12, h: 5, open: 'W' });
  for (let i = 0; i < 20; i++) cyl(g, 0.12, 1.5, col(0xffffff), 112 + (i % 10) * 0.4, 0.2, 43 + Math.floor(i / 10) * 0.4, 8);
  pipe(g, [V(100, 3, 30), V(60, 3, 30), V(60, 3, -20)], 0.08, col(0x2e7d32), m.concreteDark);
  signBoard(g, m, 'Medical Oxygen (LOX + PSA)', 112, 60, 10, 1, 2.2);
  return p;
}

function devices(m: Mats, anim: AnimSet): InfraPart {
  const p = part('devices', 'Device R&D + Rehab');
  const g = p.group;
  building(g, m, { x: -105, z: -50, w: 60, d: 46, h: 10, floors: 2, door: 'S', wall: col(0xede7f6) });
  box(g, 26, 3.2, 0.2, m.glass, -105, 1, -26.8);
  // through the window: clean bench, 3D printer, testing rig for heart valves (pulse) 
  box(g, 4, 1, 1.2, m.white, -112, 0.2, -30);
  box(g, 1.4, 1.6, 1.2, col(0x263238), -104, 0.2, -30);
  const valve = sphere(g, 0.35, m.red, -98, 1.4, -30);
  every(anim, (t) => { const s = 1 + 0.18 * Math.max(0, Math.sin(t * 7.5)); valve.scale.setScalar(s); });
  // rehab lab: open pavilion with a gait track, a walker with a prosthetic leg (walks to and fro) and parallel bars
  box(g, 90, 0.2, 50, col(0xd7ccc8), -95, 0, 40);
  box(g, 92, 0.5, 52, m.roof, -95, 5, 40);
  for (const x of [-138, -95, -52]) for (const z of [16, 64]) box(g, 0.4, 5, 0.4, m.concrete, x, 0, z);
  box(g, 60, 0.04, 1.6, col(0x42a5f5), -95, 0.21, 40);
  for (const dz of [-0.8, 0.8]) { box(g, 8, 0.06, 0.06, m.steel, -130, 1, 52 + dz); for (const x of [-134, -126]) box(g, 0.06, 1, 0.06, m.steel, x, 0, 52 + dz); }
  const walker = person(g, m, -120, 0.2, 40, col(0x7e57c2), Math.PI / 2);
  box(walker, 0.1, 0.5, 0.1, m.steel, 0.12, 0, 0.05);
  every(anim, (t) => { const c = (t * 0.06) % 2, f = c < 1; walker.position.x = -120 + (f ? c : 2 - c) * 50; walker.rotation.y = f ? Math.PI / 2 : -Math.PI / 2; walker.position.y = 0.2 + Math.abs(Math.sin(t * 5)) * 0.04; });
  person(g, m, -100, 0.2, 46, col(0x26a69a), 0);
  cylH(g, 0.35, 0.1, m.concreteDark, -84, 0.55, 36, 'x', 14);
  cylH(g, 0.35, 0.1, m.concreteDark, -84, 0.55, 37, 'x', 14);
  box(g, 0.6, 0.1, 0.8, col(0x455a64), -84, 0.7, 36.5);
  signBoard(g, m, 'Prosthetics & Rehabilitation Lab', -95, 70, 13, 1.1, 2.2);
  // medical waste autoclave (steam) + incinerator stack
  box(g, 14, 4, 8, col(0xb0bec5), 40, 0, 60);
  cylH(g, 1.4, 6, m.steel, 40, 2, 60, 'x', 16);
  plume(anim, g, 45, 4.2, 58, { count: 3, rise: 4, life: 2.5, size0: 0.6, size1: 1.8, windX: 1, windZ: 0, spread: 0.5, opacity: 0.4, color: 0xffffff });
  signBoard(g, m, 'Medical Waste Autoclave', 40, 66, 9, 1, 2.2);
  treeRow(g, m, -140, -92, -20, -92, 10, 21);
  treeRow(g, m, 20, -92, 140, -92, 10, 22);
  return p;
}

const LABELS: [string, number, number, number][] = [
  ['Teaching Hospital', 0, 28, -45], ['Helipad', 0, 27, -45], ['Ambulance Bay', 30, 8, -70], ['MRI', 98, 5, -52], ['CT Scanner', 122, 5, -50],
  ['Medical Oxygen Plant', 110, 17, 30], ['Device R&D Lab', -105, 13, -50], ['Rehab Lab + Gait Track', -95, 8, 40], ['Medical Waste Autoclave', 40, 7, 60],
];

export const biomedDef: InfrastructureDef = {
  id: 'biomed',
  nameBn: 'Biomedical Engineering Centre',
  category: 'electrical',
  create: (o) => createSite({
    id: 'biomed', nameBn: 'Biomedical Engineering Centre', category: 'electrical', pad: PAD, labels: LABELS, voice: biomedVoice,
    parts: (m, anim, _s, opts) => {
      const ps = [hospital(m, anim), imaging(m, anim), oxygen(m, anim), devices(m, anim)];
      const d = part('drive', 'Access Drive');
      accessDrive(d.group, m, opts.groundY, { x: 0, z: -100, dx: 0, dz: -1, half: 5 }, { x: -2.6, z: -229.8, dx: 0, dz: 1, half: 8 });
      const f = part('fence', 'Fence');
      padFence(f.group, m, PAD, 0, 14, 'N');
      sideGate(f.group, m, anim, 0, -99, 10, 'Biomedical Engineering Centre', 'N');
      ps.push(d, f);
      return ps;
    },
    stops: [
      { id: 'intro', title: 'Biomedical Engineering Centre', az: 200, el: 38, dist: 330, target: [0, 0, 0] },
      { id: 'hospital', part: 'hospital', title: 'Teaching Hospital', az: 190, el: 22, dist: 150, target: [0, 10, -45] },
      { id: 'helipad', part: 'hospital', title: 'Rooftop Helipad', az: 200, el: 40, dist: 60, target: [0, 24, -45] },
      { id: 'mri', part: 'imaging', title: 'The MRI Scanner', az: 0, el: 12, dist: 18, target: [98, 1.5, -51] },
      { id: 'ct', part: 'imaging', title: 'The CT Scanner', az: 0, el: 12, dist: 16, target: [122, 1.5, -49] },
      { id: 'oxygen', part: 'oxygen', title: 'Medical Oxygen Plant', az: 30, el: 20, dist: 60, target: [112, 4, 32] },
      { id: 'devices', part: 'devices', title: 'Medical Device R&D', az: 0, el: 15, dist: 50, target: [-105, 3, -30] },
      { id: 'rehab', part: 'devices', title: 'Prosthetics and Rehab Lab', az: 0, el: 25, dist: 80, target: [-95, 1, 40] },
      { id: 'waste', part: 'devices', title: 'Medical Waste Autoclave', az: 10, el: 20, dist: 35, target: [40, 2, 60] },
    ],
  }, o),
};
