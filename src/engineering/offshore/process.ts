import * as THREE from 'three';
import type { InfraPart } from '../core/types';
import type { Mats } from '../core/materials';
import { box, cyl, cylH, pipe, pump, sphere, V } from '../core/prims';
import { every, flow, plume, spin, type AnimSet } from '../core/anim';
import { DK, P, PL } from './layout';
import { strut, type OMats } from './ctx';

const Y = (dy: number): number => DK + dy;

/**
 * Wells, drilling derrick and the production process on the deck: Christmas trees, test + production separators, gas scrubber, compressor, export pump, two gas turbine
 * generators, flare knock-out drum, the pipes between them and the flow dots (oil / gas / well fluid) that show what moves where.
 */
export function buildProcess(mats: Mats, om: OMats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'process';
  const pg = new THREE.Group();
  pg.position.set(PL.x, 0, PL.z);
  g.add(pg);

  // ---------------------------------------------------------------- wells (Christmas trees)
  for (const x of P.wellX) {
    for (const z of P.wellZ) {
      cyl(pg, 0.55, 0.9, mats.steel, x, DK, z, 14);
      box(pg, 0.8, 1.8, 0.6, om.wellhead, x, Y(0.9), z);
      cyl(pg, 0.25, 0.6, om.wellhead, x, Y(2.7), z, 10);
      cyl(pg, 0.18, 0.3, om.wheel, x, Y(3.3), z, 8);
      cylH(pg, 0.2, 1.4, om.wellhead, x, Y(2.0), z, 'x', 10); // wing valve body
      cyl(pg, 0.3, 0.12, om.wheel, x + 0.75, Y(2.3), z, 10); // hand wheel
    }
  }
  // well fluid: each tree's wing valve -> the header at x = -3.2 -> the test + production separator inlet
  const wy = Y(2.0);
  const branchFlows: THREE.Vector3[][] = [];
  for (const z of P.wellZ) {
    const a = [V(-7.3, wy, z), V(-3.2, wy, z)];
    const b = [V(-11.3, wy, z), V(-10.0, wy, z + 1.3), V(-3.2, wy, z + 1.3)];
    pipe(pg, a, 0.2, om.pipeMulti);
    pipe(pg, b, 0.2, om.pipeMulti);
    branchFlows.push(a, b);
  }
  const header = [V(-3.2, wy, 7.3), V(-3.2, wy, P.sep1.z), V(P.sep1.x - P.sep1.len / 2, Y(2.4), P.sep1.z)];
  pipe(pg, header, 0.3, om.pipeMulti);
  for (const pts of branchFlows) flow(anim, pg, pts, { color: 0xc67c3a, speed: 2.5, spacing: 1.6, size: 0.12 });
  flow(anim, pg, header, { color: 0xc67c3a, speed: 3, spacing: 1.8, size: 0.2 });

  // ---------------------------------------------------------------- drilling derrick
  {
    const D = P.derrick;
    const dg = new THREE.Group();
    dg.position.set(D.x, 0, D.z);
    pg.add(dg);
    const floorY = DK + D.floor;
    // substructure: 4 posts + the drill floor
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(dg, 0.7, D.floor, 0.7, om.beam, sx * (D.base - 0.4), DK, sz * (D.base - 0.4));
    box(dg, 2 * D.base + 2, 0.6, 2 * D.base + 2, om.deckGrate, 0, floorY - 0.6, 0);
    // derrick legs (4) with horizontal rungs and alternating diagonals
    const topY = floorY + D.h;
    const leg = (sx: number, sz: number, y: number): THREE.Vector3 => {
      const t = (y - floorY) / D.h;
      const r = D.base + (D.top - D.base) * t;
      return V(sx * r, y, sz * r);
    };
    const corners: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [sx, sz] of corners) strut(dg, leg(sx, sz, floorY), leg(sx, sz, topY), 0.3, om.derrick, 8);
    const nLev = 8;
    for (let i = 0; i <= nLev; i++) {
      const y = floorY + (D.h * i) / nLev;
      for (let k = 0; k < 4; k++) {
        const a = corners[k];
        const b = corners[(k + 1) % 4];
        strut(dg, leg(a[0], a[1], y), leg(b[0], b[1], y), 0.14, om.derrick, 6);
        if (i < nLev) {
          const y1 = floorY + (D.h * (i + 1)) / nLev;
          const flip = (i + k) % 2 === 0;
          strut(dg, leg(flip ? a[0] : b[0], flip ? a[1] : b[1], y), leg(flip ? b[0] : a[0], flip ? b[1] : a[1], y1), 0.09, om.derrickWhite, 6);
        }
      }
    }
    // crown block + red beacon
    box(dg, 3.2, 1.5, 3.2, om.derrick, 0, topY, 0);
    box(dg, 0.5, 0.5, 0.5, om.lampRed, 0, topY + 1.5, 0);
    // top drive (moves up and down) with a spinning kelly; the drill string follows it
    const drive = new THREE.Group();
    dg.add(drive);
    box(drive, 1.5, 2.6, 1.5, om.wheel, 0, -0.6, 0);
    const kelly = new THREE.Group();
    kelly.position.y = -1.9;
    drive.add(kelly);
    box(kelly, 1.0, 0.12, 0.32, om.pipeString, 0, 0, 0);
    box(kelly, 0.32, 0.12, 1.0, om.pipeString, 0, 0, 0);
    spin(anim, kelly, 'y', 4);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1, 10), om.pipeString);
    dg.add(str);
    // rotary table in the drill floor
    cyl(dg, 1.3, 0.3, om.beam, 0, floorY, 0, 16);
    every(anim, (t) => {
      const dy = floorY + 12 + 8 + 8 * Math.sin((t * Math.PI * 2) / 18); // stylised: block travels 16 m
      drive.position.y = dy;
      const len = dy - 1.9 - (floorY + 0.3);
      str.scale.y = Math.max(0.1, len);
      str.position.y = floorY + 0.3 + Math.max(0.1, len) / 2;
    });
    // mud pit tanks and pumps beside the derrick (they pump drilling mud down the pipe and back)
    box(dg, 4.2, 2.6, 2.4, om.separator, 0, 0, -D.base - 3.3);
  }

  // ---------------------------------------------------------------- separators (horizontal vessels) and the gas scrubber
  const vessel = (x: number, z: number, len: number, r: number, mat: THREE.Material): number => {
    const yc = Y(r + 0.9);
    cylH(pg, r, len, mat, x, yc, z, 'x', 20);
    sphere(pg, r, mat, x - len / 2, yc, z);
    sphere(pg, r, mat, x + len / 2, yc, z);
    for (const o of [-len / 3, len / 3]) box(pg, 0.8, 0.9, r * 1.6, om.beam, x + o, DK, z);
    return yc;
  };
  const s1 = P.sep1;
  const y1 = vessel(s1.x, s1.z, s1.len, s1.r, om.separator);
  const s2 = P.sep2;
  vessel(s2.x, s2.z, s2.len, s2.r, om.separator);
  // level gauge on the production separator: the three liquids in layers (water below, oil above it, gas on top)
  const gx = s1.x + 0.5;
  const gz = s1.z + s1.r + 0.18;
  box(pg, 0.3, 2.7, 0.14, om.separatorGlass, gx, y1 - 1.35, gz);
  box(pg, 0.2, 0.8, 0.1, om.pipeWater, gx, y1 - 1.3, gz + 0.02);
  box(pg, 0.2, 1.0, 0.1, om.pipeOil, gx, y1 - 0.5, gz + 0.02);
  box(pg, 0.2, 0.7, 0.1, om.anode, gx, y1 + 0.5, gz + 0.02);
  // gas scrubber (vertical)
  const sc = P.scrubber;
  cyl(pg, sc.r, sc.h, om.scrubber, sc.x, Y(0.6), sc.z, 20);
  sphere(pg, sc.r, om.scrubber, sc.x, Y(0.6 + sc.h), sc.z);
  box(pg, 2.6, 0.6, 2.6, om.beam, sc.x, DK, sc.z);
  // compressor skid: compressor + motor on a base frame
  const c = P.compressor;
  box(pg, c.w, 0.4, c.d, om.beam, c.x, DK, c.z);
  box(pg, 3.4, 2.4, 2.6, om.compressor, c.x - 1.9, Y(0.4), c.z);
  cylH(pg, 1.05, 3.4, om.wheel, c.x + 2.1, Y(1.6), c.z, 'x', 18);
  cylH(pg, 0.35, 0.9, om.pipeString, c.x, Y(1.6), c.z, 'x', 10);

  // ---------------------------------------------------------------- pipes: gas, oil, produced water not shown (cleaned and discharged below the surface)
  // gas: separator top -> scrubber -> compressor -> gas riser
  const gasA = [V(8, Y(3.9), s1.z), V(8, Y(6.8), s1.z), V(sc.x, Y(6.8), s1.z), V(sc.x, Y(6.2), s1.z)];
  const gasB = [V(sc.x + 1, Y(4.5), sc.z), V(16.5, Y(4.5), sc.z), V(16.5, Y(4.5), c.z - 0.5), V(16.5, Y(3.1), c.z - 0.5)];
  const gasC = [V(12.5, Y(1.2), c.z - c.d / 2), V(12.5, Y(1.2), -13.5), V(12.5, Y(0.7), -14.5), V(P.gasRiser.x, Y(0.7), -14.5), V(P.gasRiser.x, Y(0.7), P.gasRiser.z)];
  for (const pts of [gasA, gasB, gasC]) {
    pipe(pg, pts, 0.22, om.pipeGas);
    flow(anim, pg, pts, { color: 0xfff176, speed: 3.5, spacing: 1.4, size: 0.14 });
  }
  // oil: separator bottom -> export pump -> oil riser
  const oilA = [V(3, Y(0.5), s1.z), V(3, Y(0.5), -12.6)];
  const oilB = [V(3, Y(0.7), -14.5), V(P.oilRiser.x, Y(0.7), -14.5), V(P.oilRiser.x, Y(0.7), P.oilRiser.z)];
  box(pg, 0.5, 1.0, 0.5, om.pipeOil, 3, Y(0.5), s1.z); // outlet nozzle
  pipe(pg, oilA, 0.26, om.pipeOil);
  pump(pg, mats, 3, -13.6, 0, DK, 1);
  pipe(pg, oilB, 0.26, om.pipeOil);
  flow(anim, pg, [...oilA, ...oilB], { color: 0xff9a3c, speed: 2.6, spacing: 1.5, size: 0.16 });

  // ---------------------------------------------------------------- gas turbine generators: they burn part of the gas to power the platform
  for (const t of P.turbines) {
    box(pg, 6, 0.5, 3.4, om.beam, t.x, DK, t.z);
    box(pg, 2.6, 2.4, 2.4, om.gasTurbine, t.x - 1.7, Y(0.5), t.z);
    cylH(pg, 0.95, 2.4, om.gasTurbine, t.x + 0.3, Y(1.7), t.z, 'x', 16);
    box(pg, 2.0, 2.2, 2.2, om.compressor, t.x + 2.0, Y(0.5), t.z);
    box(pg, 1.6, 1.0, 2.0, om.stack, t.x - 1.7, Y(2.9), t.z); // air intake hood
    cyl(pg, 0.6, 6.5, om.stack, t.x + 0.8, Y(2.6), t.z, 12);
    plume(anim, pg, t.x + 0.8, Y(9.2), t.z, { count: 6, rise: 14, life: 4, size0: 1.0, size1: 4.5, windX: 9, windZ: 1, spread: 1.2, opacity: 0.16, color: 0xb9bcc0 });
  }
  // switchgear house
  box(pg, 6, 3.2, 3, om.deckGrate, -5.5, DK, -13.2);

  // ---------------------------------------------------------------- flare system: knock-out drum + the vent header from the separator
  const ko = P.flareKO;
  cylH(pg, 1.1, 5, om.pipeFlare, ko.x, Y(1.9), ko.z, 'x', 16);
  box(pg, 0.8, 0.8, 2.0, om.beam, ko.x - 1.5, DK, ko.z);
  box(pg, 0.8, 0.8, 2.0, om.beam, ko.x + 1.5, DK, ko.z);
  const vent = [V(5, Y(3.9), s1.z), V(5, Y(8.5), s1.z), V(ko.x, Y(8.5), s1.z), V(ko.x, Y(8.5), ko.z), V(ko.x, Y(3.0), ko.z)];
  pipe(pg, vent, 0.2, om.pipeFlare);
  flow(anim, pg, vent, { color: 0xff7043, speed: 2, spacing: 2.4, size: 0.12 });
  const ventOut = [V(ko.x - 2.5, Y(1.9), ko.z), V(-18.6, Y(1.9), ko.z - 1.4), V(-19, Y(0.9), -15)];
  pipe(pg, ventOut, 0.28, om.pipeFlare);

  return { id: 'process', nameBn: 'Wells, drilling derrick and the production process', group: g };
}
