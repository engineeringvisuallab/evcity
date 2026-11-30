import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { AnimSet, every } from '../../../core/anim';
import { box, cyl, lightPole, sphere } from '../../../core/prims';
import { L } from '../layout';
import { tree } from './site';

/** One lake outline: a soft ellipse with two gentle bays. Returns the point at angle t for the half axes (a, b) in metres. */
function blob(a: number, b: number, t: number): [number, number] {
  const r = 1 + 0.08 * Math.cos(2 * t) + 0.05 * Math.sin(3 * t + 1);
  return [a * r * Math.cos(t), b * r * Math.sin(t)];
}

/** A flat mesh (lying on the ground) with the lake outline for the half axes (a, b); `hole` cuts the inner outline out (a ring). */
function flat(mat: THREE.Material, a: number, b: number, y: number, hole?: [number, number]): THREE.Mesh {
  const n = 72;
  const shape = new THREE.Shape();
  for (let i = 0; i <= n; i++) {
    const [x, z] = blob(a, b, (i / n) * Math.PI * 2);
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }
  if (hole) {
    const p = new THREE.Path();
    for (let i = 0; i <= n; i++) {
      const [x, z] = blob(hole[0], hole[1], (i / n) * Math.PI * 2);
      if (i === 0) p.moveTo(x, -z);
      else p.lineTo(x, -z);
    }
    shape.holes.push(p);
  }
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  return m;
}

/**
 * The campus lake beside the electrical lab: open water with a dark stone bed, a low stone wall (0.9 m, solid, keeps people out of the water),
 * a sand promenade around it with benches and lamps, an island with two trees and a pavilion, and 7 ducks that swim in slow circles.
 */
export function buildLake(m: Mats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'lake';
  const { x: cx, z: cz, a, b } = L.lake;
  const root = new THREE.Group();
  root.position.set(cx, 0, cz);
  g.add(root);

  root.add(flat(m.sand, a + 4, b + 4, 0.03, [a + 0.9, b + 0.9])); // promenade ring
  root.add(flat(m.concreteDark, a + 0.9, b + 0.9, 0.04)); // stone bed
  root.add(flat(m.waterClear, a, b, 0.1)); // water

  // low stone wall along the water edge: 72 short boxes along the outline, each turned to the direction of the edge
  const n = 72;
  for (let i = 0; i < n; i++) {
    const p0 = blob(a + 0.9, b + 0.9, (i / n) * Math.PI * 2), p1 = blob(a + 0.9, b + 0.9, ((i + 1) / n) * Math.PI * 2);
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1], len = Math.hypot(dx, dz);
    const w = box(root, 0.5, 0.9, len + 0.12, m.concrete, (p0[0] + p1[0]) / 2, 0, (p0[1] + p1[1]) / 2);
    w.rotation.y = Math.atan2(dx, dz);
  }

  // island with a pavilion (4 posts, a two-step roof) and two trees
  cyl(root, 4.4, 0.35, m.concreteDark, 0, 0, 0, 24);
  cyl(root, 4.0, 0.62, m.lawn, 0, 0, 0, 24);
  for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]] as const) box(root, 0.22, 2.8, 0.22, m.white, dx, 0.6, dz);
  box(root, 4.6, 0.25, 4.6, m.red, 0, 3.4, 0);
  box(root, 2.6, 0.25, 2.6, m.red, 0, 3.65, 0);
  sphere(root, 0.25, m.yellow, 0, 4.05, 0);
  tree(root, m, -2.6, 2.4, 0.8);
  tree(root, m, 2.8, -2.2, 0.8);

  // benches on the promenade facing the water, lamps between them
  const ringPoint = (t: number, off: number): [number, number] => blob(a + off, b + off, t);
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * Math.PI * 2;
    const [bx, bz] = ringPoint(t, 2.4);
    const bench = new THREE.Group();
    box(bench, 1.8, 0.1, 0.5, m.trunk, 0, 0.42, 0);
    box(bench, 1.8, 0.5, 0.08, m.trunk, 0, 0.55, -0.26);
    for (const dx of [-0.8, 0.8]) box(bench, 0.1, 0.42, 0.4, m.steel, dx, 0, 0);
    bench.position.set(bx, 0.03, bz);
    bench.rotation.y = Math.atan2(-bx, -bz);
    root.add(bench);
  }
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * Math.PI * 2 + 0.4;
    const [lx, lz] = ringPoint(t, 3.4);
    const lamp = new THREE.Group();
    lightPole(lamp, m, 0, 0, 1);
    lamp.position.set(lx, 0.03, lz);
    root.add(lamp);
  }

  // 7 ducks: white body, head, yellow beak; each swims on its own ellipse around the island and bobs a little
  const ducks = Array.from({ length: 7 }, (_, i) => {
    const d = new THREE.Group();
    sphere(d, 0.28, m.white, 0, 0.2, 0).scale.set(1, 0.7, 1.5);
    sphere(d, 0.16, m.white, 0, 0.5, 0.35);
    box(d, 0.1, 0.05, 0.16, m.yellow, 0, 0.47, 0.52);
    root.add(d);
    return { d, f: 0.45 + (i % 4) * 0.13, w: 0.05 + i * 0.011, t0: i * 0.9 };
  });
  every(anim, (t) => {
    for (const k of ducks) {
      const th = k.t0 + t * k.w * (k.f > 0.65 ? -1 : 1);
      const x = a * k.f * Math.cos(th), z = b * k.f * Math.sin(th);
      const dir = k.f > 0.65 ? -1 : 1;
      k.d.position.set(x, 0.1 + Math.sin(t * 2 + k.t0) * 0.02, z);
      k.d.rotation.y = Math.atan2(-a * Math.sin(th) * dir, b * Math.cos(th) * dir);
    }
  });
  return { id: 'lake', nameBn: 'Campus Lake', group: g };
}
