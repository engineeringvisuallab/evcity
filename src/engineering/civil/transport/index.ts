import * as THREE from 'three';
import type { InfraPart, InfrastructureDef } from '../../core/types';
import type { Mats } from '../../core/materials';
import { AnimSet, every, plume, spin } from '../../core/anim';
import { accessDrive, box, col, createSite, cyl, cylH, followLoop, frustum, gate, lampsAlong, padFence, part, person, signBoard, sphere, treeRow, truck } from '../../core/kit';
import { building, pipe, V } from '../../core/prims';
import { buildPrototype } from '../../../protokit';
import { transportVoice } from '../../../i18n/voice/transport.en';

/**
 * Highway & Traffic Engineering Centre (eng-transport). Pad 300 x 200 m at world (2680, 1880), yaw 0. Local: x east, z south.
 *  gate (120, 100) on the south edge -> entry road x 120 (toll + weigh-in-motion at z 62) -> spine road z 20 (x -140..120) -> plant loading bay (z -28)
 *  signalised 4-way junction (40, 20) with a N-S road x 40;  roundabout (-80, 20) R 16
 *  traffic management centre (72, 66);  pavement + accelerated pavement test track x -140..-20, z -88..-32
 *  asphalt mixing plant x 60..140, z -88..-30;  interchange scale-model yard (Bogura structures kit, about 1:35, heights x4) x -140..-20, z 42..92;  road materials lab (-5, 70)
 *  access drive: gate -> north end of R4-22 (world 2836, 2100 = local 156, 220)
 */
export const PAD = { minX: -150, maxX: 150, minZ: -100, maxZ: 100 };
const GATE_X = 120;

function car(m: Mats, c: number): THREE.Group {
  const g = new THREE.Group();
  box(g, 4.2, 0.8, 1.8, col(c, 0.4, 0.3), 0, 0.35, 0);
  box(g, 2.2, 0.6, 1.6, m.glass, -0.2, 1.15, 0);
  for (const dx of [-1.3, 1.3]) for (const dz of [-0.85, 0.85]) cylH(g, 0.34, 0.25, m.concreteDark, dx, 0.34, dz, 'z', 10);
  g.clear(); // no decorative vehicles (user)
  return g;
}

function roads(m: Mats, anim: AnimSet): InfraPart {
  const p = part('roads', 'Test Roads');
  const g = p.group;
  const lane = (x0: number, z0: number, x1: number, z1: number, w: number): void => {
    box(g, Math.abs(x1 - x0) || w, 0.06, Math.abs(z1 - z0) || w, m.asphalt, (x0 + x1) / 2, 0, (z0 + z1) / 2);
    const len = Math.hypot(x1 - x0, z1 - z0), along = Math.abs(x1 - x0) > 0.1;
    for (let s = 3; s < len - 3; s += 8) box(g, along ? 3 : 0.18, 0.02, along ? 0.18 : 3, m.white, along ? Math.min(x0, x1) + s : x0, 0.07, along ? z0 : Math.min(z0, z1) + s);
  };
  lane(GATE_X, 100, GATE_X, -28, 12); // entry road (ends at the asphalt plant loading bay)
  lane(-140, 20, GATE_X, 20, 10); // spine
  lane(40, -88, 40, 92, 10); // N-S road through the junction
  // roundabout: ring + central island with a landscaped mound
  const ring = new THREE.Mesh(new THREE.RingGeometry(10, 18, 40), m.asphalt);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(-80, 0.08, 20);
  g.add(ring);
  const isl = cyl(g, 10, 0.4, m.lawn, -80, 0, 20, 32);
  isl.name = 'island';
  sphere(g, 2.2, m.foliage, -80, 2.6, 20);
  cyl(g, 0.25, 2.4, m.trunk, -80, 0.3, 20, 6);
  lane(-80, -46, -80, 2, 10); // roundabout north leg: access to the pavement test track (the south side is the model yard)
  // signalised junction: stop lines, zebra crossings, 4 signal masts; the heads cycle green -> amber -> red (N-S and E-W opposite)
  for (const [dx, dz] of [[0, -9], [0, 9], [-9, 0], [9, 0]] as const)
    for (let k = -4; k <= 4; k += 1.2) box(g, dz ? 0.7 : 3, 0.02, dz ? 3 : 0.7, m.white, 40 + dx + (dz ? k : 0), 0.08, 20 + dz + (dx ? k : 0));
  const heads: { r: THREE.Mesh; a: THREE.Mesh; gr: THREE.Mesh; ns: boolean }[] = [];
  const lampMat = (c: number): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: 0x222222, emissive: c, emissiveIntensity: 0 });
  for (const [x, z, ns] of [[46, 28, true], [34, 12, true], [48, 12, false], [32, 28, false]] as const) {
    cyl(g, 0.12, 5, m.steel, x, 0, z, 8);
    box(g, 0.5, 1.5, 0.4, col(0x222222), x, 4.2, z);
    const r = sphere(g, 0.16, lampMat(0xff2020), x, 5.4, z + 0.22);
    const a = sphere(g, 0.16, lampMat(0xffb000), x, 4.95, z + 0.22);
    const gr = sphere(g, 0.16, lampMat(0x20ff40), x, 4.5, z + 0.22);
    heads.push({ r, a, gr, ns });
  }
  every(anim, (t) => {
    const c = t % 40; // 0..17 NS green, 17..20 amber, 20..37 EW green, 37..40 amber
    for (const h of heads) {
      const ph = h.ns ? c : (c + 20) % 40;
      const st = ph < 17 ? 'g' : ph < 20 ? 'a' : 'r';
      (h.r.material as THREE.MeshStandardMaterial).emissiveIntensity = st === 'r' ? 2 : 0;
      (h.a.material as THREE.MeshStandardMaterial).emissiveIntensity = st === 'a' ? 2 : 0;
      (h.gr.material as THREE.MeshStandardMaterial).emissiveIntensity = st === 'g' ? 2 : 0;
    }
  });
  // cars: one loop round the spine / roundabout / N-S road, one round the roundabout only
  const loopA: [number, number][] = [[GATE_X - 3, 17.5], [-62, 17.5], [-68, 8], [-80, 4], [-92, 8], [-96, 20], [-92, 32], [-80, 36], [-68, 32], [-62, 22.5], [37.5, 22.5], [37.5, 80], [42.5, 80], [42.5, -80], [37.5, -80], [37.5, 17.5]];
  const cols = [0xd32f2f, 0x1976d2, 0xfbc02d, 0xeeeeee, 0x388e3c, 0x5d4037];
  for (let i = 0; i < 6; i++) { const c = car(m, cols[i]); g.add(c); followLoop(anim, c, loopA, 8, 0.05, i * 70); }
  const loopB: [number, number][] = [];
  for (let i = 0; i < 24; i++) { const a = (-i / 24) * Math.PI * 2; loopB.push([-80 + Math.cos(a) * 14, 20 + Math.sin(a) * 14]); }
  for (let i = 0; i < 3; i++) { const c = car(m, cols[(i + 3) % 6]); g.add(c); followLoop(anim, c, loopB, 6, 0.08, i * 29); }
  lampsAlong(g, m, -135, 27, 110, 27, 30, -1);
  lampsAlong(g, m, GATE_X + 8, 90, GATE_X + 8, -80, 30, -1);
  return p;
}

function tollAndTmc(m: Mats, anim: AnimSet): InfraPart {
  const p = part('tmc', 'Traffic Management Centre');
  const g = p.group;
  // toll plaza demo: 3 booths + canopy, weigh-in-motion strip before it
  box(g, 22, 0.6, 8, m.concrete, GATE_X, 6.4, 62).name = 'canopy';
  for (const dx of [-8, 0, 8]) {
    box(g, 2, 2.6, 3, m.wall, GATE_X + dx, 0, 62);
    box(g, 2.1, 0.5, 3.1, m.yellow, GATE_X + dx, 2.6, 62);
    cyl(g, 0.25, 6.4, m.steel, GATE_X + dx, 0, 59);
  }
  for (let i = 0; i < 3; i++) box(g, 3.2, 0.04, 0.6, col(0x444444, 0.3, 0.8), GATE_X - 4 + i * 4, 0.08, 74);
  signBoard(g, m, 'Weigh-in-Motion', GATE_X + 9, 76, 7, 1, 2.8, -Math.PI / 2);
  // traffic management centre: 3 floors, glass curtain wall, rooftop mast with cameras; video wall inside the open ground floor
  building(g, m, { x: 72, z: 66, w: 36, d: 18, h: 12, floors: 3, door: 'N' });
  box(g, 36.2, 7.6, 0.15, m.glass, 72, 3.8, 75.1);
  cyl(g, 0.3, 14, m.steel, 84, 12.4, 64, 8);
  for (const a of [0, 2.1, 4.2]) { const c = box(g, 0.6, 0.4, 0.9, m.white, 84 + Math.cos(a) * 0.7, 25, 64 + Math.sin(a) * 0.7); c.rotation.y = a; }
  const wall = box(g, 12, 3.2, 0.2, new THREE.MeshStandardMaterial({ color: 0x0b2440, emissive: 0x1d5fa8, emissiveIntensity: 0.8 }), 72, 0.6, 58.2);
  wall.name = 'videowall';
  // CCTV poles along the spine
  for (const x of [-120, -40, 10, 90]) { cyl(g, 0.15, 9, m.steel, x, 0, 30, 8); box(g, 0.4, 0.4, 1, m.white, x, 8.6, 29.4); }
  // variable message sign gantry over the spine
  for (const z of [11, 29]) cyl(g, 0.3, 7, m.steel, 0, 0, z, 10);
  box(g, 0.6, 0.6, 19, m.steel, 0, 7, 20);
  const vms = box(g, 0.3, 1.6, 8, new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffa000, emissiveIntensity: 0.6 }), 0.4, 5.3, 20);
  every(anim, (t) => { (vms.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.4 + 0.3 * (Math.floor(t / 3) % 2); });
  person(g, m, 70, 0, 77, m.yellow, 0);
  return p;
}

function pavement(m: Mats, anim: AnimSet): InfraPart {
  const p = part('pavement', 'Pavement Test Track');
  const g = p.group;
  // 3 test lanes (asphalt / concrete / interlocking blocks), each 90 m
  const lanes: [THREE.Material, number][] = [[m.asphalt, -78], [m.concrete, -66], [col(0x9c6b4a), -54]];
  for (const [mat, z] of lanes) {
    box(g, 100, 0.08, 9, mat, -80, 0, z);
    for (let x = -126; x < -36; x += 15) box(g, 0.15, 0.02, 9, m.white, x, 0.09, z);
  }
  // cut-away block showing the layers: subgrade, granular subbase, base, binder course, wearing course (each its own colour), with a sign
  const L: [number, number][] = [[0x8a6d4a, 0.6], [0xb9a58a, 0.3], [0x8f8a80, 0.25], [0x4a4a4a, 0.08], [0x2b2b2b, 0.05]];
  let y = 0;
  for (const [c, h] of L) { box(g, 6 - y * 2, h, 4, col(c, 1), -138 + y, y, -42); y += h; }
  signBoard(g, m, 'Pavement Layers', -137, -38.5, 6, 0.9, 2.2);
  // accelerated pavement testing machine (Heavy Vehicle Simulator): long steel frame over lane 1 with a loaded wheel that runs to and fro
  const fr = new THREE.Group();
  for (const dx of [-12, 12]) for (const dz of [-3, 3]) box(fr, 0.6, 4.5, 0.6, m.yellow, dx, 0, dz);
  for (const dz of [-3, 3]) box(fr, 25, 0.9, 0.6, m.yellow, 0, 4.5, dz);
  box(fr, 4, 2, 6.6, m.yellow, -12, 4.5, 0);
  box(fr, 3, 2.4, 3, m.casing, 12, 0, 4.6);
  const carriage = new THREE.Group();
  box(carriage, 2, 1.4, 2.4, m.steel, 0, 1.6, 0);
  const wheel = cylH(carriage, 0.55, 0.6, m.concreteDark, 0, 0.55, 0, 'z', 16);
  fr.add(carriage);
  fr.position.set(-80, 0, -78);
  g.add(fr);
  every(anim, (t) => { const s = Math.sin(t * 0.9); carriage.position.x = s * 9; wheel.rotation.z = -Math.cos(t * 0.9) * 9 / 0.55; });
  signBoard(g, m, 'Accelerated Pavement Testing', -80, -71, 11, 1, 2.6);
  // falling weight deflectometer trailer + van on lane 2
  const van = truck(m, m.white, m.white, 6);
  van.position.set(-104, 0, -66);
  g.add(van);
  box(g, 3, 1, 1.6, m.yellow, -110, 0.3, -66);
  // field lab container with a technician
  box(g, 12, 2.9, 2.5, m.white, -60, 0, -40);
  person(g, m, -54, 0, -42, m.yellow, Math.PI);
  return p;
}

function asphaltPlant(m: Mats, anim: AnimSet): InfraPart {
  const p = part('asphalt', 'Asphalt Mixing Plant');
  const g = p.group;
  // 5 cold-feed bins on legs with a collecting belt below
  for (let i = 0; i < 5; i++) {
    const x = 68 + i * 6;
    frustum(g, 5, 5, 2, 2, 3, m.yellow, x, 3, -80).rotation.x = Math.PI;
    for (const dx of [-2, 2]) box(g, 0.3, 3, 0.3, m.steel, x + dx, 0, -80);
    frustum(g, 4.6, 4.6, 0.5, 0.5, 2.4, [col(0x8f8a80), col(0xa8a193), col(0x6f6a62), col(0xb7a98f), col(0x958c7c)][i], x, 6.1, -80).rotation.x = 0;
  }
  box(g, 34, 0.4, 1.2, m.concreteDark, 80, 1.2, -76);
  // inclined belt to the drum, drum dryer (rotating), burner, baghouse with stack, elevator, hot-mix silos, bitumen tanks
  const a = V(96, 1.6, -76), b = V(104, 5, -66);
  const bl = box(g, 1.2, 0.3, a.distanceTo(b), m.concreteDark, 0, 0, 0);
  bl.position.copy(a).add(b).multiplyScalar(0.5);
  bl.lookAt(b);
  const drum = cylH(g, 1.6, 12, col(0x9e9e9e, 0.5, 0.5), 110, 5, -62, 'x', 20);
  spin(anim, drum, 'x', 0.8);
  for (const dx of [-4, 4]) box(g, 1, 3.4, 3, m.steel, 110 + dx, 0, -62);
  box(g, 2, 2, 2.4, m.red, 117, 4, -62);
  building(g, m, { x: 126, z: -76, w: 10, d: 8, h: 9, wall: col(0x9aa3a8) });
  cyl(g, 0.8, 22, m.steel, 133, 0, -80, 14);
  plume(anim, g, 133, 22.5, -80, { count: 5, rise: 9, life: 4, size0: 1, size1: 3, windX: 3, windZ: 0, spread: 1, opacity: 0.35, color: 0xdddddd });
  box(g, 2, 20, 2, m.steel, 112, 0, -52);
  for (const dx of [0, 5]) { cyl(g, 2, 6, m.steel, 118 + dx, 7, -48, 16); frustum(g, 4, 4, 0.8, 0.8, 2, m.steel, 118 + dx, 5, -48).rotation.x = Math.PI; for (const sx of [-1.6, 1.6]) box(g, 0.3, 7, 0.3, m.steel, 118 + dx + sx, 0, -48); }
  for (const dz of [-40, -34]) cylH(g, 2, 9, col(0x222222, 0.4, 0.2), 74, 2.2, dz, 'x', 18);
  pipe(g, [V(79, 2.2, -37), V(105, 2.2, -37), V(105, 5, -56)], 0.15, m.pipe.chemical, m.concreteDark);
  // aggregate stockpiles, wheel loader, tipper loading under the silos
  for (const [x, z, c] of [[70, -58, 0x8f8a80], [80, -58, 0xa8a193], [90, -50, 0x6f6a62]] as const) frustum(g, 9, 8, 1, 1, 4, col(c, 1), x, 0, z);
  const tip = truck(m, m.red, col(0x777777), 8);
  tip.position.set(120.5, 0, -40);
  tip.rotation.y = Math.PI / 2;
  g.add(tip);
  signBoard(g, m, 'Asphalt Mixing Plant', 100, -30, 9, 1.1, 2.6);
  return p;
}

function modelYard(m: Mats): InfraPart {
  const p = part('models', 'Interchange Model Yard');
  const g = p.group;
  // scale models of 3 Bogura-kit interchanges (cloverleaf, diamond, 4-level stack) on plinths, each fitted into 34 m
  const ids: [string, string, number][] = [['interchange-01', 'Cloverleaf model', -120], ['interchange-02', 'Diamond model', -80], ['interchange-05', 'Stack model', -40]];
  for (const [id, name, x] of ids) {
    box(g, 36, 0.8, 36, m.concrete, x, 0, 66);
    const mdl = buildPrototype(id);
    const bb = new THREE.Box3().setFromObject(mdl);
    const sz = bb.getSize(new THREE.Vector3());
    const s = 34 / Math.max(sz.x, sz.z);
    const sy = s * 4; // heights x4 so the levels read at model scale
    mdl.scale.set(s, sy, s);
    mdl.position.set(x - (bb.min.x + sz.x / 2) * s, 0.8 - bb.min.y * sy, 66 - (bb.min.z + sz.z / 2) * s);
    mdl.name = 'model-' + id;
    g.add(mdl);
    signBoard(g, m, name, x, 86, 9, 1, 1.8);
  }
  // road materials lab
  building(g, m, { x: -2, z: 72, w: 22, d: 14, h: 6, door: 'N' });
  signBoard(g, m, 'Road Materials Lab', -2, 64, 8, 1, 7.4);
  treeRow(g, m, -140, 96, 100, 96, 10, 7);
  return p;
}

function drive(m: Mats, groundY: (x: number, z: number) => number): InfraPart {
  const p = part('drive', 'Access Drive');
  accessDrive(p.group, m, groundY, { x: GATE_X, z: 100, dx: 0, dz: 1, half: 6 }, { x: 156, z: 220, dx: 0, dz: -1, half: 11.5 });
  return p;
}

const LABELS: [string, number, number, number][] = [
  ['Main Gate', GATE_X, 9, 100], ['Toll Plaza', GATE_X, 10, 62], ['Traffic Management Centre', 72, 16, 66], ['Signalised Junction', 40, 9, 20], ['Roundabout', -80, 8, 20],
  ['Pavement Test Track', -80, 9, -66], ['Asphalt Plant', 105, 18, -60], ['Interchange Models', -80, 8, 66], ['Road Materials Lab', -2, 9, 72],
];

export const transportDef: InfrastructureDef = {
  id: 'transport',
  nameBn: 'Highway & Traffic Engineering Centre',
  category: 'civil',
  create: (o) => createSite({
    id: 'transport', nameBn: 'Highway & Traffic Engineering Centre', category: 'civil', pad: PAD, labels: LABELS, voice: transportVoice,
    parts: (m, anim, _s, opts) => {
      const ps = [roads(m, anim), tollAndTmc(m, anim), pavement(m, anim), asphaltPlant(m, anim), modelYard(m), drive(m, opts.groundY)];
      const fence = part('fence', 'Fence');
      padFence(fence.group, m, PAD, GATE_X, 16);
      gate(fence.group, m, anim, GATE_X, 99, 12, 'Highway & Traffic Engineering Centre');
      ps.push(fence);
      return ps;
    },
    stops: [
      { id: 'intro', title: 'Highway & Traffic Engineering Centre', az: 160, el: 38, dist: 330, target: [0, 0, 0] },
      { id: 'toll', part: 'tmc', title: 'Toll Plaza and Weigh-in-Motion', az: 20, el: 20, dist: 50, target: [GATE_X, 2, 66] },
      { id: 'tmc', part: 'tmc', title: 'Traffic Management Centre', az: 10, el: 22, dist: 70, target: [72, 5, 66] },
      { id: 'junction', part: 'roads', title: 'The Signalised Junction', az: 30, el: 35, dist: 70, target: [40, 0, 20] },
      { id: 'roundabout', part: 'roads', title: 'The Roundabout', az: 0, el: 40, dist: 70, target: [-80, 0, 20] },
      { id: 'layers', part: 'pavement', title: 'Pavement Layers', az: 60, el: 20, dist: 25, target: [-137, 0.6, -42] },
      { id: 'apt', part: 'pavement', title: 'Accelerated Pavement Testing', az: 20, el: 25, dist: 60, target: [-80, 2, -72] },
      { id: 'asphalt', part: 'asphalt', title: 'Asphalt Mixing Plant', az: 200, el: 28, dist: 90, target: [100, 4, -62] },
      { id: 'models', part: 'models', title: 'Interchange Models', az: 0, el: 35, dist: 90, target: [-80, 2, 66] },
      { id: 'lab', part: 'models', title: 'Road Materials Lab', az: 180, el: 20, dist: 45, target: [-2, 3, 72] },
    ],
  }, o),
};
