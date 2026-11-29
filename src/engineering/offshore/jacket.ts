import * as THREE from 'three';
import type { InfraPart } from '../core/types';
import type { Mats } from '../core/materials';
import { box, cyl, sphere, V } from '../core/prims';
import { DK, DECK, JK, P, PL } from './layout';
import { strut, type OCtx, type OMats } from './ctx';

/** Height of the tower sections etc. use these two helpers: leg centre line of the jacket at height y (platform-local), sx, sz = +-1. */
export function jacketLeg(sx: number, sz: number, y: number, sb: number): THREE.Vector3 {
  const t = (JK.topY - y) / (JK.topY - sb);
  return V(sx * (JK.topX + (JK.botX - JK.topX) * t), y, sz * (JK.topZ + (JK.botZ - JK.topZ) * t));
}
/** The x of the east face (and the z of the north face) of the jacket at height y. */
export const faceX = (y: number, sb: number): number => JK.topX + (JK.botX - JK.topX) * ((JK.topY - y) / (JK.topY - sb));
export const faceZ = (y: number, sb: number): number => JK.topZ + (JK.botZ - JK.topZ) * ((JK.topY - y) / (JK.topY - sb));

/** The bracing levels of the jacket (heights, bottom to top). */
export function jacketLevels(sb: number): number[] {
  const y0 = sb + 3;
  const n = Math.max(2, Math.round((JK.topY - y0) / 16));
  const ys: number[] = [];
  for (let i = 0; i <= n; i++) ys.push(y0 + ((JK.topY - y0) * i) / n);
  return ys;
}

/**
 * The steel jacket: four battered legs with X-bracing, mudmats on the sea bed, painted splash zone, sacrificial anodes, the well conductors, the two export risers and the
 * power-cable J-tube. Built from the REAL sea bed height under the platform (ctx.seabed), so the legs really stand on the bottom.
 */
export function buildJacket(_mats: Mats, om: OMats, ctx: OCtx): InfraPart {
  const g = new THREE.Group();
  g.name = 'jacket';
  const pg = new THREE.Group();
  pg.position.set(PL.x, 0, PL.z);
  g.add(pg);
  const sb = ctx.seabed(PL.x, PL.z);
  const H = JK.topY - sb;
  const ys = jacketLevels(sb);
  const signs: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

  // --- legs: short pieces (so a vertical collider is never far from the leg), joints with spheres
  const nSeg = Math.ceil(H / 8.5);
  for (const [sx, sz] of signs) {
    for (let i = 0; i < nSeg; i++) {
      const a = jacketLeg(sx, sz, JK.topY - (H * i) / nSeg, sb);
      const b = jacketLeg(sx, sz, JK.topY - (H * (i + 1)) / nSeg, sb);
      strut(pg, b, a, JK.legR, (a.y + b.y) / 2 < -2 ? om.jacketGrown : om.jacket, 14); // under water: marine growth colour
      if (i > 0) sphere(pg, JK.legR, om.jacket, a.x, a.y, a.z);
    }
    // leg stub that carries the deck (above the jacket top)
    cyl(pg, JK.legR, DK - JK.topY + 1.2, om.jacket, jacketLeg(sx, sz, JK.topY, sb).x, JK.topY, jacketLeg(sx, sz, JK.topY, sb).z, 14);
    // splash zone: painted yellow band (the part of the leg that is wet and dry in turn corrodes fastest)
    const mid = jacketLeg(sx, sz, 0, sb);
    cyl(pg, JK.legR + 0.07, 8, om.splash, mid.x, -4, mid.z, 14);
    // sacrificial anodes
    for (const y of [ys[1] + 2, ys[1] + 9, ys[2] + 3]) {
      const p = jacketLeg(sx, sz, y, sb);
      box(pg, 0.34, 2.2, 0.34, om.anode, p.x + sx * (JK.legR + 0.2), y - 1.1, p.z + sz * (JK.legR + 0.2));
    }
    // mudmat under every leg: a steel raft that stops the leg sinking into soft mud before the piles are driven
    const base = jacketLeg(sx, sz, sb, sb);
    box(pg, 8.5, 1.2, 8.5, om.mudmat, base.x, sb - 1.2, base.z);
    // pile sleeve (the piles are driven through the legs, 60 m or more into the soil)
    cyl(pg, JK.legR + 0.5, 4.5, om.jacketGrown, base.x, sb, base.z, 14);
  }

  // --- horizontal frames and X-braces
  for (let i = 0; i < ys.length; i++) {
    const y = ys[i];
    for (let k = 0; k < 4; k++) {
      const a = jacketLeg(signs[k][0], signs[k][1], y, sb);
      const b = jacketLeg(signs[(k + 1) % 4][0], signs[(k + 1) % 4][1], y, sb);
      strut(pg, a, b, 0.6, om.jacket);
      const m = a.clone().lerp(b, 0.5);
      box(pg, 0.3, 0.3, 1.8, om.anode, m.x, m.y - 0.9, m.z);
    }
    if (i === ys.length - 1) continue;
    const y1 = ys[i + 1];
    for (let k = 0; k < 4; k++) {
      const [ax, az] = signs[k];
      const [bx, bz] = signs[(k + 1) % 4];
      strut(pg, jacketLeg(ax, az, y, sb), jacketLeg(bx, bz, y1, sb), 0.48, om.jacket, 8);
      strut(pg, jacketLeg(bx, bz, y, sb), jacketLeg(ax, az, y1, sb), 0.48, om.jacket, 8);
    }
  }

  // --- well conductors: 6 pipes from the well bay down into the sea bed (one well each) and two guide frames that hold them straight
  for (const x of P.wellX) {
    for (const z of P.wellZ) {
      cyl(pg, 0.45, DK + 0.8 - sb, om.jacket, x, sb, z, 12);
    }
  }
  for (const y of [ys[Math.max(1, ys.length - 3)], ys[ys.length - 2]]) {
    box(pg, 9.5, 0.5, 15, om.beam, P.wells.x, y - 0.25, P.wells.z);
  }

  // --- export risers (oil, gas): vertical pipes outside the north face with clamps to the jacket, balcony on the deck edge
  const riser = (x: number, z: number, mat: THREE.Material): void => {
    const sbR = ctx.seabed(PL.x + x, PL.z + z);
    cyl(pg, 0.42, DK + 0.7 - sbR - 0.8, mat, x, sbR + 0.8, z, 12);
    sphere(pg, 0.42, mat, x, DK + 0.7, z);
    sphere(pg, 0.42, mat, x, sbR + 0.8, z);
    for (let y = sbR + 8; y < JK.topY - 2; y += 12) strut(pg, V(x, y, z), V(x, y, -faceZ(y, sb)), 0.16, om.jacket, 6);
    box(pg, 2.6, 0.4, 6.4, om.beam, x, DK - 0.4, z + 2.4);
  };
  riser(P.oilRiser.x, P.oilRiser.z, om.pipeOil);
  riser(P.gasRiser.x, P.gasRiser.z, om.pipeGas);

  // --- J-tube on the east face: the power cable from the wind farm comes up inside it
  {
    const x = P.jTube.x;
    const z = P.jTube.z;
    const sbJ = ctx.seabed(PL.x + x, PL.z + z);
    cyl(pg, 0.35, 17.4 - sbJ - 1.2, om.cable, x, sbJ + 1.2, z, 10);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.35, 1.2, 12), om.cable);
    bell.position.set(x, sbJ + 0.6, z);
    pg.add(bell);
    strut(pg, V(x, 17.4, z), V(DECK.w / 2 - 0.2, 17.4, z), 0.35, om.cable, 10);
    for (let i = 1; i < ys.length; i++) strut(pg, V(x, ys[i], z), V(faceX(ys[i], sb), ys[i], z), 0.16, om.jacket, 6);
    box(pg, 0.4, 0.5, 1.2, om.cableLive, x + 0.5, 15.5, z);
  }

  return { id: 'jacket', nameBn: 'Steel jacket and sea-bed foundation', group: g };
}
