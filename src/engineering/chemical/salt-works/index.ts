import * as THREE from 'three';
import type { InfraPart, InfrastructureDef } from '../../core/types';
import type { Mats } from '../../core/materials';
import type { AnimSet } from '../../core/anim';
import { every, flow, plume, spin } from '../../core/anim';
import { accessDrive, box, col, createSite, cyl, cylH, followLoop, frustum, lampsAlong, padFence, part, person, sideGate, signBoard, stairs, truck } from '../../core/kit';
import { building, pipe, pump, V } from '../../core/prims';
import { saltWorksVoice } from '../../../i18n/voice/salt-works.en';

/**
 * Solar salt works (eng-salt). Pad 440 x 280 m at world (-1760, 2500), floor 29.83 m above the sea (graded plateau). Local x east, z south, floor 0.
 * The sea is ~320 m south of the pad edge (a shore pump station + pressure main lift the water). Gate NORTH at local x 70. This is how Cox's Bazar sea salt is really made:
 *   sea -> intake pumps (SW) -> reservoir R1 -> pre-concentration ponds P1..P3 (3 -> 25 degree Baume) -> transfer pump -> feed canal
 *   -> crystallizer beds C1..C4 (salt crust) -> harvest -> wash plant (saturated brine) -> stockpile -> refinery (crush, dry, screen, iodise, pack)
 *   -> warehouse -> trucks over the weighbridge. Bittern (mother liquor) goes to two tanks.
 * Ponds: R1 x -208..-152, P1 -148..-92, P2 -88..-32, P3 -28..28, all z -70..8. Crystallizers C1..C4 same x, z 22..116. Feed canal z 10..18.
 * Main road x 65..75 (whole length). Wash plant x 84..132 z 20..60, stockpile x 140..215 z 12..75, refinery x 90..160 z -100..-30,
 * warehouse x 165..214 z -100..-30, dispatch apron z -27..-7, admin x 20..58 z -128..-100, lab x -34..-6 z -126..-110.
 */
export const PAD = { minX: -220, maxX: 220, minZ: -140, maxZ: 140 };
export const GATE_X = 70;
export const SEA_Y = -29.83; // local height of the sea surface (the floor is 29.83 m above the sea, measured by scripts/infra-test.ts)

const bund = col(0x8a7358, 1);
const wSea = col(0x3f9bb8, 0.12, 0.1, 0.86);
const wGreen = col(0x5aa58f, 0.12, 0.1, 0.86);
const wBrown = col(0x93a15a, 0.12, 0.1, 0.86);
const wRed = col(0xc8665a, 0.12, 0.1, 0.88);
const wBrine = col(0xdab0a2, 0.12, 0.1, 0.85);
const wCanal = col(0xd2a393, 0.12, 0.1, 0.88);
const crust = col(0xf3f2ee, 0.95);
const saltHeap = col(0xf7f7f4, 1);
const blueRoof = col(0x3b6ea5, 0.6, 0.2);
const asph = col(0x3a3d40, 0.95);
const dark = col(0x2b2f33, 0.6, 0.4);

const ROW_A = { z0: -70, z1: 8 };
const ROW_B = { z0: 22, z1: 116 };
const POND_X: [number, number][] = [[-208, -152], [-148, -92], [-88, -32], [-28, 28]];

/** shallow pond: water slab inside four low bunds (1.9 m wide, 0.85 m high = walkable, no collider). */
function pond(g: THREE.Group, x0: number, x1: number, z0: number, z1: number, water: THREE.Material, level = 0.12): void {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, t = 1.9;
  box(g, w, level, d, water, cx, 0, cz);
  box(g, w + 2 * t, 0.85, t, bund, cx, 0, z0 - t / 2);
  box(g, w + 2 * t, 0.85, t, bund, cx, 0, z1 + t / 2);
  box(g, t, 0.85, d, bund, x0 - t / 2, 0, cz);
  box(g, t, 0.85, d, bund, x1 + t / 2, 0, cz);
}

/** sluice gate on a bund (two concrete posts + a steel plate), centre (x, z), gate faces along `axis` */
function sluice(g: THREE.Group, m: Mats, x: number, z: number, axis: 'x' | 'z'): void {
  const a = axis === 'x' ? [1, 0] : [0, 1];
  for (const s of [-1, 1]) box(g, axis === 'x' ? 0.5 : 0.5, 1.5, 0.5, m.concrete, x + (axis === 'x' ? 0 : s * 1.2), 0, z + (axis === 'x' ? s * 1.2 : 0));
  box(g, axis === 'x' ? 0.15 : 2, 1.0, axis === 'x' ? 2 : 0.15, m.steel, x, 0.3, z);
  box(g, axis === 'x' ? 0.4 : 2.6, 0.15, axis === 'x' ? 2.6 : 0.4, m.steel, x, 1.5, z);
  void a;
}

function intake(m: Mats, anim: AnimSet, groundY: (x: number, z: number) => number): InfraPart {
  const p = part('intake', 'Sea Water Intake');
  const g = p.group;
  const X = -190;
  // the sea is 30 m below the floor and ~320 m away: a shore pump station lifts sea water up the slope through a pressure main
  let zShore = 142;
  for (let z = 142; z <= 520; z += 4) { zShore = z; if (groundY(X, z) <= SEA_Y + 1.5) break; }
  const gy = groundY(X, zShore - 12);
  const st = new THREE.Group();
  st.position.set(0, gy, 0);
  g.add(st);
  box(st, 22, 0.5, 16, m.concrete, X, -0.4, zShore - 12);
  building(st, m, { x: X, z: zShore - 12, w: 16, d: 10, h: 4.5, door: 'N', open: 'S', wall: col(0xcfd8dc), roof: blueRoof });
  pump(st, m, X - 3, zShore - 12, 0, 0.1, 1.1);
  pump(st, m, X + 3, zShore - 12, 0, 0.1, 1.1);
  const imp = box(st, 0.4, 0.4, 0.4, m.red, X - 2.5, 1.1, zShore - 10.8);
  every(anim, (t) => { imp.rotation.x = t * 9; });
  // suction pipe into the sea with a screen that keeps out fish, weed and plastic
  const suc = [V(X, gy + 0.8, zShore - 6), V(X, SEA_Y + 0.6, zShore + 2), V(X, SEA_Y - 1.4, zShore + 14)];
  pipe(g, suc, 0.4, m.pipe.raw);
  box(g, 3, 2.4, 0.3, m.steel, X, SEA_Y - 2.6, zShore + 14.5);
  signBoard(st, m, 'Sea Water Pump Station', X, zShore - 22, 12, 1.1, 2.4, 0);
  // pressure main up the slope to the pad (draped on the ground)
  const main: THREE.Vector3[] = [];
  for (let z = zShore - 14; z > 146; z -= 8) main.push(V(X, groundY(X, z) + 0.9, z));
  main.push(V(X, 1.2, 140), V(X, 1.2, 130));
  pipe(g, main, 0.4, m.pipe.raw);
  flow(anim, g, main, { color: 0x9fe3ff, speed: 3, spacing: 6, size: 0.3 });
  // surge tank inside the pad, then the feed pipe along the west edge to the reservoir
  cyl(g, 3, 6, m.casing, X, 0, 128, 20);
  cyl(g, 3.2, 0.3, m.steel, X, 6, 128, 20);
  const pts = [V(X - 3, 1.2, 128), V(-214, 1.2, 128), V(-214, 1.2, -35), V(-208, 1.2, -35)];
  pipe(g, pts, 0.38, m.pipe.raw);
  flow(anim, g, pts, { color: 0x9fe3ff, speed: 3, spacing: 4, size: 0.28 });
  signBoard(g, m, 'Sea Water Surge Tank', X + 12, 128, 11, 1.1, 2.4, 0);
  // solar panels for the pumps
  for (let i = 0; i < 6; i++) {
    const sp = box(st, 5, 0.12, 2.4, col(0x1b2a4a, 0.3, 0.5), X + 8, 1.3, zShore - 30 - i * 5);
    sp.rotation.x = -0.45;
    box(st, 0.15, 1.3, 0.15, m.steel, X + 8, 0, zShore - 29 - i * 5);
  }
  person(st, m, X + 10, 0, zShore - 18, m.yellow, 1.2, m.white);
  return p;
}

function ponds(m: Mats, anim: AnimSet): InfraPart {
  const p = part('ponds', 'Evaporation Ponds');
  const g = p.group;
  const waters = [wSea, wGreen, wBrown, wRed];
  const names = ['Reservoir R1: sea water 3 Be', 'Pond P1: green brine 6 Be', 'Pond P2: brine 12 Be', 'Pond P3: red brine 20 Be'];
  const [za, zb] = [ROW_A.z0, ROW_A.z1];
  POND_X.forEach(([x0, x1], i) => {
    pond(g, x0, x1, za, zb, waters[i]);
    signBoard(g, m, names[i], (x0 + x1) / 2, za - 6, 30, 1.6, 2.6, 0);
    if (i < 3) {
      const gx = x1 + 2;
      sluice(g, m, gx, -31, 'x');
      flow(anim, g, [V(x1 - 8, 0.3, -31), V(x1 + 6, 0.3, -31), V(POND_X[i + 1][0] + 8, 0.3, -31)], { color: 0xffffff, speed: 1.4, spacing: 3, size: 0.2 });
    }
  });
  // feed canal (z 10..18) fed by the transfer pump east of P3, running west past every crystallizer
  box(g, 248, 0.14, 8, wCanal, -88, 0, 14);
  for (const s of [-1, 1]) box(g, 248, 0.7, 1.4, bund, -88, 0, 14 + s * 4.7);
  const tp = pump(g, m, 36, -28, 0, 0, 1.3);
  void tp;
  box(g, 6, 3, 5, m.wall, 41, 0, -28);
  const bp = [V(34, 1.2, -28), V(30, 1.2, -28), V(30, 1.2, 14)];
  pipe(g, [V(32, 1.0, -28), V(32, 1.0, 14), V(30, 1.0, 14)], 0.3, m.pipe.settled);
  void bp;
  flow(anim, g, [V(32, 0.3, 14), V(-206, 0.3, 14)], { color: 0xfff1e8, speed: 2.2, spacing: 5, size: 0.22 });
  signBoard(g, m, 'Brine Feed Canal (25 Be)', 0, 14, 22, 1.2, 2.2, Math.PI);
  // crystallizer beds
  POND_X.forEach(([x0, x1], i) => {
    const water = i === 0 ? wBrine : crust;
    pond(g, x0, x1, ROW_B.z0, ROW_B.z1, water, i === 0 ? 0.1 : 0.12);
    sluice(g, m, (x0 + x1) / 2, 19.5, 'z');
    signBoard(g, m, `Crystallizer C${i + 1}`, (x0 + x1) / 2, ROW_B.z1 + 8, 22, 1.2, 2.2, Math.PI);
    if (i === 1) { // C2: thin crust, brine on top
      for (let k = 0; k < 5; k++) box(g, 40, 0.14, 16, col(0xfaf8f4, 1), (x0 + x1) / 2, 0.12, 36 + k * 15);
    }
    if (i === 2) { // C3: thick crust ready, raked into rows
      for (let k = 0; k < 6; k++) box(g, 3.0, 0.5, 84, saltHeap, x0 + 8 + k * 8.4, 0.1, 69);
    }
  });
  // bund road and salt heaps along the south bund (harvested salt waiting for the tractor)
  box(g, 280, 0.06, 6, col(0xa7a69c, 1), -70, 0, 122);
  for (const x of [-180, -125, -70]) frustum(g, 6, 6, 1.2, 1.2, 3.2, saltHeap, x, 0, 121);
  return p;
}

function harvest(m: Mats, anim: AnimSet): InfraPart {
  const p = part('harvest', 'Salt Harvesting');
  const g = p.group;
  // C4 is being harvested: a harvester machine scrapes the crust along the bed, workers pile it, a tractor with a trailer carries it away
  const h = new THREE.Group();
  box(h, 5.5, 1.6, 2.6, m.yellow, 0, 0.7, 0);
  box(h, 1.6, 1.4, 2.2, m.glass, 1.2, 2.3, 0);
  box(h, 1.2, 0.4, 3.4, m.steel, 3, 0.3, 0).rotation.z = -0.25;
  for (const dx of [-1.8, 1.8]) for (const dz of [-1.4, 1.4]) cylH(h, 0.55, 0.5, m.concreteDark, dx, 0.55, dz, 'z', 12);
  g.add(h);
  followLoop(anim, h, [[-18, 30], [-18, 108], [-8, 108], [-8, 30]], 1.1, 0.12);
  for (let k = 0; k < 4; k++) box(g, 3.4, 0.7, 84, saltHeap, -24 + k * 9, 0.1, 69);
  const workers: [number, number, number][] = [[-14, 60, 0], [10, 80, 3], [20, 50, 1.6]];
  for (const [x, z, r] of workers) person(g, m, x, 0.1, z, col(0xff6f00), r, col(0xf5e6b0));
  const w1 = person(g, m, 6, 0.1, 40, col(0x1565c0), 0, col(0xf5e6b0));
  followLoop(anim, w1, [[6, 40], [6, 105], [14, 105], [14, 40]], 0.8, 0.1);
  const tractor = new THREE.Group();
  box(tractor, 2.2, 1.6, 1.8, col(0x2e7d32, 0.6, 0.2), 1.6, 0.6, 0);
  box(tractor, 0.8, 1, 1, m.glass, 1.8, 2.1, 0);
  for (const dz of [-1.0, 1.0]) cylH(tractor, 0.7, 0.4, m.concreteDark, 1.6, 0.7, dz, 'z', 12);
  box(tractor, 4, 1.2, 2.2, m.steel, -1.8, 0.9, 0);
  box(tractor, 3.6, 0.7, 2, saltHeap, -1.8, 2.0, 0);
  for (const dz of [-1.1, 1.1]) cylH(tractor, 0.5, 0.3, m.concreteDark, -2.6, 0.5, dz, 'z', 10);
  g.add(tractor);
  followLoop(anim, tractor, [[10, 124], [72, 124], [72, 44], [94, 44], [94, 40], [68, 40], [68, 121], [10, 121]], 3, 0, 0);
  return p;
}

function wash(m: Mats, anim: AnimSet): InfraPart {
  const p = part('wash', 'Salt Wash Plant');
  const g = p.group;
  building(g, m, { x: 108, z: 40, w: 48, d: 40, h: 12, open: 'W', door: 'S', wall: col(0xb0bec5), roof: blueRoof });
  box(g, 6, 5, 6, m.steel, 90, 0.2, 30); // feed hopper
  frustum(g, 7, 7, 2, 2, 3, m.steel, 90, 5.2, 30);
  const scr = cylH(g, 1.3, 14, m.steel, 104, 2.4, 30, 'x', 14);
  scr.rotation.z = Math.PI / 2 - 0.12;
  cyl(g, 4, 5, m.casing, 118, 0.2, 30, 20); // wash tank (saturated brine)
  for (const dx of [-2, 0, 2]) { cyl(g, 0.7, 3.5, m.steel, 112 + dx * 2, 0.2, 48, 12); frustum(g, 1.4, 1.4, 0.3, 0.3, 2.2, m.steel, 112 + dx * 2, 0.2 - 2.2, 48); }
  const cf = cyl(g, 1.8, 2.8, m.motor, 124, 0.2, 48, 16);
  void cf;
  const bars = new THREE.Group();
  box(bars, 3.4, 0.25, 0.5, m.white, 0, 2.9, 0);
  bars.position.set(124, 0.2, 48);
  g.add(bars);
  spin(anim, bars, 'y', 5);
  const conv = box(g, 40, 0.5, 1.2, dark, 150, 0.2, 40);
  conv.position.y = 3.8;
  const salt: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) salt.push(box(g, 1, 0.6, 0.9, saltHeap, 130, 4.1, 40));
  every(anim, (t) => { salt.forEach((s, i) => { s.position.x = 130 + ((t * 2 + i * 3.4) % 40); }); });
  for (const x of [133, 160, 185]) box(g, 0.4, 3.8, 0.4, m.steel, x, 0, 40);
  signBoard(g, m, 'Wash Plant: saturated brine wash', 108, 66, 20, 1.2, 2.2, 0);
  person(g, m, 100, 0.2, 56, m.yellow, 0, m.white);
  return p;
}

function stockpile(m: Mats, anim: AnimSet): InfraPart {
  const p = part('stock', 'Salt Stockpile');
  const g = p.group;
  box(g, 76, 0.05, 66, col(0x9b9a92, 1), 177.5, 0, 43);
  for (const [x, z, s] of [[155, 52, 1], [180, 58, 1.2], [200, 40, 0.9]] as const) frustum(g, 16 * s, 16 * s, 2, 2, 9 * s, saltHeap, x, 0, z);
  frustum(g, 12, 12, 2, 2, 7, saltHeap, 170, 0, 25);
  const ld = new THREE.Group();
  box(ld, 5, 1.4, 2.6, m.yellow, 0, 0.7, 0);
  box(ld, 1.6, 1.2, 2.2, m.glass, -0.6, 2, 0);
  box(ld, 1.6, 0.9, 2.8, m.steel, 3.1, 0.5, 0);
  for (const dx of [-1.6, 1.6]) for (const dz of [-1.5, 1.5]) cylH(ld, 0.75, 0.6, m.concreteDark, dx, 0.75, dz, 'z', 12);
  g.add(ld);
  followLoop(anim, ld, [[148, 30], [205, 30], [205, 22], [148, 22]], 2.2, 0, 0);
  signBoard(g, m, 'Washed Salt Stockpile', 178, 76, 18, 1.2, 2.2, 0);
  return p;
}

function refinery(m: Mats, anim: AnimSet): InfraPart {
  const p = part('refine', 'Refinery and Packing');
  const g = p.group;
  building(g, m, { x: 125, z: -65, w: 70, d: 70, h: 14, open: 'S', door: 'W', wall: col(0xb0bec5), roof: blueRoof });
  // feed hopper + crusher + bucket elevator
  frustum(g, 6, 6, 2, 2, 3, m.steel, 100, 0.2, -90);
  box(g, 4, 3.4, 4, m.casing, 100, 0.2, -82);
  box(g, 1.6, 12, 1.6, m.steel, 106, 0.2, -82);
  box(g, 14, 0.5, 1.2, dark, 112, 11.5, -82).rotation.z = 0;
  // rotary dryer (drum turns, stripes show it) + hot air + exhaust stack with a white plume
  const drum = new THREE.Group();
  cylH(drum, 1.9, 16, m.casing, 0, 0, 0, 'x', 20);
  for (let i = 0; i < 4; i++) { const s = new THREE.Group(); s.rotation.x = (i * Math.PI) / 2; box(s, 16, 0.2, 0.5, m.red, 0, 1.9, 0); drum.add(s); }
  drum.position.set(122, 3.4, -82);
  g.add(drum);
  spin(anim, drum, 'x', 0.9);
  for (const dx of [-5, 5]) box(g, 1.2, 1.4, 4, m.concreteDark, 122 + dx, 0.2, -82);
  cyl(g, 1.2, 4.5, m.steel, 112, 0.2, -78, 14); // hot air blower
  cyl(g, 0.9, 20, m.chimney, 136, 0.2, -78, 12);
  plume(anim, g, 136, 20.2, -78, { count: 4, rise: 8, life: 3, size0: 0.8, size1: 2.6, windX: 3, windZ: 1, spread: 0.6, opacity: 0.3, color: 0xeeeeee });
  // vibrating screen, iodiser (KIO3 tank, drip pipe, mixer), bagging machine, conveyor with moving packets
  box(g, 6, 1.6, 3, m.motor, 140, 2.2, -82);
  for (const dx of [-2, 2]) box(g, 0.3, 2, 0.3, m.steel, 140 + dx, 0.2, -82);
  cyl(g, 1.1, 2.6, col(0xfff176, 0.5), 148, 0.2, -70, 14); // KIO3 solution tank
  pipe(g, [V(148, 2.8, -70), V(148, 5, -70), V(150, 5, -66)], 0.1, m.pipe.chemical);
  box(g, 4.4, 2.2, 3, m.steel, 150, 0.2, -66);
  box(g, 3.2, 5.6, 3.2, m.white, 140, 0.2, -52); // bagging machine
  box(g, 3.4, 0.4, 3.4, m.red, 140, 5.8, -52);
  box(g, 44, 0.4, 1.4, dark, 118, 1.2, -45);
  const packets: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) packets.push(box(g, 0.5, 0.18, 0.35, col(0xffffff, 0.5), 100, 1.65, -45));
  every(anim, (t) => { packets.forEach((k, i) => { k.position.x = 96 + ((t * 1.4 + i * 5) % 44); }); });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) box(g, 1.6, 1.1, 1.2, col(0xf8f4e8, 0.9), 104 + c * 2, 0.2 + r * 1.1, -34);
  for (const [x, z, a] of [[104, -58, 0], [132, -60, 1.6], [142, -44, 3]] as const) person(g, m, x, 0.2, z, col(0x1565c0), a, m.white);
  // refined salt silos
  for (const [x, z] of [[100, -108], [110, -108]]) { cyl(g, 3.6, 16, m.steel, x, 0.2, z, 20); frustum(g, 7.2, 7.2, 1, 1, 2, m.steel, x, 0.2 - 2, z); }
  signBoard(g, m, 'Refinery: crush, dry, screen, iodise, pack', 125, -28, 28, 1.3, 2.4, 0);
  stairs(g, m, 135, 0.2, -102, 6, 1.4, 0, m.steel);
  return p;
}

function warehouse(m: Mats, anim: AnimSet): InfraPart {
  const p = part('store', 'Warehouse and Dispatch');
  const g = p.group;
  building(g, m, { x: 190, z: -65, w: 48, d: 70, h: 12, open: 'S', door: 'W', wall: col(0xcfd8dc), roof: blueRoof });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) box(g, 4, 1.8 + (c % 2) * 0.9, 3, col(0xf5efe2, 0.95), 172 + c * 5.8, 0.2, -88 + r * 7);
  box(g, 150, 0.06, 20, asph, 140, 0, -17); // dispatch road + apron (z -27..-7)
  for (const x of [172, 184, 196]) box(g, 7, 0.4, 0.4, m.yellow, x, 0.1, -28);
  const t1 = truck(m, m.motor, col(0xe3e3de), 10), t2 = truck(m, col(0xc62828), col(0xeeeeee), 10);
  g.add(t1, t2);
  const loop: [number, number][] = [[68, -138], [68, -12], [200, -12], [200, -22], [72, -22], [72, -138]];
  followLoop(anim, t1, loop, 4, 0, 0);
  followLoop(anim, t2, loop, 4, 0, 160);
  signBoard(g, m, 'Warehouse and Dispatch', 190, -28, 20, 1.2, 2.2, 0);
  return p;
}

function offices(m: Mats, anim: AnimSet): InfraPart {
  const p = part('office', 'Gate, Office and Laboratory');
  const g = p.group;
  box(g, 10, 0.06, 280, asph, 70, 0, 0);
  box(g, 0.25, 0.04, 276, m.yellow, 70, 0.06, 0);
  // weighbridge just inside the gate: steel deck, scale house, display
  box(g, 4, 0.22, 18, m.steel, 70, 0.0, -116);
  box(g, 4, 3, 3.4, m.wall, 80, 0, -116);
  box(g, 4.4, 0.25, 3.8, m.roof, 80, 3, -116);
  box(g, 1.8, 0.7, 0.15, col(0x00e676, 0.3, 0.2), 78, 2.4, -114.2);
  signBoard(g, m, 'Weighbridge 60 t', 62, -116, 10, 1, 2.2, Math.PI / 2);
  building(g, m, { x: 40, z: -114, w: 38, d: 28, h: 9, floors: 2, door: 'S', wall: col(0xe6e2d6), roof: blueRoof });
  signBoard(g, m, 'Admin Office', 40, -98, 12, 1.1, 10, 0);
  building(g, m, { x: -20, z: -118, w: 28, d: 16, h: 4.5, door: 'S', wall: col(0xf0ebe0), roof: blueRoof });
  for (let i = 0; i < 5; i++) cyl(g, 0.25, 0.7, col(0xbbdefb, 0.2, 0.1, 0.8), -30 + i * 1.6, 1.0, -122, 10); // lab flasks
  signBoard(g, m, 'Quality Laboratory', -20, -108, 14, 1.1, 5.5, 0);
  // workshop + generator
  building(g, m, { x: -90, z: -118, w: 30, d: 16, h: 6, door: 'S', wall: col(0xb0bec5), roof: blueRoof });
  signBoard(g, m, 'Maintenance Workshop', -90, -108, 16, 1.1, 6.5, 0);
  box(g, 6, 3, 3, m.motor, -60, 0, -118);
  signBoard(g, m, 'Standby Generator', -60, -111, 10, 1, 3.6, 0);
  // street lights along the main road and the pond road
  lampsAlong(g, m, 66, -130, 66, 135, 30, 1);
  lampsAlong(g, m, -200, 120, 60, 120, 40, -1);
  // bittern tanks with a drain pipe from the crystallizers
  for (const z of [50, 68]) { cyl(g, 5, 8, m.casing, 52, 0, z, 24); cyl(g, 5.2, 0.4, m.steel, 52, 8, z, 24); }
  const bp = [V(30, 0.8, 100), V(46, 0.8, 100), V(46, 0.8, 50), V(47, 0.8, 50)];
  pipe(g, bp, 0.25, m.pipe.sludge);
  flow(anim, g, bp, { color: 0xb06a3a, speed: 1.6, spacing: 5, size: 0.2 });
  signBoard(g, m, 'Bittern Tanks (MgCl2, KCl)', 52, 82, 16, 1.2, 2.2, 0);
  const f = part('fence', 'Fence and Drive');
  padFence(f.group, m, PAD, GATE_X, 14, 'N');
  sideGate(f.group, m, anim, GATE_X, PAD.minZ + 1, 14, 'EVC Salt Works', 'N');
  return Object.assign(p, { extra: f });
}

const LABELS: [string, number, number, number][] = [
  ['Sea Water Intake', -190, 8, 131], ['Reservoir R1 (3 Be)', -180, 6, -31], ['Pre-concentration Ponds', -60, 6, -31], ['Crystallizer Beds', -90, 6, 69],
  ['Salt Harvest', -13, 6, 70], ['Wash Plant', 108, 15, 40], ['Salt Stockpile', 178, 12, 43], ['Refinery and Packing', 125, 17, -65],
  ['Warehouse', 190, 15, -65], ['Admin Office', 40, 11, -114], ['Laboratory', -20, 8, -118], ['Bittern Tanks', 52, 11, 59], ['Weighbridge', 72, 5, -116],
];

export const saltWorksDef: InfrastructureDef = {
  id: 'salt',
  nameBn: 'Solar Salt Works',
  category: 'chemical',
  create: (o) => createSite({
    id: 'salt', nameBn: 'Solar Salt Works', category: 'chemical', pad: PAD, labels: LABELS, voice: saltWorksVoice, ground: 'gravel',
    parts: (m, anim, _site, opts) => {
      const ps = [intake(m, anim, opts.groundY), ponds(m, anim), harvest(m, anim), wash(m, anim), stockpile(m, anim), refinery(m, anim), warehouse(m, anim)];
      const off = offices(m, anim) as InfraPart & { extra: InfraPart };
      ps.push(off, off.extra);
      const d = part('drive', 'Access Drive');
      accessDrive(d.group, m, opts.groundY, { x: GATE_X, z: PAD.minZ, dx: 0, dz: -1, half: 6 }, { x: GATE_X, z: -200, dx: 0, dz: 1, half: 8 });
      ps.push(d);
      return ps;
    },
    stops: [
      { id: 'intro', title: 'Solar Salt Works', az: 200, el: 38, dist: 420, target: [0, 0, 0] },
      { id: 'intake', part: 'intake', title: 'Sea Water Intake', az: 200, el: 22, dist: 60, target: [-190, 1, 135] },
      { id: 'ponds', part: 'ponds', title: 'Evaporation Ponds', az: 190, el: 28, dist: 170, target: [-90, 0, -31] },
      { id: 'crystal', part: 'ponds', title: 'Crystallizer Beds', az: 170, el: 30, dist: 150, target: [-90, 0, 70] },
      { id: 'harvest', part: 'harvest', title: 'Harvesting the Salt', az: 130, el: 22, dist: 70, target: [-8, 1, 70] },
      { id: 'wash', part: 'wash', title: 'Wash Plant', az: 270, el: 20, dist: 80, target: [108, 3, 40] },
      { id: 'stock', part: 'stock', title: 'Salt Stockpile', az: 190, el: 22, dist: 90, target: [178, 3, 43] },
      { id: 'refine', part: 'refine', title: 'Refinery: Crushing and Drying', az: 175, el: 18, dist: 90, target: [118, 4, -75] },
      { id: 'iodise', part: 'refine', title: 'Iodisation and Packing', az: 175, el: 18, dist: 55, target: [142, 3, -58] },
      { id: 'store', part: 'store', title: 'Warehouse and Weighbridge', az: 200, el: 22, dist: 120, target: [150, 3, -30] },
      { id: 'bittern', part: 'office', title: 'Bittern Tanks', az: 120, el: 20, dist: 50, target: [52, 4, 59] },
      { id: 'lab', part: 'office', title: 'Quality Laboratory', az: 190, el: 20, dist: 50, target: [-20, 2, -118] },
    ],
  }, o),
};

export const createSaltWorks = saltWorksDef.create;
