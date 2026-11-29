import * as THREE from 'three';
import type { InfraPart } from '../core/types';
import type { Mats } from '../core/materials';
import { box, cyl, cylH, railing, sphere, V, building } from '../core/prims';
import { every, plume, type AnimSet } from '../core/anim';
import { DK, DECK, JK, P, PL } from './layout';
import { strut, type OCtx, type OMats } from './ctx';

/** the flare boom: base on the NW deck corner, direction (unit), length */
export const FLARE = { base: V(-19, DK, -15), dir: V(-0.55, 0.62, -0.56).normalize(), len: 46 } as const;
export const flareTip = (): THREE.Vector3 => FLARE.base.clone().addScaledVector(FLARE.dir, FLARE.len);
/** crane: pivot (platform-local), boom length / angle */
export const CRANE = { pivotY: DK + 5, boom: 26, ang: (50 * Math.PI) / 180 } as const;

/**
 * Topsides structure: the deck, living quarters, helideck, lifeboats, crane, flare boom, navigation lights, the stair to the sea and the floating boat-landing pontoon.
 * (Process equipment, wells and the derrick are in process.ts.)
 */
export function buildTopsides(mats: Mats, om: OMats, ctx: OCtx, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'topsides';
  const pg = new THREE.Group();
  pg.position.set(PL.x, 0, PL.z);
  g.add(pg);
  const sb = ctx.seabed(PL.x, PL.z);

  // --- the deck: one steel slab on 5 deep beams (a solid slab = the player can walk on it)
  box(pg, DECK.w, DECK.t, DECK.d, om.deckSlab, 0, DK - DECK.t, 0);
  for (const x of [-16, -8, 0, 8, 16]) box(pg, 0.8, 1.6, DECK.d - 1, om.beam, x, DK - DECK.t - 1.6, 0);
  for (const z of [-12, 0, 12]) box(pg, DECK.w - 1, 0.8, 0.6, om.beam, 0, DK - DECK.t - 1.2, z);
  // yellow safety edge stripe
  for (const s of [-1, 1]) {
    box(pg, DECK.w, 0.02, 0.4, om.tape, 0, DK, s * (DECK.d / 2 - 0.3));
    box(pg, 0.4, 0.02, DECK.d - 1, om.tape, s * (DECK.w / 2 - 0.3), DK, 0);
  }
  // railings round the deck; the south edge is open at the stair
  const hx = DECK.w / 2;
  const hz = DECK.d / 2;
  railing(pg, mats.yellow, -hx, -hz, hx, -hz, DK);
  railing(pg, mats.yellow, hx, -hz, hx, hz, DK);
  railing(pg, mats.yellow, -hx, hz, P.stair.x - P.stair.w / 2 - 0.2, hz, DK);
  railing(pg, mats.yellow, P.stair.x + P.stair.w / 2 + 0.2, hz, hx, hz, DK);
  railing(pg, mats.yellow, -hx, hz, -hx, -hz, DK);

  // --- living quarters (3 floors) and the helideck on top
  const lq = P.lq;
  const lqg = new THREE.Group();
  lqg.position.y = DK;
  pg.add(lqg);
  building(lqg, mats, { x: lq.x, z: lq.z, w: lq.w, d: lq.d, h: lq.h, floors: 3, door: 'S', wall: om.lqWall, roof: mats.roof });
  // radio mast + satellite dish on the LQ roof
  cyl(lqg, 0.12, 9, om.deckGrate, lq.x - 4, lq.h + 0.4, lq.z - 4, 8);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), om.white);
  dish.position.set(lq.x + 3, lq.h + 1.2, lq.z - 3);
  dish.rotation.x = -0.9;
  lqg.add(dish);

  const hd = P.helideck;
  const hy = hd.y; // top of the helideck
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(pg, 0.5, hy - 0.8 - (DK + lq.h + 0.4), 0.5, om.beam, lq.x + sx * 5.5, DK + lq.h + 0.4, lq.z + sz * 5.5);
  box(pg, hd.size, 0.8, hd.size, om.helideck, hd.x, hy - 0.8, hd.z);
  // marking: white circle and H, plus the perimeter lights
  const ring = new THREE.Mesh(new THREE.RingGeometry(8.4, 9.0, 40), om.helideckMark);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(hd.x, hy + 0.03, hd.z);
  pg.add(ring);
  box(pg, 0.7, 0.03, 6, om.helideckMark, hd.x - 1.7, hy, hd.z);
  box(pg, 0.7, 0.03, 6, om.helideckMark, hd.x + 1.7, hy, hd.z);
  box(pg, 3.4, 0.03, 0.7, om.helideckMark, hd.x, hy, hd.z);
  const half = hd.size / 2;
  for (let i = 0; i < 6; i++) {
    const u = -half + 0.7 + (i * (2 * half - 1.4)) / 5;
    box(pg, 0.3, 0.2, 0.3, om.helideckLight, hd.x + u, hy, hd.z - half + 0.2);
    box(pg, 0.3, 0.2, 0.3, om.helideckLight, hd.x + u, hy, hd.z + half - 0.2);
    box(pg, 0.3, 0.2, 0.3, om.helideckLight, hd.x - half + 0.2, hy, hd.z + u);
    box(pg, 0.3, 0.2, 0.3, om.helideckLight, hd.x + half - 0.2, hy, hd.z + u);
  }
  // safety netting on the three outer sides, supports that carry the cantilever
  box(pg, hd.size, 1.0, 0.08, om.net, hd.x, hy - 0.4, hd.z + half + 0.4);
  box(pg, 0.08, 1.0, hd.size, om.net, hd.x + half + 0.4, hy - 0.4, hd.z);
  box(pg, hd.size, 1.0, 0.08, om.net, hd.x, hy - 0.4, hd.z - half - 0.4);
  for (const z of [3, 8.5, 14]) {
    strut(pg, V(DECK.w / 2 - 0.4, DK + 11.4, z), V(hd.x + half - 1, hy - 0.9, z), 0.22, om.beam, 8);
    strut(pg, V(DECK.w / 2 - 0.4, DK + 2, z), V(hd.x + half - 1, hy - 0.9, z), 0.22, om.beam, 8);
  }
  // windsock
  cyl(pg, 0.08, 4.5, om.deckGrate, hd.x - half + 1, hy, hd.z - half + 1, 6);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.2, 10), om.lifeboat);
  sock.rotation.z = -Math.PI / 2 - 0.25;
  sock.position.set(hd.x - half + 2.2, hy + 4.2, hd.z - half + 1);
  pg.add(sock);

  // --- two lifeboats on davits at the east edge (a 3 + 3 minute muster drill is run from here)
  for (const z of [lq.z - 3.6, lq.z + 4.2]) {
    const bx = DECK.w / 2 + 2.1;
    const by = DK + 7.2;
    cylH(pg, 1.15, 7.2, om.lifeboat, bx, by, z, 'z', 14);
    sphere(pg, 1.15, om.lifeboat, bx, by, z - 3.6);
    sphere(pg, 1.15, om.lifeboat, bx, by, z + 3.6);
    box(pg, 1.7, 0.5, 2.6, om.glass, bx, by + 0.9, z);
    box(pg, 3.4, 0.3, 0.3, om.beam, DECK.w / 2 + 0.9, by + 1.9, z - 2.2);
    box(pg, 3.4, 0.3, 0.3, om.beam, DECK.w / 2 + 0.9, by + 1.9, z + 2.2);
    box(pg, 0.35, 8.6, 0.35, om.beam, DECK.w / 2 + 0.4, DK, z - 2.2);
    box(pg, 0.35, 8.6, 0.35, om.beam, DECK.w / 2 + 0.4, DK, z + 2.2);
  }

  // --- pedestal crane (SW corner): its boom swings over the supply vessel, the hook goes up and down
  {
    const c = new THREE.Group();
    c.position.set(P.crane.x, DK, P.crane.z);
    pg.add(c);
    cyl(c, 1.4, 4, om.deckGrate, 0, 0, 0, 16);
    const rot = new THREE.Group();
    rot.position.y = CRANE.pivotY - DK;
    c.add(rot);
    box(rot, 3.2, 2.4, 3.6, om.lifeboat, 0, -0.6, -0.8);
    box(rot, 1.6, 1.0, 0.1, om.glass, 0, 0.2, 1.05);
    box(rot, 2.0, 2.0, 3.0, om.deckGrate, 0, -0.6, -3.4); // counterweight
    const tip = V(0, Math.sin(CRANE.ang) * CRANE.boom, Math.cos(CRANE.ang) * CRANE.boom);
    strut(rot, V(0, 0.5, 0.6), tip, 0.32, om.lifeboat, 10);
    strut(rot, V(0, 0.5, -0.4), tip, 0.18, om.lifeboat, 8);
    // A-frame + backstay
    strut(rot, V(0, 0.5, -2.8), V(0, 6.5, 1.0), 0.14, om.deckGrate, 6);
    strut(rot, V(0, 6.5, 1.0), tip, 0.06, om.deckGrate, 6);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), om.deckGrate);
    rot.add(wire);
    const hook = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.2, 0.9), om.splash);
    rot.add(hook);
    const hookTopY = tip.y; // boom tip height above the crane pivot (rot-local y)
    every(anim, (t) => {
      rot.rotation.y = 0.2 + 0.3 * Math.sin(t * 0.18);
      const worldY = DK + (CRANE.pivotY - DK) + tip.y; // the boom tip height above the sea
      const hookWorld = 12 + 8 * Math.sin(t * 0.35); // hook height above the sea
      const len = Math.max(1, worldY - hookWorld);
      wire.scale.y = len;
      wire.position.set(0, hookTopY - len / 2, tip.z);
      hook.position.set(0, hookTopY - len - 0.6, tip.z);
    });
  }

  // --- flare boom: a triangular lattice that carries the flare tip out over the sea, away from the people
  {
    const tip = flareTip();
    const d = FLARE.dir;
    const u = new THREE.Vector3().crossVectors(d, V(0, 1, 0)).normalize();
    const w = new THREE.Vector3().crossVectors(d, u).normalize();
    const off = [90, 210, 330].map((a) => {
      const r = (a * Math.PI) / 180;
      return u.clone().multiplyScalar(Math.cos(r) * 1.1).addScaledVector(w, Math.sin(r) * 1.1);
    });
    for (const o of off) strut(pg, FLARE.base.clone().add(o), tip.clone().add(o), 0.22, om.pipeFlare, 8);
    const nR = Math.floor(FLARE.len / 4.6);
    for (let i = 1; i <= nR; i++) {
      const c = FLARE.base.clone().addScaledVector(d, (FLARE.len * i) / (nR + 1));
      for (let k = 0; k < 3; k++) strut(pg, c.clone().add(off[k]), c.clone().add(off[(k + 1) % 3]), 0.1, om.pipeFlare, 6);
    }
    // stays back to the deck
    const p65 = FLARE.base.clone().addScaledVector(d, FLARE.len * 0.65);
    strut(pg, p65, V(-18.5, DK, -2), 0.12, om.deckGrate, 6);
    strut(pg, p65, V(-6, DK, -15.5), 0.12, om.deckGrate, 6);
    // flare tip
    const tipPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.35, 2.4, 10), om.stack);
    tipPipe.position.copy(tip).addScaledVector(d, 0.8);
    tipPipe.quaternion.setFromUnitVectors(V(0, 1, 0), d);
    pg.add(tipPipe);
    // flame: two cones (outer orange, inner yellow) that flicker and lean downwind (+x)
    const fp = new THREE.Group();
    fp.position.copy(tip).addScaledVector(d, 2.0);
    fp.name = 'fx';
    pg.add(fp);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(1.0, 7, 12), om.flameOuter);
    outer.position.y = 3.5;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.55, 4.2, 12), om.flameInner);
    inner.position.y = 2.1;
    fp.add(outer, inner);
    every(anim, (t) => {
      const f = 1 + 0.18 * Math.sin(t * 17) + 0.12 * Math.sin(t * 29 + 1.3) + 0.08 * Math.sin(t * 43);
      fp.scale.set(1 + 0.06 * Math.sin(t * 23), f, 1 + 0.06 * Math.cos(t * 19));
      fp.rotation.z = -0.35 + 0.05 * Math.sin(t * 7);
    });
    plume(anim, pg, fp.position.x, fp.position.y + 6, fp.position.z, { count: 8, rise: 26, life: 6, size0: 2, size1: 9, windX: 16, windZ: 2, spread: 2.5, opacity: 0.32, color: 0x3a3a3a });
  }

  // --- navigation lights at the deck corners; the red beacon on top blinks (every(): shared material, one blink for all)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cyl(pg, 0.12, 2.4, om.deckGrate, sx * (DECK.w / 2 - 0.5), DK, sz * (DECK.d / 2 - 0.5), 6);
    box(pg, 0.5, 0.5, 0.5, om.lampRed, sx * (DECK.w / 2 - 0.5), DK + 2.4, sz * (DECK.d / 2 - 0.5));
  }
  const lampMat = om.lampRed as THREE.MeshStandardMaterial;
  every(anim, (t) => {
    lampMat.emissiveIntensity = Math.sin(t * Math.PI * 1.2) > 0 ? 1.4 : 0.1;
  });

  // --- the stair from the sea to the deck: its own piled supports, solid treads (walkable)
  {
    const S = P.stair;
    const n = 78;
    const rise = (DK - S.yBot) / n;
    const run = (S.zBot - S.zTop) / n;
    for (let k = 1; k <= n; k++) {
      const top = S.yBot + rise * k;
      box(pg, S.w, 0.9, run + 0.02, om.deckGrate, S.x, top - 0.9, S.zBot - run * (k - 0.5));
    }
    const yAt = (z: number): number => S.yBot + ((S.zBot - z) / (S.zBot - S.zTop)) * (DK - S.yBot);
    for (const sx of [-1, 1]) {
      const x = S.x + sx * (S.w / 2 + 0.05);
      strut(pg, V(x, S.yBot + 1.0, S.zBot), V(x, DK + 1.0, S.zTop), 0.05, mats.yellow, 6);
      strut(pg, V(x, S.yBot + 0.5, S.zBot), V(x, DK + 0.5, S.zTop), 0.04, mats.yellow, 6);
      strut(pg, V(x, S.yBot - 0.3, S.zBot), V(x, DK - 0.8, S.zTop), 0.2, om.beam, 8); // stringer
    }
    // piled supports under the stair
    for (const z of [20, 29, 38]) {
      const y = yAt(z);
      const sbS = ctx.seabed(PL.x + S.x, PL.z + z);
      cyl(pg, 0.45, y - 1 - sbS, om.jacketGrown, S.x, sbS, z, 10);
      box(pg, S.w + 1.2, 0.4, 0.5, om.beam, S.x, y - 1.3, z);
    }
    // boat landing pontoon: floats between two guide piles (it rises and falls with the tide)
    const B = P.pontoon;
    box(pg, B.w, 1.6, B.d, om.pontoon, B.x, B.top - 1.6, B.z);
    box(pg, B.w - 0.6, 0.08, B.d - 0.6, om.deckGrate, B.x, B.top, B.z);
    for (const sx of [-1, 1]) {
      const px = B.x + sx * (B.w / 2 + 0.6);
      const sbP = ctx.seabed(PL.x + px, PL.z + B.z);
      cyl(pg, 0.45, 8 - sbP, om.jacketGrown, px, sbP, B.z, 10);
      box(pg, 0.5, 1.2, 2.0, om.beam, px - sx * 0.3, B.top - 1.2, B.z);
    }
    // fenders on the vessel side (west), bollards, life ring
    for (const z of [B.z - 3, B.z, B.z + 3]) box(pg, 0.5, 0.8, 1.2, om.vessel, B.x - B.w / 2 - 0.25, B.top - 1.4, z);
    for (const [bx, bz] of [[-1, -1], [-1, 1], [1, 1]] as const) cyl(pg, 0.22, 0.6, om.beam, B.x + bx * (B.w / 2 - 0.6), B.top, B.z + bz * (B.d / 2 - 0.6), 8);
    const lifering = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.12, 8, 16), om.lifeboat);
    lifering.position.set(B.x + B.w / 2 - 0.3, B.top + 1.1, B.z + 1.5);
    pg.add(lifering);
    // wading steps down into the water on the east side, so a swimmer can climb out
    for (let k = 0; k < 10; k++) {
      const top = B.top - 0.22 * (k + 1);
      box(pg, 0.4, 0.9, 3.0, om.deckGrate, B.x + B.w / 2 + 0.2 + 0.4 * k, top - 0.9, B.z);
    }
  }
  // base ring marker so the jacket legs read from the air: yellow stripe around each leg at the deck
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(pg, JK.legR + 0.05, 0.6, om.splash, sx * JK.topX, DK - 2.2, sz * JK.topZ, 14);
  void sb;
  return { id: 'topsides', nameBn: 'Deck, living quarters, helideck, crane and flare', group: g };
}
