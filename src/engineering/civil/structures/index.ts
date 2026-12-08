import * as THREE from 'three';
import type { InfraPart, InfrastructureDef } from '../../core/types';
import type { Mats } from '../../core/materials';
import { AnimSet, every, spin } from '../../core/anim';
import { accessDrive, beam, box, col, createSite, cyl, cylH, followLoop, gate, lampsAlong, padFence, part, person, signBoard, stairs, treeRow, truck } from '../../core/kit';
import { building, V } from '../../core/prims';
import { buildPrototype } from '../../../protokit';
import { structuresVoice } from '../../../i18n/voice/structures.en';

/**
 * Structural Engineering & Bridge Yard (eng-structures). Pad 300 x 200 m at world (1465, -775), yaw 0. Local x east, z south.
 *  WEST  x -145..-5: test channel (water, x -92..-68, z -95..95) crossed by 3 full-size bridges from the Bogura structures kit:
 *        Warren through truss (80 m, z -62), concrete bowstring arches (60 m, z -15), butterfly arch (100 m, z 40); each has a stair tower to its deck
 *  EAST  x 10..145: 8-storey RC frame under construction with a tower crane (x 40..76, z -70..-40), structural testing lab with a reaction wall,
 *        strong floor and a shake table (x 100..140, z -85..-40), precast girder yard with a gantry crane (x 20..140, z 0..45),
 *        steel fabrication shed (x 110, z 70), site office + survey point near the gate
 *  gate (-40, 100) south -> access drive to R2-17 (world 1425.6, -584.5 = local -39.4, 190.5)
 */
export const PAD = { minX: -150, maxX: 150, minZ: -100, maxZ: 100 };
const GATE_X = -40;

function bridges(m: Mats, anim: AnimSet): InfraPart {
  const p = part('bridges', 'Bridge Yard');
  const g = p.group;
  // test channel: water strip with stone-pitched banks
  const water = box(g, 24, 0.05, 190, col(0x4a7fa0, 0.15, 0, 0.85), -80, 0.25, 0);
  water.name = 'channel-water';
  for (const s of [-1, 1]) box(g, 3, 0.5, 190, col(0x8d8a80, 1), -80 + s * 13.5, 0, 0);
  // the three bridges: [id, length, z]; the kit frame runs +x from 0 to L, so the span centre sits over the channel (x -80)
  const defs: [string, number, number, string][] = [['bridge-04', 80, -62, 'Warren Truss Bridge'], ['bridge-15', 60, -15, 'Bowstring Arch Bridge'], ['bridge-17', 100, 40, 'Butterfly Arch Bridge']];
  for (const [id, L, z, name] of defs) {
    const b = buildPrototype(id, L);
    b.position.set(-80 - L / 2, 0, z);
    b.name = id;
    g.add(b);
    const deckY = (b.userData.proto as { deckY: number }).deckY;
    // stair tower on the east abutment up to the deck (viewing walk)
    const st = stairs(g, m, -80 + L / 2 + 4, 0, z + 9, deckY, 2.2, Math.PI);
    st.name = 'stairs-' + id;
    const run = st.userData.run as number;
    box(g, 3, deckY, 3, m.concrete, -80 + L / 2 + 4 - run - 1.5, 0, z + 9);
    signBoard(g, m, name, -80 + L / 2 + 10, z + 4, 8, 1, 2.2, -Math.PI / 2);
  }
  // load test: a loaded truck parked at mid-span of the truss with deflection gauges (dial posts) under it
  const t = truck(m, m.red, col(0x777777), 8);
  t.position.set(-80, 8.05, -62);
  g.add(t);
  for (const dx of [-10, 0, 10]) { cyl(g, 0.1, 7.6, m.yellow, -80 + dx, 0.3, -58, 6); box(g, 0.4, 0.4, 0.2, m.white, -80 + dx, 7.6, -58); }
  // survey: total station on a tripod + surveyor
  for (let i = 0; i < 3; i++) beam(g, V(-20 + Math.cos(i * 2.1) * 0.5, 0, 80 + Math.sin(i * 2.1) * 0.5), V(-20, 1.4, 80), 0.05, m.yellow, true);
  box(g, 0.25, 0.35, 0.25, m.motor, -20, 1.4, 80);
  person(g, m, -20.6, 0, 80.6, m.yellow, 0.8, m.white);
  cyl(g, 0.03, 2.4, m.red, -10, 0, 70, 6);
  lampsAlong(g, m, -140, 92, -10, 92, 30, -1);
  void anim;
  return p;
}

function frame(m: Mats, anim: AnimSet): InfraPart {
  const p = part('frame', 'RC Frame Building Site');
  const g = p.group;
  const X0 = 40, Z0 = -70, NX = 5, NZ = 4, BAY = 7.5, FH = 3.3, DONE = 6, FLOORS = 8;
  const conc = col(0xb5b1a6, 0.9), rebar = col(0x8b4a2b, 0.6, 0.5), form = col(0xc08a3e, 0.9);
  for (let f = 0; f < FLOORS; f++) {
    const y = f * FH;
    for (let i = 0; i <= NX; i++) for (let k = 0; k <= NZ; k++) {
      const x = X0 + i * BAY, z = Z0 + k * BAY;
      if (f < DONE) box(g, 0.5, FH - 0.5, 0.5, conc, x, y, z);
      else if (f === DONE) { for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(g, 0.04, FH * 0.9, 0.04, rebar, x + dx, y, z + dz); }
    }
    if (f < DONE) {
      box(g, NX * BAY + 0.5, 0.2, NZ * BAY + 0.5, conc, X0 + (NX * BAY) / 2, y + FH - 0.5, Z0 + (NZ * BAY) / 2);
      for (let i = 0; i <= NX; i++) box(g, 0.35, 0.5, NZ * BAY, conc, X0 + i * BAY, y + FH - 0.75, Z0 + (NZ * BAY) / 2);
      for (let k = 0; k <= NZ; k++) box(g, NX * BAY, 0.5, 0.35, conc, X0 + (NX * BAY) / 2, y + FH - 0.75, Z0 + k * BAY);
      if (f < 3) for (let i = 0; i < NX; i++) box(g, BAY - 0.6, FH - 0.8, 0.25, col(0xa0503a, 1), X0 + (i + 0.5) * BAY, y, Z0 + NZ * BAY); // brick infill on the lower floors (south)
    }
  }
  // formwork deck + props on the floor being built
  box(g, NX * BAY, 0.12, NZ * BAY, form, X0 + (NX * BAY) / 2, DONE * FH - 0.4, Z0 + (NZ * BAY) / 2);
  for (let i = 0; i < NX * 2; i++) for (let k = 0; k < NZ * 2; k++) box(g, 0.08, FH - 0.6, 0.08, m.steel, X0 + 1.9 + i * 3.75, (DONE - 1) * FH, Z0 + 1.9 + k * 3.75);
  for (let i = 0; i < 6; i++) person(g, m, X0 + 5 + i * 5, DONE * FH - 0.28, Z0 + 10 + (i % 2) * 8, m.yellow, i, m.white);
  // tower crane: mast, slewing jib + counter-jib, trolley and hook block (slews slowly)
  const CX = X0 + NX * BAY + 8, CZ = Z0 + 10, H = 40;
  box(g, 6, 1.2, 6, m.concrete, CX, 0, CZ);
  for (let y = 1.2; y < H; y += 2) {
    for (const [dx, dz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) box(g, 0.15, 2, 0.15, m.yellow, CX + dx, y, CZ + dz);
    beam(g, V(CX - 0.9, y, CZ - 0.9), V(CX + 0.9, y + 2, CZ - 0.9), 0.08, m.yellow);
    beam(g, V(CX - 0.9, y, CZ + 0.9), V(CX + 0.9, y + 2, CZ + 0.9), 0.08, m.yellow);
  }
  const slew = new THREE.Group();
  slew.position.set(CX, H, CZ);
  box(slew, 2.4, 2.2, 2.4, m.yellow, 0, 0, 0);
  box(slew, 1.6, 1.6, 1.6, m.glass, 0.9, -1.4, 1.4);
  box(slew, 50, 1.2, 1.2, m.yellow, -22, 2.2, 0);
  box(slew, 14, 1, 1.2, m.yellow, 9, 2.2, 0);
  box(slew, 4, 2.4, 2, m.concrete, 13, 0.4, 0);
  box(slew, 0.6, 5, 0.6, m.yellow, 0, 2.2, 0);
  beam(slew, V(0, 7, 0), V(-30, 3.4, 0), 0.08, m.steel, true);
  beam(slew, V(0, 7, 0), V(13, 3.4, 0), 0.08, m.steel, true);
  const trolley = new THREE.Group();
  box(trolley, 1.6, 0.6, 1.4, m.steel, 0, 1.6, 0);
  const cable = box(trolley, 0.05, 1, 0.05, m.concreteDark, 0, 0, 0);
  const hook = new THREE.Group();
  box(hook, 0.8, 0.8, 0.5, m.yellow, 0, 0, 0);
  box(hook, 4, 0.6, 0.6, rebar, 0, -1.4, 0);
  trolley.add(hook);
  slew.add(trolley);
  g.add(slew);
  every(anim, (t) => {
    slew.rotation.y = 0.7 + Math.sin(t * 0.12) * 1.1;
    trolley.position.x = -12 - (Math.sin(t * 0.21) + 1) * 14;
    const drop = 18 + Math.sin(t * 0.33) * 8;
    hook.position.y = -drop;
    cable.scale.y = drop;
    cable.position.y = -drop / 2 + 1.6;
  });
  // concrete mixer truck + boom pump at the frame
  const mix = truck(m, m.white, col(0xeeeeee), 8);
  mix.position.set(X0 - 8, 0, Z0 + 26);
  mix.rotation.y = Math.PI / 2;
  g.add(mix);
  const drum = cylH(g, 1.2, 4, col(0xe65100), X0 - 8, 2.7, Z0 + 25, 'z', 14);
  drum.rotation.x = Math.PI / 2 + 0.25;
  spin(anim, drum, 'y', 1.2);
  signBoard(g, m, 'RC Frame (G+7) under construction', X0 + 18, Z0 + NZ * BAY + 8, 12, 1.1, 2.6);
  return p;
}

function lab(m: Mats, anim: AnimSet): InfraPart {
  const p = part('lab', 'Structural Testing Lab');
  const g = p.group;
  building(g, m, { x: 120, z: -62, w: 40, d: 44, h: 16, open: 'W', door: 'E', wall: col(0xd6d3c8) });
  // strong floor (anchor grid), L-shaped reaction wall, actuator pushing a 2-storey test frame
  box(g, 30, 0.1, 30, m.concreteDark, 118, 0.2, -62);
  for (let i = 0; i < 10; i++) for (let k = 0; k < 10; k++) box(g, 0.2, 0.02, 0.2, m.steel, 104.5 + i * 3, 0.31, -75.5 + k * 3);
  box(g, 2.5, 10, 14, m.concrete, 134, 0.3, -70);
  const act = cylH(g, 0.35, 5, m.motor, 130, 5, -70, 'x', 12);
  const tf = new THREE.Group();
  for (const dz of [-3, 3]) for (const fy of [0, 3.5]) { box(tf, 0.4, 3.5, 0.4, conc(), -3, fy, dz); box(tf, 0.4, 3.5, 0.4, conc(), 3, fy, dz); }
  for (const fy of [3.5, 7]) box(tf, 7, 0.3, 7, conc(), 0, fy - 0.3, 0);
  tf.position.set(124, 0.3, -70);
  g.add(tf);
  every(anim, (t) => { const d = Math.sin(t * 0.8) * 0.12; tf.children.forEach((c) => { c.position.x += 0; }); tf.rotation.z = -d * 0.04; act.position.x = 130 - d; });
  // shake table: 6 x 6 m platform that shakes a 5-storey model frame (the model sways)
  box(g, 7, 0.6, 7, m.concreteDark, 112, 0.2, -50);
  const table = new THREE.Group();
  box(table, 6, 0.3, 6, m.steel, 0, 0, 0);
  const model = new THREE.Group();
  for (let f = 0; f < 5; f++) {
    for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) box(model, 0.15, 1.2, 0.15, m.red, dx, f * 1.2, dz);
    box(model, 3.4, 0.15, 3.4, m.white, 0, f * 1.2 + 1.1, 0);
  }
  model.position.y = 0.3;
  table.add(model);
  table.position.set(112, 0.8, -50);
  g.add(table);
  every(anim, (t) => { const a = Math.sin(t * 7) * 0.12 * (0.6 + 0.4 * Math.sin(t * 0.5)); table.position.x = 112 + a; model.rotation.z = -a * 0.25; });
  // overhead crane rails + bridge
  for (const dz of [-82, -42]) box(g, 38, 0.6, 0.6, m.yellow, 120, 12, dz);
  box(g, 1.2, 1.2, 40, m.yellow, 108, 12.6, -62);
  person(g, m, 108, 0.3, -46, m.yellow, Math.PI, m.white);
  person(g, m, 117, 0.3, -46, m.white, Math.PI);
  return p;
  function conc(): THREE.Material { return col(0xb5b1a6, 0.9); }
}

function precast(m: Mats, anim: AnimSet): InfraPart {
  const p = part('precast', 'Precast Girder Yard');
  const g = p.group;
  box(g, 120, 0.1, 44, m.gravel, 80, 0, 22);
  // casting beds + I-girders (PC I-girder: 1.8 m deep, 30 m long) and stacked box culvert units / piles
  const gir = col(0xbdb8ab, 0.9);
  const iGirder = (x: number, y: number, z: number): void => {
    box(g, 30, 0.25, 1.0, gir, x, y, z);
    box(g, 30, 1.3, 0.22, gir, x, y + 0.25, z);
    box(g, 30, 0.25, 1.2, gir, x, y + 1.55, z);
  };
  for (let i = 0; i < 5; i++) iGirder(45, 0.1, 6 + i * 3);
  for (let i = 0; i < 4; i++) iGirder(45, 1.9, 7.5 + i * 3);
  for (let i = 0; i < 4; i++) iGirder(95, 0.1, 6 + i * 3);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { box(g, 2.4, 2.4, 2, gir, 120 + c * 2.6, r * 2.45, 32); box(g, 1.8, 1.8, 2.1, col(0x6f6c66), 120 + c * 2.6, r * 2.45 + 0.3, 32); }
  for (let i = 0; i < 12; i++) box(g, 18, 0.45, 0.45, gir, 80, (i % 3) * 0.46, 36 + Math.floor(i / 3) * 0.5);
  // gantry crane running along the yard (x)
  const gc = new THREE.Group();
  for (const dz of [-1, 1]) { box(gc, 0.8, 10, 0.8, m.yellow, 0, 0, dz * 21); box(gc, 3, 0.8, 0.8, m.yellow, 0, 0, dz * 21); }
  box(gc, 1.2, 1.4, 44, m.yellow, 0, 10, 0);
  box(gc, 2, 1, 2, m.steel, 0, 9, 4);
  gc.userData.dynamic = true;
  g.add(gc);
  for (const dz of [1, 43]) box(g, 120, 0.15, 0.4, m.steel, 80, 0.05, dz);
  every(anim, (t) => { gc.position.set(80 + Math.sin(t * 0.08) * 50, 0, 22); });
  // steel fabrication shed + office
  building(g, m, { x: 110, z: 74, w: 40, d: 20, h: 10, open: 'W', wall: col(0x9fb3c8) });
  for (let i = 0; i < 4; i++) box(g, 12, 0.8, 0.4, col(0x3f6fb0, 0.5, 0.5), 106, 0.2 + i * 0.85, 70 + i * 0.1);
  building(g, m, { x: 0, z: 80, w: 18, d: 10, h: 6, floors: 2, door: 'S' });
  signBoard(g, m, 'Site Office', 0, 86, 6, 0.9, 6.6);
  const tr = truck(m, m.motor, col(0x777777), 10);
  tr.userData.dynamic = true;
  g.add(tr);
  followLoop(anim, tr, [[GATE_X + 3, 95], [GATE_X + 3, 60], [130, 60], [130, 54], [GATE_X - 3, 54], [GATE_X - 3, 95]], 5, 0.05);
  box(g, 6, 0.06, 40, m.asphalt, GATE_X, 0, 80);
  box(g, 176, 0.06, 12, m.asphalt, 45, 0, 57);
  treeRow(g, m, 20, 95, 145, 95, 10, 3);
  return p;
}

function drive(m: Mats, groundY: (x: number, z: number) => number): InfraPart {
  const p = part('drive', 'Access Drive');
  accessDrive(p.group, m, groundY, { x: GATE_X, z: 100, dx: 0, dz: 1, half: 5 }, { x: -39.4, z: 190.5, dx: 0, dz: -1, half: 6 });
  return p;
}

const LABELS: [string, number, number, number][] = [
  ['Main Gate', GATE_X, 9, 100], ['Bridge Test Channel', -80, 4, 80], ['Warren Truss Bridge', -80, 22, -62], ['Bowstring Arch Bridge', -80, 22, -15], ['Butterfly Arch Bridge', -80, 28, 40],
  ['RC Frame Building', 58, 30, -55], ['Tower Crane', 85, 46, -60], ['Structural Testing Lab', 120, 19, -62], ['Shake Table', 112, 9, -50], ['Precast Girder Yard', 80, 13, 22], ['Steel Fabrication', 110, 13, 74],
];

export const structuresDef: InfrastructureDef = {
  id: 'structures',
  nameBn: 'Structural Engineering & Bridge Yard',
  category: 'civil',
  create: (o) => createSite({
    id: 'structures', nameBn: 'Structural Engineering & Bridge Yard', category: 'civil', pad: PAD, labels: LABELS, voice: structuresVoice,
    parts: (m, anim, _s, opts) => {
      const ps = [bridges(m, anim), frame(m, anim), lab(m, anim), precast(m, anim), drive(m, opts.groundY)];
      const f = part('fence', 'Fence');
      padFence(f.group, m, PAD, GATE_X, 14);
      gate(f.group, m, anim, GATE_X, 99, 10, 'Structural Engineering & Bridge Yard');
      ps.push(f);
      return ps;
    },
    stops: [
      { id: 'intro', title: 'Structural Engineering & Bridge Yard', az: 160, el: 38, dist: 330, target: [0, 0, 0] },
      { id: 'truss', part: 'bridges', title: 'Warren Truss Bridge', az: 140, el: 18, dist: 90, target: [-80, 8, -62] },
      { id: 'loadtest', part: 'bridges', title: 'Bridge Load Test', az: 200, el: 10, dist: 40, target: [-80, 5, -60] },
      { id: 'arch', part: 'bridges', title: 'Bowstring Arch Bridge', az: 150, el: 18, dist: 80, target: [-80, 8, -15] },
      { id: 'butterfly', part: 'bridges', title: 'Butterfly Arch Bridge', az: 20, el: 18, dist: 110, target: [-80, 10, 40] },
      { id: 'frame', part: 'frame', title: 'RC Frame Building', az: 200, el: 25, dist: 80, target: [58, 10, -55] },
      { id: 'crane', part: 'frame', title: 'The Tower Crane', az: 220, el: 15, dist: 90, target: [80, 30, -60] },
      { id: 'lab', part: 'lab', title: 'Structural Testing Lab', az: 270, el: 20, dist: 60, target: [122, 4, -62] },
      { id: 'shake', part: 'lab', title: 'The Shake Table', az: 260, el: 15, dist: 25, target: [112, 3, -50] },
      { id: 'precast', part: 'precast', title: 'Precast Girder Yard', az: 20, el: 25, dist: 90, target: [80, 2, 22] },
    ],
  }, o),
};
