import * as THREE from 'three';
import type { Mats } from '../../../core/materials';
import { box, sphere } from '../../../core/prims';

/** small deterministic random numbers (the same plant in every thread) */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A belt conveyor between two points (a flat box along the line, side rails). */
export function belt(parent: THREE.Object3D, m: Mats, a: THREE.Vector3, b: THREE.Vector3, w = 1.2): void {
  const len = a.distanceTo(b);
  const g = new THREE.Group();
  box(g, w, 0.18, len, m.concreteDark, 0, 0, 0);
  for (const dx of [-w / 2, w / 2]) box(g, 0.08, 0.3, len, m.steel, dx, 0.1, 0);
  g.position.copy(a).add(b).multiplyScalar(0.5);
  g.lookAt(b);
  parent.add(g);
}

/** A person (worker): vest-coloured body, head and one arm on a pivot (returned) that the caller can swing. */
export function worker(parent: THREE.Object3D, m: Mats, x: number, y: number, z: number, vest: THREE.Material, face: 1 | -1): THREE.Object3D {
  const g = new THREE.Group();
  box(g, 0.5, 1.0, 0.32, vest, 0, 0.0, 0);
  box(g, 0.18, 0.8, 0.18, m.concreteDark, -0.14, -0.8, 0);
  box(g, 0.18, 0.8, 0.18, m.concreteDark, 0.14, -0.8, 0);
  sphere(g, 0.2, m.sand, 0, 1.22, 0);
  const arm = new THREE.Group();
  arm.position.set(0.32, 0.85, 0);
  box(arm, 0.12, 0.12, 0.7, m.sand, 0, 0, 0.3);
  g.add(arm);
  g.position.set(x, y + 0.8, z);
  g.rotation.y = face > 0 ? 0 : Math.PI;
  parent.add(g);
  return arm;
}
