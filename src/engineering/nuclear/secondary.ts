import * as THREE from 'three';
import type { InfraPart } from '../core/types';
import type { Mats } from '../core/materials';
import type { AnimSet } from '../core/anim';
import { flow, spin } from '../core/anim';
import { box, building, cyl, cylH, lightPole, pipe, pump, road, V } from '../core/prims';
import { L, LOOP, polar } from './layout';
import type { NMats } from './ctx';

type Pt = [number, number, number];
const vs = (pts: Pt[]): THREE.Vector3[] => pts.map((p) => V(p[0], p[1], p[2]));

/**
 * N-5: secondary side. Steam from the four steam generators -> main steam header -> HP turbine -> moisture separator reheaters -> two LP turbines
 * -> generator (one shaft, the rotor turns) -> condenser. Condensate pump -> feedwater heater -> deaerator -> feed pump -> feedwater ring -> back to the steam generators.
 * White dots = steam, teal dots = feedwater. The secondary water never touches the reactor water.
 * Hook points for N-6: condenser cooling-water boxes at both ends (x 31 and x 60, z -35).
 */
export function buildSecondary(m: Mats, n: NMats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'secondary';
  const H = L.hall;
  const Y = L.shaft.y;
  const Z = H.z;
  const hx = H.x;

  // ---- hall, deck ("table") on columns, apron road along the south side
  building(g, m, { x: H.x, z: H.z, w: H.w, d: H.d, h: H.h, open: 'S', door: 'N' });
  box(g, 58, 1.2, 8, m.concrete, hx, 7.8, Z);
  for (const dx of [-26, -13, 0, 13, 26]) for (const dz of [-4, 4]) box(g, 1.4, 7.8, 1.4, m.concrete, hx + dx, 0, Z + dz);
  road(g, m.asphalt, 0, -14, 82, -14, 6);
  for (let x = 14; x < 80; x += 22) lightPole(g, m, x, -10.5, -1);

  // ---- condenser under the LP turbines, with cooling-water boxes at both ends (the cooling tower connects in N-6)
  box(g, 29, 6.5, 6.4, n.condenser, 45.5, 1.2, Z);
  for (const x of [31, 60]) box(g, 1.4, 5.5, 5.6, n.vesselDark, x + (x < 40 ? -0.7 : 0.7), 1.2, Z);

  // ---- turbines: translucent casings so the spinning discs can be seen
  const hp = { x: 25, len: 7, r: 1.9 };
  const lp1 = { x: 39, len: 9, r: 3.2 };
  const lp2 = { x: 53, len: 9, r: 3.2 };
  cylH(g, hp.r, hp.len, n.casing, hp.x, Y, Z, 'x', 24);
  cylH(g, lp1.r, lp1.len, n.casing, lp1.x, Y, Z, 'x', 28);
  cylH(g, lp2.r, lp2.len, n.casing, lp2.x, Y, Z, 'x', 28);
  box(g, 2.4, 1.8, 2.4, m.steel, hp.x, Y + hp.r, Z); // control valve chest
  for (const x of [21, 32.5, 46, 60.5]) box(g, 1.2, 1.1, 3, m.steel, x, 8.9, Z); // bearings

  // ---- rotor: shaft + blade discs + generator exciter (turns about x)
  const rotor = new THREE.Group();
  rotor.position.set(hx, Y, Z);
  g.add(rotor);
  cylH(rotor, 0.6, 62, m.steel, 0, 0, 0, 'x', 16);
  const disc = (x: number, r: number): void => {
    cylH(rotor, r, 0.22, n.blade, x, 0, 0, 'x', 28);
    const fin = box(rotor, 0.12, r, 0.5, n.blade, x, 0, 0);
    fin.position.set(x, r / 2, 0);
    const holder = new THREE.Group();
    holder.rotation.x = x * 0.9;
    holder.add(fin);
    rotor.add(holder);
  };
  for (let i = 0; i < 5; i++) disc(hp.x - hx - 2.4 + i * 1.2, 0.9 + i * 0.12);
  for (const c of [lp1.x - hx, lp2.x - hx]) for (let i = 0; i < 4; i++) { disc(c - 1.0 - i * 0.9, 1.8 + i * 0.3); disc(c + 1.0 + i * 0.9, 1.8 + i * 0.3); }
  cylH(rotor, 1.0, 2, n.vesselDark, 29.5, 0, 0, 'x', 20); // exciter
  box(rotor, 0.3, 2.1, 0.4, m.yellow, 29.5, 0, 0);
  spin(anim, rotor, 'x', 5.5);
  // generator body (stationary) around the end of the shaft
  cylH(g, 2.5, 13, n.generator, 69, Y, Z, 'x', 28);
  for (let k = 0; k < 6; k++) cylH(g, 2.62, 0.25, n.vesselDark, 64 + k * 2, Y, Z, 'x', 28);
  box(g, 3, 1.6, 2.4, m.steel, 69, Y + 2.5, Z); // terminal box

  // ---- moisture separator reheaters: two horizontal vessels either side of the turbine deck
  for (const dz of [-8, 8]) {
    cylH(g, 2.0, 18, n.condenser, 46, 3.4, Z + dz, 'x', 24);
    for (const x of [40, 52]) box(g, 1.0, 1.4, 3.2, m.concreteDark, x, 0, Z + dz);
  }

  // ---- feedwater train (south-west corner of the hall): condensate pump, feedwater heater, deaerator, feed pump
  pump(g, m, 29, -23, 0, 0, 1);
  pump(g, m, 29, -27.5, 0, 0, 1);
  cylH(g, 0.9, 9, n.condenser, 22.5, 2.4, -23, 'x', 18); // feedwater heater
  cylH(g, 1.5, 12, n.condenser, 22, 14, -25.5, 'x', 20); // deaerator tank high up
  for (const x of [18, 26]) box(g, 0.8, 11.5, 0.8, m.steel, x, 0, -25.5);

  // ---- generator step-up transformer outside the east wall, joined by a bus duct
  box(g, 7, 6, 6, n.transformer, 86, 0, Z);
  for (const dz of [-1.8, 0, 1.8]) cyl(g, 0.35, 3, m.concreteDark, 86, 6, Z + dz, 8);
  box(g, 9, 1.2, 1.2, m.steel, 79.5, 4.6, Z + 2.8);
  box(g, 1.2, 6.4, 1.2, m.steel, 75.2, 4.6, Z + 2.8);

  // ---- main steam: SG top -> own height -> east at x -30 -> header -> over the spine -> hall -> HP turbine
  const steamHeader: Pt[] = [[-30, 24, -38], [11, 24, -38], [11, 13.5, -38], [25, 13.5, -38], [25, 13.5, Z], [25, Y + hp.r, Z]];
  for (let i = 0; i < LOOP.count; i++) {
    const sg = polar(LOOP.sgRho, LOOP.a0 + (i * Math.PI * 2) / LOOP.count + LOOP.sgOff, 0);
    const y = 29.4 + i * 0.4;
    const branch: Pt[] = [[sg[0], 24.5, sg[2]], [sg[0], y, sg[2]], [-30, y, sg[2]], [-30, y, -38], [-30, 24, -38]];
    pipe(g, vs(branch), 0.55, n.steamPipe);
    flow(anim, g, vs([...branch, ...steamHeader.slice(1)]), { color: 0xeaf4ff, speed: 6, spacing: 3, size: 0.3 });
  }
  pipe(g, vs(steamHeader), 0.9, n.steamPipe);
  // header bridge over the spine: two legs outside the road, a cross beam
  for (const x of [-6.5, 6.5]) box(g, 0.8, 24, 0.8, m.steel, x, 0, -38);
  box(g, 14, 0.7, 0.8, m.steel, 0, 23.3, -38);

  // ---- steam path inside the hall: HP exhaust -> MSRs -> LP turbines
  const hpOut: Pt[][] = [-1, 1].map((s) => [[28.5, Y, Z], [32.5, Y, Z], [32.5, Y, Z + s * 8], [32.5, 3.4, Z + s * 8], [37, 3.4, Z + s * 8]]);
  const msrOut: Pt[][] = [
    [[55, 3.4, Z - 8], [55, 16.5, Z - 8], [lp1.x, 16.5, Z - 8], [lp1.x, 16.5, Z], [lp1.x, Y + lp1.r + 0.2, Z]],
    [[55, 3.4, Z + 8], [55, 16.5, Z + 8], [lp2.x, 16.5, Z + 8], [lp2.x, 16.5, Z], [lp2.x, Y + lp2.r + 0.2, Z]],
  ];
  for (const pts of [...hpOut, ...msrOut]) pipe(g, vs(pts), 0.5, n.steamPipe);
  for (let i = 0; i < 2; i++) flow(anim, g, vs([...hpOut[i], [55, 3.4, hpOut[i][4][2]], ...msrOut[i].slice(1)]), { color: 0xeaf4ff, speed: 5, spacing: 3, size: 0.26 });

  // ---- feedwater: hotwell -> condensate pump -> heater -> deaerator -> feed pump -> over the spine -> feedwater ring -> steam generators
  const fwPlant: Pt[] = [
    [31, 2.2, Z], [29, 2.2, Z], [29, 2.2, -23], [18, 2.4, -23], [15.4, 2.4, -23], [15.4, 2.4, -25.5], [15.4, 14, -25.5], [27, 14, -25.5],
    [27, 3, -25.5], [29, 3, -25.5], [29, 2.2, -27.5], [29, 2.2, -29.5], [15, 2.2, -29.5], [15, 9.5, -29.5], [-42.3, 9.5, -29.5], [-42.3, 14, -29.5], [-42.3, 14, Z],
  ];
  pipe(g, vs(fwPlant), 0.4, n.feedPipe);
  for (const x of [-6.5, 6.5]) box(g, 0.7, 9.5, 0.7, m.steel, x, 0, -29.5);
  const arc = (from: number, to: number): Pt[] => {
    const pts: Pt[] = [];
    const k = Math.max(2, Math.ceil(Math.abs(to - from) / 0.12));
    for (let i = 0; i <= k; i++) pts.push(polar(17.7, from + ((to - from) * i) / k, 14));
    return pts;
  };
  const a1 = LOOP.a0 + LOOP.sgOff;
  const north = arc(0, a1 + Math.PI / 2); // loop 0 .. loop 1
  const south = arc(0, a1 + Math.PI - 2 * Math.PI); // loop 3 .. loop 2 (going the other way round)
  pipe(g, vs(north), 0.35, n.feedPipe);
  pipe(g, vs(south), 0.35, n.feedPipe);
  for (let i = 0; i < LOOP.count; i++) {
    const a = LOOP.a0 + (i * Math.PI * 2) / LOOP.count + LOOP.sgOff;
    pipe(g, vs([polar(17.7, a, 14), polar(16.6, a, 14)]), 0.3, n.feedPipe); // feed nozzle on the steam drum
  }
  flow(anim, g, vs(fwPlant), { color: 0x5ee0d6, speed: 4, spacing: 2.6, size: 0.24 });
  flow(anim, g, vs(north), { color: 0x5ee0d6, speed: 4, spacing: 2.6, size: 0.22 });
  flow(anim, g, vs(south), { color: 0x5ee0d6, speed: 4, spacing: 2.6, size: 0.22 });

  return { id: 'secondary', nameBn: 'Secondary Side: Steam Lines, Turbine Hall, Generator, Condenser, Feedwater', group: g };
}
