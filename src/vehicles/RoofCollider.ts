// ROOF COLLIDER (2026-12-12, Roktim: "vehicle ulte gele terrain a dhukbe na. real korte hobe").
// The chassis collider of every vehicle is a flat box (cheap and stable for driving), but the drawn cabin / roof / load stands 0.1 - 1.8 m
// ABOVE it. When a car rolled over, it came to rest on that flat box and the visible roof sank into the ground. A second box over the
// real upper body (same rigid body, no density = no change of mass / driving) makes the car rest on its roof, like a real one.
import * as THREE from 'three';
import type { VehicleSpec } from './VehicleSpec';

export interface RoofBox { cx: number; cy: number; cz: number; hx: number; hy: number; hz: number }

const cache = new Map<string, RoofBox | null>();

/** Chassis-local box over the part of the drawn model that is higher than the chassis collider; null = nothing sticks out enough. */
export function roofBoxFor(root: THREE.Object3D, s: VehicleSpec): RoofBox | null {
  if (cache.has(s.id)) return cache.get(s.id)!;
  const colTop = (s.colliderY ?? 0) + s.half.y;
  root.updateMatrixWorld(true);
  const u = new THREE.Box3();
  const b = new THREE.Box3();
  let any = false;
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry) return;
    b.setFromObject(m);
    if (b.isEmpty() || b.max.y < colTop + 0.1) return;
    const sx = b.max.x - b.min.x, sz = b.max.z - b.min.z;
    if (sx < 0.3 || sz < 0.3) return; // antennas, mirrors, rails, light bars: they do not carry the car
    if (b.min.y < -0.2 && b.max.y - b.min.y > 2.2) return; // a model that hangs far below the chassis is not a roof (water hull etc.)
    u.union(b);
    any = true;
  });
  let r: RoofBox | null = null;
  if (any) {
    const x0 = Math.max(u.min.x, -s.half.x - 0.05), x1 = Math.min(u.max.x, s.half.x + 0.05);
    const z0 = Math.max(u.min.z, -s.half.z - 0.1), z1 = Math.min(u.max.z, s.half.z + 0.1);
    const bottom = colTop - 0.03, top = u.max.y;
    if (top - bottom > 0.1 && x1 - x0 > 0.3 && z1 - z0 > 0.5) {
      const shrink = 0.92; // a little smaller than the drawn body: the glass and the roof edge are rounded
      const hx = ((x1 - x0) / 2) * shrink, hz = ((z1 - z0) / 2) * shrink, hy = (top - bottom) / 2;
      r = { cx: (x0 + x1) / 2, cy: bottom + hy, cz: (z0 + z1) / 2, hx, hy, hz };
    }
  }
  cache.set(s.id, r);
  return r;
}
