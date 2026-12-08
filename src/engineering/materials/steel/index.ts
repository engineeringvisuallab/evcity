import * as THREE from 'three';
import type { InfraPart, InfrastructureDef } from '../../core/types';
import type { Mats } from '../../core/materials';
import { AnimSet, every, flow, plume, spin } from '../../core/anim';
import { accessDrive, beam, box, col, createSite, cyl, cylH, followLoop, frustum, lampsAlong, part, person, signBoard, sphere, truck } from '../../core/kit';
import { building, pipe, V } from '../../core/prims';
import { steelVoice } from '../../../i18n/voice/steel.en';

/**
 * Steel & Cement Works (eng-steel: materials, metallurgy, cement, ceramic-glass). Pad 260 x 180 m at world (945, -3555), yaw 0. Local x east, z south.
 *  ironmaking x -120..-50, z -85..-15: blast furnace (-85, -55) + 3 hot-blast stoves + dust catcher, stock-house conveyor
 *  steelmaking x -40..40, z -85..-30: basic oxygen converter shop (tilting converter, ladle crane) + continuous caster
 *  rolling x -40..120, z -20..15: rolling mill shed with a glowing billet on the roller table, cooling bed, rebar bundle yard
 *  cement x 50..125, z -85..-30: preheater tower, rotary kiln (spins), clinker cooler, clinker silo, cement mill + silos
 *  materials lab + glass/ceramic kiln (-90, 55), slag yard, gate on the WEST edge (-130, 60) -> access drive to the end of C-8
 */
export const PAD = { minX: -130, maxX: 130, minZ: -90, maxZ: 90 };
const hot = new THREE.MeshStandardMaterial({ color: 0xff6a1a, emissive: 0xff4a00, emissiveIntensity: 1.4 });

function iron(m: Mats, anim: AnimSet): InfraPart {
  const p = part('iron', 'Blast Furnace');
  const g = p.group;
  const bf = col(0x5b5f63, 0.6, 0.5);
  // furnace: hearth, bosh, shaft, top + 4 uptakes, cast house below
  cyl(g, 7, 10, bf, -85, 0, -55, 24);
  cyl(g, 6.5, 6, bf, -85, 10, -55, 24);
  cyl(g, 5, 18, bf, -85, 16, -55, 24);
  cyl(g, 3, 6, bf, -85, 34, -55, 16);
  for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) beam(g, V(-85 + dx, 38, -55 + dz), V(-85 + dx * 1.5, 46, -55 + dz * 1.5), 1.2, bf, true);
  box(g, 6, 2, 6, bf, -85, 46, -55);
  building(g, m, { x: -85, z: -32, w: 30, d: 14, h: 9, open: 'S', wall: col(0x7d8289) });
  // runner of molten iron + torpedo car on rails
  box(g, 1, 0.3, 10, hot, -85, 0.3, -38);
  for (const dx of [-1, 1]) box(g, 60, 0.15, 0.15, m.steel, -60, 0.1, -22 + dx * 0.75);
  const torp = new THREE.Group();
  cylH(torp, 1.6, 9, col(0x3b3b3b, 0.5, 0.6), 0, 2.3, 0, 'x', 14);
  box(torp, 10, 0.6, 2, m.steel, 0, 0.5, 0);
  torp.userData.dynamic = true;
  g.add(torp);
  every(anim, (t) => { const c = (t % 40) / 40; torp.position.set(-85 + (c < 0.5 ? c * 2 : (1 - c) * 2) * 50, 0, -22); });
  // hot-blast stoves, dust catcher, gas main
  for (const dx of [-115, -107, -99]) { cyl(g, 3.4, 34, col(0x8d9196, 0.6, 0.4), dx, 0, -75, 20); sphere(g, 3.4, col(0x8d9196, 0.6, 0.4), dx, 34, -75); }
  pipe(g, [V(-115, 30, -75), V(-85, 30, -75), V(-85, 20, -60)], 1.2, col(0x8d9196, 0.6, 0.4));
  cyl(g, 4, 16, bf, -62, 0, -70, 18);
  pipe(g, [V(-82, 44, -55), V(-62, 30, -70), V(-62, 16, -70)], 1, bf);
  // stock-house conveyor up to the top + raw material yard (iron ore, coke, limestone)
  const a = V(-50, 1, -60), b = V(-82, 40, -55);
  beam(g, a, b, 2.2, col(0x9e9e9e));
  flow(anim, g, [V(-50, 2.4, -60), V(-82, 41.4, -55)], { color: 0x5a3a2a, speed: 2, spacing: 2, size: 0.4 });
  for (const [x, z, c] of [[-40, -78, 0x8b3a2a], [-40, -62, 0x2b2b2b], [-40, -46, 0xd8d2c4]] as const) frustum(g, 14, 10, 2, 2, 6, col(c, 1), x - 8, 0, z);
  plume(anim, g, -85, 48, -55, { count: 4, rise: 12, life: 5, size0: 1.5, size1: 4, windX: 4, windZ: 0, spread: 1, opacity: 0.3, color: 0xcfcfcf });
  return p;
}

function bof(m: Mats, anim: AnimSet): InfraPart {
  const p = part('bof', 'Converter Shop + Caster');
  const g = p.group;
  building(g, m, { x: 0, z: -58, w: 60, d: 50, h: 32, open: 'S', wall: col(0x6f7f8f) });
  // converter: pear-shaped vessel on trunnions that tilts to pour into a ladle
  const conv = new THREE.Group();
  cyl(conv, 4, 7, col(0x3b3b3b, 0.5, 0.6), 0, -3.5, 0, 20);
  frustum(conv, 8, 8, 4, 4, 3, col(0x3b3b3b, 0.5, 0.6), 0, 3.5, 0);
  const mouth = cyl(conv, 1.9, 0.2, hot, 0, 6.5, 0, 16);
  mouth.name = 'melt';
  conv.position.set(-12, 12, -60);
  g.add(conv);
  for (const dx of [-5.5, 5.5]) box(g, 1.5, 12, 3, m.steel, -12 + dx, 0, -60);
  const lad = new THREE.Group();
  cyl(lad, 2.4, 3.5, col(0x4a4a4a, 0.6, 0.5), 0, 0, 0, 16);
  cyl(lad, 2.1, 0.15, hot, 0, 3.3, 0, 16);
  lad.position.set(-3, 0.5, -60);
  g.add(lad);
  const stream = box(g, 0.5, 8, 0.5, hot, -4.5, 4, -60);
  every(anim, (t) => {
    const c = (t % 30) / 30, tilt = c < 0.2 ? c / 0.2 : c < 0.6 ? 1 : c < 0.8 ? 1 - (c - 0.6) / 0.2 : 0;
    conv.rotation.z = -tilt * 1.6;
    stream.visible = tilt > 0.95;
  });
  // oxygen lance + fume hood above the converter
  box(g, 10, 6, 10, col(0x9e9e9e), -12, 24, -60);
  cyl(g, 0.3, 10, m.steel, -12, 20, -60, 8);
  // continuous caster: tundish, curved strand (glowing), runout table with cut billets moving south
  box(g, 6, 2, 3, col(0x4a4a4a, 0.6, 0.5), 18, 14, -62);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * (Math.PI / 2); box(g, 1.2, 1.2, 1.3, hot, 18 + (1 - Math.cos(a)) * 10, 13 - Math.sin(a) * 12, -62).rotation.z = a; }
  box(g, 1, 1, 26, m.steel, 28, 0.6, -45);
  const billets: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) billets.push(box(g, 1, 1, 6, hot, 28, 1.1, -50));
  every(anim, (t) => billets.forEach((bl, i) => { bl.position.z = -58 + ((t * 1.5 + i * 7) % 28); }));
  person(g, m, 6, 0, -40, col(0xc0c0c0), Math.PI, m.white);
  return p;
}

function rolling(m: Mats, anim: AnimSet): InfraPart {
  const p = part('rolling', 'Rolling Mill');
  const g = p.group;
  building(g, m, { x: 40, z: -2, w: 160, d: 24, h: 14, open: 'S', wall: col(0x8196a8) });
  // reheating furnace, roughing / finishing stands (pairs of rolls), roller table, a red-hot bar travelling east
  box(g, 18, 6, 10, col(0x5b5f63, 0.6, 0.5), -28, 0, -4);
  box(g, 2, 2, 2, hot, -18.5, 1, -4);
  for (let i = 0; i < 10; i++) {
    const x = -6 + i * 9;
    for (const dz of [-3, 3]) box(g, 1.5, 5, 1, m.motor, x, 0, -4 + dz);
    for (const y of [1.6, 3.0]) spin(anim, cylH(g, 0.6, 5, m.steel, x, y, -4, 'z', 12), 'z', 6);
  }
  box(g, 120, 0.6, 3, m.steel, 30, 0.6, -4);
  const bar = box(g, 14, 0.4, 0.4, hot, -10, 1.4, -4);
  every(anim, (t) => { bar.position.x = -10 + ((t * 9) % 120); });
  // cooling bed (rack) + bundles of rebar in the yard
  for (let i = 0; i < 16; i++) box(g, 0.3, 0.3, 14, m.steel, 92 + i * 1.6, 0.8, 4);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) cylH(g, 0.45, 12, col(0x6d4c41, 0.6, 0.6), 30 + c * 13, 0.45 + r * 0.9, 30 + r * 0.2, 'x', 10);
  signBoard(g, m, 'TMT Rebar Yard (Grade 60 / 500W)', 60, 40, 12, 1.1, 2.4);
  const tr = truck(m, m.motor, col(0x555555), 12);
  g.add(tr);
  followLoop(anim, tr, [[-125, 60], [-100, 60], [-100, 24], [110, 24], [110, 50], [-100, 50], [-100, 66], [-125, 66]], 5, 0.05);
  return p;
}

function cement(m: Mats, anim: AnimSet): InfraPart {
  const p = part('cement', 'Cement Plant');
  const g = p.group;
  // preheater tower (steel frame with 4 cyclone stages), kiln inlet, rotary kiln on 3 tyres (spins), cooler, clinker silo, cement mill + 3 cement silos
  for (const [dx, dz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) box(g, 0.8, 60, 0.8, m.steel, 62 + dx, 0, -70 + dz);
  for (let s = 0; s < 4; s++) {
    box(g, 11, 0.4, 11, m.steel, 62, 12 + s * 12, -70);
    cyl(g, 2.4, 6, col(0xb0b0b0), 62 - 2.5, 14 + s * 12, -70, 14);
    frustum(g, 4.8, 4.8, 1, 1, 3, col(0xb0b0b0), 62 - 2.5, 11 + s * 12, -70).rotation.x = Math.PI;
  }
  box(g, 6, 4, 6, col(0x9e9e9e), 62, 60, -70);
  const kiln = new THREE.Group();
  const shell = cylH(kiln, 2.4, 60, col(0x7a6c5d, 0.7, 0.4), 0, 0, 0, 'x', 20);
  for (const x of [-20, 0, 20]) cylH(kiln, 2.8, 1.2, m.steel, x, 0, 0, 'x', 20);
  kiln.position.set(97, 5, -70);
  kiln.rotation.z = -0.035;
  g.add(kiln);
  spin(anim, shell, 'y', 0.6);
  for (const x of [77, 97, 117]) box(g, 4, 3.2, 6, m.concrete, x, 0, -70);
  box(g, 10, 6, 10, col(0x9e9e9e), 124, 0, -72);
  cyl(g, 7, 24, m.concrete, 100, 0, -45, 24);
  cylH(g, 2, 10, m.steel, 82, 3, -45, 'x', 16);
  for (const x of [68, 80, 92]) cyl(g, 4.5, 22, m.white, x, 0, -38 + 0, 20);
  for (const x of [68, 80, 92]) frustum(g, 9, 9, 2, 2, 2.5, m.white, x, 22, -38);
  plume(anim, g, 62, 63, -70, { count: 4, rise: 14, life: 5, size0: 1.2, size1: 4, windX: 5, windZ: 0, spread: 1, opacity: 0.3, color: 0xdedede });
  const bulk = truck(m, m.red, m.white, 11);
  g.add(bulk);
  followLoop(anim, bulk, [[110, -28], [55, -28], [55, -24], [110, -24]], 3, 0.05);
  return p;
}

function lab(m: Mats, anim: AnimSet): InfraPart {
  const p = part('lab', 'Materials Lab');
  const g = p.group;
  building(g, m, { x: -90, z: 55, w: 34, d: 18, h: 8, floors: 2, door: 'S' });
  // glass + ceramics pilot kiln (glowing door), tile stacks, slag yard with water spray
  box(g, 10, 5, 8, col(0x8d6e63), -55, 0, 55);
  box(g, 2, 2, 0.2, hot, -55, 1, 59.1);
  cyl(g, 0.7, 14, col(0x8d6e63), -52, 5, 53, 10);
  for (let i = 0; i < 6; i++) box(g, 1.2, 1.2, 1.2, col(0xe0d6c8), -44 + (i % 3) * 1.5, Math.floor(i / 3) * 1.25, 54);
  for (let i = 0; i < 5; i++) frustum(g, 8, 8, 2, 2, 3, col(0x4a4a48, 1), 30 + i * 12, 0, 75);
  plume(anim, g, 54, 3.5, 75, { count: 4, rise: 6, life: 3, size0: 1, size1: 3, windX: 1, windZ: 0, spread: 1.5, opacity: 0.4, color: 0xffffff });
  signBoard(g, m, 'Slag Yard (slag -> cement + road base)', 54, 66, 12, 1, 2.2);
  person(g, m, -90, 0, 66, m.white, 0);
  lampsAlong(g, m, -120, 44, 120, 44, 30, -1);
  return p;
}

const LABELS: [string, number, number, number][] = [
  ['Blast Furnace', -85, 52, -55], ['Hot Blast Stoves', -107, 40, -75], ['Converter Shop (BOF)', 0, 36, -58], ['Continuous Caster', 22, 18, -62], ['Rolling Mill', 40, 18, -2],
  ['Rebar Yard', 60, 6, 30], ['Preheater Tower', 62, 66, -70], ['Rotary Kiln', 97, 11, -70], ['Clinker Silo', 100, 27, -45], ['Cement Silos', 80, 28, -38], ['Materials Lab', -90, 11, 55], ['Slag Yard', 54, 6, 75],
];

export const steelDef: InfrastructureDef = {
  id: 'steel',
  nameBn: 'Steel & Cement Works',
  category: 'materials',
  create: (o) => createSite({
    id: 'steel', nameBn: 'Steel & Cement Works', category: 'materials', pad: PAD, labels: LABELS, voice: steelVoice,
    parts: (m, anim, _s, opts) => {
      const ps = [iron(m, anim), bof(m, anim), rolling(m, anim), cement(m, anim), lab(m, anim)];
      const d = part('drive', 'Access Drive');
      accessDrive(d.group, m, opts.groundY, { x: -130, z: 63, dx: -1, dz: 0, half: 5 }, { x: -180.2, z: 76.6, dx: 0.43, dz: 0.9, half: 3.6 });
      const f = part('fence', 'Fence');
      // west gate: the fence helper puts the gap on the south edge, so the west fence is drawn by hand with its gap
      fenceWithWestGate(f.group, m);
      ps.push(d, f);
      return ps;
    },
    stops: [
      { id: 'intro', title: 'Steel & Cement Works', az: 200, el: 38, dist: 300, target: [0, 0, -10] },
      { id: 'bf', part: 'iron', title: 'The Blast Furnace', az: 160, el: 20, dist: 110, target: [-85, 20, -55] },
      { id: 'stoves', part: 'iron', title: 'Hot Blast Stoves', az: 200, el: 15, dist: 70, target: [-107, 15, -75] },
      { id: 'bof', part: 'bof', title: 'The Converter (BOF)', az: 0, el: 15, dist: 60, target: [-8, 8, -60] },
      { id: 'caster', part: 'bof', title: 'Continuous Caster', az: 10, el: 18, dist: 50, target: [24, 6, -55] },
      { id: 'rolling', part: 'rolling', title: 'The Rolling Mill', az: 10, el: 20, dist: 90, target: [30, 3, -4] },
      { id: 'rebar', part: 'rolling', title: 'Rebar Yard', az: 0, el: 25, dist: 60, target: [60, 1, 30] },
      { id: 'kiln', part: 'cement', title: 'Preheater and Rotary Kiln', az: 160, el: 20, dist: 120, target: [85, 15, -70] },
      { id: 'cement', part: 'cement', title: 'Clinker and Cement Silos', az: 10, el: 20, dist: 80, target: [85, 10, -42] },
      { id: 'lab', part: 'lab', title: 'Materials Lab, Kiln and Slag Yard', az: 0, el: 25, dist: 110, target: [-20, 3, 62] },
    ],
  }, o),
};

function fenceWithWestGate(g: THREE.Object3D, m: Mats): void {
  const x0 = PAD.minX + 1.5, x1 = PAD.maxX - 1.5, z0 = PAD.minZ + 1.5, z1 = PAD.maxZ - 1.5, h = 2.2;
  const run = (ax: number, az: number, bx: number, bz: number): void => { box(g, Math.abs(bx - ax) || 0.06, h, Math.abs(bz - az) || 0.06, m.fenceMesh, (ax + bx) / 2, 0, (az + bz) / 2); };
  run(x0, z0, x1, z0); run(x0, z1, x1, z1); run(x1, z0, x1, z1); run(x0, z0, x0, 56); run(x0, 70, x0, z1);
  box(g, 3, 2.8, 3, m.wall, x0 + 3, 0, 52);
  signBoard(g, m, 'Steel & Cement Works', x0 + 0.5, 63, 12, 1.2, 5, Math.PI / 2);
}
