import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { AnimSet, every, flow, spin } from '../../../core/anim';
import { box, building, cyl, cylH, road } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L } from '../layout';
import { belt, rng, worker } from './helpers';

/**
 * Recycling building (materials recovery facility, open to the south): a trommel (rotating drum screen) that sorts by size, a raised sorting belt with
 * 12 pickers on both sides, an overhead magnet and an eddy-current drum, a baler whose ram moves, the 4 material bays (plastic, paper, metal, glass) with bales,
 * a forklift that carries bales along the bays, a branch road and the fire water tank with its pump house.
 */
export function buildRecycling(m: Mats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'recycling';
  const B = L.mrf;
  building(g, m, { x: B.x, z: B.z, w: B.w, d: B.d, h: B.h, open: 'S', door: 'E' });
  const ms = makeSign('Recycling (MRF)', 14, 1.6);
  ms.position.set(B.x, B.h + 1.4, B.z + B.d / 2);
  g.add(ms);

  // trommel: a slightly tilted drum on 2 frames; the infeed belt of the hall ends at its west end
  const tz = -18;
  const drum = cylH(g, 1.6, 14, m.steel, -107, 4.6, tz, 'x', 20);
  spin(anim, drum, 'x', 0.9);
  for (const x of [-112, -102]) box(g, 0.4, 3.4, 3.6, m.casing, x, 0, tz);
  box(g, 2.2, 1.4, 2.4, m.motor, -96, 0, tz - 3);

  // sorting belt on a raised platform with 12 pickers (6 on each side) behind glass screens; belt items flow east
  const bx0 = -100, bx1 = -70, bz = -12;
  box(g, bx1 - bx0 + 2, 0.9, 8.4, m.concreteDark, (bx0 + bx1) / 2, 0, bz);
  belt(g, m, new THREE.Vector3(bx0 - 2, 1.15, bz), new THREE.Vector3(bx1 + 6, 1.15, bz), 1.6);
  for (const dz of [-4.6, 4.6]) box(g, bx1 - bx0 + 2, 2.6, 0.1, m.glass, (bx0 + bx1) / 2, 0.9, bz + dz);
  flow(anim, g, [new THREE.Vector3(bx0 - 2, 1.4, bz), new THREE.Vector3(bx1 + 6, 1.4, bz)], { color: 0x3b82f6, speed: 0.9, spacing: 2.1, size: 0.16 });
  flow(anim, g, [new THREE.Vector3(bx0 - 2, 1.4, bz + 0.4), new THREE.Vector3(bx1 + 6, 1.4, bz + 0.4)], { color: 0xf5f5f5, speed: 0.9, spacing: 2.6, size: 0.16 });
  flow(anim, g, [new THREE.Vector3(bx0 - 2, 1.4, bz - 0.4), new THREE.Vector3(bx1 + 6, 1.4, bz - 0.4)], { color: 0x9ca3af, speed: 0.9, spacing: 3.1, size: 0.16 });
  const arms: { arm: THREE.Object3D; ph: number }[] = [];
  for (let i = 0; i < 6; i++) for (const side of [-1, 1] as const) {
    const x = bx0 + 2 + i * 5;
    const arm = worker(g, m, x, 0.9, bz + side * 2.6, i % 2 ? m.yellow : m.red, side > 0 ? -1 : 1);
    arms.push({ arm, ph: i * 0.9 + (side > 0 ? 1.7 : 0) });
  }
  every(anim, (t) => {
    for (const a of arms) a.arm.rotation.x = Math.sin(t * 3 + a.ph) * 0.7;
  });

  // overhead magnet (cross belt over the main belt), eddy-current drum, belt to the baler, baler with a moving ram, bale stack
  box(g, 1.4, 0.5, 8, m.steel, -66, 3.4, bz);
  box(g, 1.1, 0.12, 8, m.concreteDark, -66, 3.1, bz);
  cylH(g, 0.7, 1.8, m.motor, -61, 1.7, bz, 'z', 14);
  belt(g, m, new THREE.Vector3(-64, 1.35, bz), new THREE.Vector3(-58, 1.35, bz), 1.4);
  box(g, 7, 3.4, 3.2, m.casing, -54.5, 0, bz);
  const ram = box(g, 0.8, 2.4, 2.4, m.red, -57.2, 0.5, bz);
  every(anim, (t) => {
    ram.position.x = -57.2 + (0.5 + 0.5 * Math.sin(t * 1.2)) * 1.8;
  });
  for (let i = 0; i < 4; i++) box(g, 1.2, 1.0, 1.0, m.motor, -54 + (i % 2) * 1.3, i < 2 ? 0 : 1.05, bz + 6);

  // the 4 material bays: back wall + side walls (3.2 m), bales or heaps, a sign on the back wall
  const Bs = L.bays, rnd = rng(11);
  const kinds: [string, THREE.Material][] = [['PLASTIC', m.motor], ['PAPER', m.sand], ['METAL', m.steel], ['GLASS', m.foliage]];
  kinds.forEach(([name, mat], i) => {
    const x0 = Bs.x0 + i * (Bs.w + Bs.gap), cx = x0 + Bs.w / 2, d = Bs.z1 - Bs.z0;
    box(g, Bs.w, 3.2, 0.4, m.concrete, cx, 0, Bs.z0);
    box(g, 0.4, 3.2, d, m.concrete, x0, 0, (Bs.z0 + Bs.z1) / 2);
    box(g, 0.4, 3.2, d, m.concrete, x0 + Bs.w, 0, (Bs.z0 + Bs.z1) / 2);
    const s = makeSign(name, 8, 1.1);
    s.position.set(cx, 3.9, Bs.z0 + 0.3);
    g.add(s);
    const rows = 3 + Math.floor(rnd() * 2);
    for (let r = 0; r < rows; r++) for (let c = 0; c < 5; c++) {
      if (name === 'GLASS') { box(g, 1.7, 0.9 + rnd() * 0.8, 1.7, mat, x0 + 1.9 + c * 2.7, 0, Bs.z0 + 2 + r * 2.7).rotation.y = rnd(); continue; }
      const stack = 1 + Math.floor(rnd() * 3);
      for (let k = 0; k < stack; k++) box(g, 2.2, 1.0, 1.2, mat, x0 + 1.9 + c * 2.7, k * 1.02, Bs.z0 + 1.4 + r * 2.7);
    }
  });

  // forklift: carries a bale along the bays and back
  const fk = new THREE.Group();
  box(fk, 1.4, 1.0, 2.2, m.yellow, 0, 0.5, 0);
  box(fk, 1.2, 1.2, 0.8, m.casing, 0, 1.3, -0.2);
  box(fk, 0.12, 2.6, 0.12, m.steel, -0.4, 0.4, 1.3);
  box(fk, 0.12, 2.6, 0.12, m.steel, 0.4, 0.4, 1.3);
  box(fk, 1.1, 0.08, 1.4, m.steel, 0, 0.5, 1.8);
  box(fk, 1.0, 0.8, 0.9, m.motor, 0, 0.6, 1.8);
  for (const z of [-0.7, 0.8]) for (const x of [-0.8, 0.8]) cyl(fk, 0.35, 0.3, m.concreteDark, x, 0.35, z, 10).rotation.z = Math.PI / 2;
  g.add(fk);
  const fx0 = Bs.x0 + 2, fx1 = Bs.x0 + 4 * Bs.w + 3 * Bs.gap - 2, fspan = fx1 - fx0;
  every(anim, (t) => {
    const p = (t * 2.2) % (2 * fspan);
    const fwd = p < fspan;
    fk.position.set(fwd ? fx0 + p : fx1 - (p - fspan), 0.05, L.forkZ);
    fk.rotation.y = fwd ? Math.PI / 2 : -Math.PI / 2;
  });

  // branch road in front of the bays (joins the haul road), fire water tank and its pump house at the west end
  road(g, m.asphalt, -150, L.branchZ, -13, L.branchZ, 8);
  for (let x = -146; x < -18; x += 10) box(g, 4, 0.02, 0.2, m.white, x, 0.07, L.branchZ);
  cyl(g, 4.2, 7, m.white, -140, 0, 38, 24);
  cyl(g, 4.4, 0.4, m.red, -140, 7, 38, 24);
  const fs = makeSign('FIRE WATER', 7, 1.0);
  fs.position.set(-140, 5, 42.3);
  g.add(fs);
  building(g, m, { x: -140, z: 58, w: 6, d: 4, h: 3.4, door: 'E' });
  return { id: 'recycling', nameBn: 'Recycling Plant, Bays & Fire Water', group: g };
}
