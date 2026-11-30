import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { AnimSet, every, spin } from '../../../core/anim';
import { box, building, cyl, cylH, lightPole, road, sphere } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L, SITE } from '../layout';
import { rng } from './helpers';
import { truck } from './gate';

/**
 * Waste-to-energy plant, west to east: bunker hall (open to the apron, a heap of waste and a grab crane that works), boiler house (28 m, steam drum on the
 * roof), turbine hall (open to the south: steam turbine, generator, spinning shaft), flue gas cleaning (scrubber, bag filter, lime and carbon silos), a 45 m stack
 * with a steam plume and a blinking red light, a cooling tower with its plume, and a switchyard with a transformer and two pylons.
 * 2 collection trucks drive in on the east branch road (z 14), wait 4 s at the bunker apron and drive back.
 */
export function buildWte(m: Mats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'wte';
  const Bk = L.bunker, Bl = L.boiler, T = L.turb, S = L.stack;

  // east branch road with lane marks and lights, the tipping apron in front of the bunker
  road(g, m.asphalt, 13, L.eastZ, 152, L.eastZ, 8);
  for (let x = 20; x < 150; x += 10) box(g, 4, 0.02, 0.2, m.white, x, 0.07, L.eastZ);
  box(g, Bk.w, 0.08, 10, m.concreteDark, Bk.x, 0, 5);
  for (let x = 32; x < 150; x += 30) lightPole(g, m, x, L.eastZ + 5, -1);

  // bunker hall: open to the south, 3 posts mark the unloading bays, heap of waste, a grab crane
  building(g, m, { x: Bk.x, z: Bk.z, w: Bk.w, d: Bk.d, h: Bk.h, open: 'S', door: 'N' });
  const rnd = rng(23);
  const cols = [m.casing, m.sand, m.motor, m.red, m.white, m.foliage, m.concreteDark];
  for (let i = 0; i < 34; i++) {
    const cx = Bk.x + (rnd() - 0.5) * (Bk.w - 6), cz = Bk.z + (rnd() - 0.4) * (Bk.d - 6);
    const peak = Math.max(0, 1 - Math.hypot((cx - Bk.x) / 12, (cz - Bk.z) / 11));
    const s = 0.8 + rnd() * 1.6;
    box(g, s, s * 0.8, s * 1.2, cols[Math.floor(rnd() * cols.length)], cx, peak * 3.8 + rnd() * 0.4, cz).rotation.y = rnd() * 3;
  }
  for (const dx of [-5, 5]) box(g, 0.5, 5, 0.5, m.steel, Bk.x + dx, 0, Bk.z + Bk.d / 2 - 0.4);
  const bridge = new THREE.Group();
  box(bridge, Bk.w - 2, 0.7, 0.8, m.yellow, 0, 0, 0);
  const trolley = new THREE.Group();
  box(trolley, 1.8, 0.6, 1.8, m.red, 0, -0.6, 0);
  box(trolley, 0.08, 5, 0.08, m.steel, 0, -5.6, 0);
  const grab = new THREE.Group();
  box(grab, 1.4, 0.3, 1.4, m.steel, 0, 0, 0);
  box(grab, 1.5, 1.1, 0.25, m.casing, 0, -1.1, 0.5);
  box(grab, 1.5, 1.1, 0.25, m.casing, 0, -1.1, -0.5);
  grab.position.y = -5.9;
  trolley.add(grab);
  bridge.add(trolley);
  bridge.position.set(Bk.x, Bk.h - 1.5, Bk.z);
  g.add(bridge);
  every(anim, (t) => {
    bridge.position.z = Bk.z + Math.sin(t * 0.22) * (Bk.d / 2 - 5);
    trolley.position.x = Math.sin(t * 0.37) * (Bk.w / 2 - 5);
    grab.position.y = -5.9 + 1.6 + Math.sin(t * 0.9) * 1.6;
  });

  // boiler house: tall closed hall, steam drum and exhaust duct on top, feed chute to the bunker
  building(g, m, { x: Bl.x, z: Bl.z, w: Bl.w, d: Bl.d, h: Bl.h, door: 'S' });
  cylH(g, 1.5, 15, m.steel, Bl.x - 4, Bl.h + 1.7, Bl.z, 'z', 16);
  box(g, 4, 6, 4, m.casing, Bl.x + 6, Bl.h + 0.2, Bl.z + 4);
  box(g, 3, 9, 3, m.steel, Bk.x + Bk.w / 2 + 0.5, Bk.h - 1, Bk.z);
  const bs = makeSign('Boiler House', 12, 1.6);
  bs.position.set(Bl.x, 24, Bl.z + Bl.d / 2 + 0.15);
  g.add(bs);

  // turbine hall: open to the south, steam turbine (casing), generator, shaft with a spinning coupling, condenser, steam pipe from the boiler house
  building(g, m, { x: T.x, z: T.z, w: T.w, d: T.d, h: T.h, open: 'S', door: 'N' });
  const ty = 2.4, tz = T.z + 2;
  cylH(g, 1.7, 8, m.casing, T.x - 5, ty, tz, 'x', 16);
  box(g, 5, 3.4, 3.2, m.motor, T.x + 4.5, 0.4, tz - 1.6);
  const shaft = cylH(g, 0.45, 5, m.steel, T.x + 1, ty, tz, 'x', 12);
  spin(anim, shaft, 'x', 12);
  box(g, 9, 1.6, 3.6, m.concreteDark, T.x - 5, 0, tz - 1.8);
  cylH(g, 0.5, Bl.w / 2 + T.w / 2 - 6, m.steel, (Bl.x + T.x) / 2, 9, tz, 'x', 10);
  for (let i = 0; i < 5; i++) box(g, 0.9, 2.2, 0.6, m.yellow, T.x - 8 + i * 4, 0, T.z - T.d / 2 + 1.5);
  const ts = makeSign('Turbine Hall', 11, 1.4);
  ts.position.set(T.x, T.h + 1.4, T.z + T.d / 2);
  g.add(ts);

  // flue gas cleaning: ducts, lime and carbon silos, bag filter house with hoppers, scrubber tower, ID fan
  const fx = 106;
  box(g, 22, 2, 2.4, m.steel, fx + 11, 12, -22);
  box(g, 11, 9, 8, m.casing, fx + 8, 0, -22);
  for (let i = 0; i < 4; i++) cyl(g, 0.9, 1.6, m.concreteDark, fx + 4.5 + i * 2.4, 0, -17.5, 8);
  cyl(g, 3.2, 17, m.white, fx + 20, 0, -22, 20);
  cyl(g, 2.5, 13, m.white, fx + 7, 0, -9, 16);
  cyl(g, 2, 12, m.sand, fx + 13, 0, -9, 16);
  box(g, 3, 2, 2.4, m.motor, fx + 4, 0, -14);
  // stack: white shaft with two red bands, a blinking red light, a steam plume made of 6 puffs rising and growing
  cyl(g, S.r, S.h, m.white, S.x, 0, S.z, 16);
  for (const y of [S.h - 4, S.h - 10]) cyl(g, S.r + 0.05, 2.5, m.red, S.x, y, S.z, 16);
  const beacon = sphere(g, 0.5, m.red, S.x, S.h + 0.6, S.z);
  const puffs = Array.from({ length: 6 }, (_, i) => ({ s: sphere(g, 1, m.white, S.x, S.h + 2, S.z), ph: i / 6 }));
  const cool = L.cool;
  cyl(g, 5.6, 7, m.concrete, cool.x, 0, cool.z, 24);
  cyl(g, 4.6, 7, m.concrete, cool.x, 7, cool.z, 24);
  cyl(g, 4.4, 0.2, m.concreteDark, cool.x, 14, cool.z, 24);
  const mist = Array.from({ length: 4 }, (_, i) => ({ s: sphere(g, 1, m.white, cool.x, 15, cool.z), ph: i / 4 }));
  every(anim, (t) => {
    beacon.visible = Math.floor(t * 1.2) % 2 === 0;
    for (const p of puffs) {
      const u = (t * 0.12 + p.ph) % 1;
      p.s.position.set(S.x + u * 9, S.h + 1.5 + u * 18, S.z + u * 2);
      p.s.scale.setScalar(0.8 + u * 2.6 * (1 - u * 0.4));
    }
    for (const p of mist) {
      const u = (t * 0.1 + p.ph) % 1;
      p.s.position.set(cool.x + u * 5, 14.6 + u * 12, cool.z);
      p.s.scale.setScalar(1.2 + u * 3 * (1 - u * 0.5));
    }
  });

  // switchyard: transformer with radiators, gantry with 3 insulators, two pylons at the east edge
  const sx = 140, sz = 5;
  box(g, 5, 4, 3.4, m.steel, sx, 0, sz);
  for (let i = 0; i < 4; i++) box(g, 0.3, 3, 2.6, m.casing, sx - 2.2 + i * 1.5, 0.5, sz + 2.6);
  for (const dx of [-3.5, 3.5]) box(g, 0.35, 8, 0.35, m.steel, sx + dx, 0, sz - 3);
  box(g, 8, 0.35, 0.35, m.steel, sx, 8, sz - 3);
  for (const dx of [-2.5, 0, 2.5]) cyl(g, 0.18, 1.4, m.white, sx + dx, 6.6, sz - 3, 8);
  for (const pz of [-4, 6]) {
    box(g, 0.5, 20, 0.5, m.steel, SITE.maxX - 4, 0, pz);
    box(g, 0.3, 0.3, 8, m.steel, SITE.maxX - 4, 18, pz);
    box(g, 0.3, 0.3, 6, m.steel, SITE.maxX - 4, 15.5, pz);
  }

  // 2 collection trucks: east on the north lane (z 12) to the bunker apron, 4 s tipping, half circle, west on the south lane (z 16)
  const zE = L.eastZ - 2, zW = L.eastZ + 2, xa = 14, xb = Bk.x + 8, R = 2, v = 4, dwell = 4;
  const run = xb - xa, arc = Math.PI * R, per = 2 * run + 2 * arc;
  const cycle = per / v + dwell + 2;
  const trucks = [0, 1].map((i) => ({ grp: truck(m), off: i * (cycle / 2) }));
  for (const tr of trucks) g.add(tr.grp);
  every(anim, (t) => {
    for (const tr of trucks) {
      const tc = (t + tr.off) % cycle;
      const stopT = run / v;
      const s = tc < stopT ? v * tc : tc < stopT + dwell ? run : run + v * (tc - stopT - dwell);
      let x: number, z: number, yaw: number;
      if (s < run) { x = xa + s; z = zE; yaw = Math.PI / 2; }
      else if (s < run + arc) { const a = (s - run) / R; x = xb + Math.sin(a) * R; z = zE + (1 - Math.cos(a)) * R; yaw = Math.PI / 2 - a; }
      else { x = xb - Math.min(s - run - arc, run); z = zW; yaw = -Math.PI / 2; }
      tr.grp.position.set(x, 0.08, z);
      tr.grp.rotation.y = yaw;
      tr.grp.visible = x > 16;
    }
  });
  return { id: 'wte', nameBn: 'Waste-to-Energy Plant', group: g };
}
