import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { AnimSet, every, flow } from '../../../core/anim';
import { box, building, cyl, sphere } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L } from '../layout';
import { belt, rng } from './helpers';

/** Wheel loader: yellow articulated body, cab, bucket on two arms, 4 wheels. Faces +z. Returns the group and the bucket pivot. */
function loader(m: Mats): { grp: THREE.Group; bucket: THREE.Group } {
  const grp = new THREE.Group();
  box(grp, 2.4, 1.2, 3.2, m.yellow, 0, 0.7, -0.8);
  box(grp, 2.0, 1.6, 1.6, m.yellow, 0, 0.7, 1.4);
  box(grp, 1.4, 1.2, 1.2, m.glass, 0, 1.9, 1.2);
  for (const z of [-1.6, 1.6]) for (const x of [-1.3, 1.3]) cyl(grp, 0.65, 0.5, m.concreteDark, x, 0.65, z, 12).rotation.z = Math.PI / 2;
  const bucket = new THREE.Group();
  bucket.position.set(0, 1.0, 2.4);
  for (const x of [-0.9, 0.9]) box(bucket, 0.15, 0.15, 1.6, m.steel, x, 0.2, 0.3);
  box(bucket, 2.6, 0.9, 1.1, m.steel, 0, -0.2, 1.2);
  grp.add(bucket);
  return { grp, bucket };
}

/**
 * Receiving: the concrete tipping apron (3 bays), the tipping hall (open to the apron, a heap of mixed waste inside), a wheel loader that
 * feeds the infeed hopper, and the inclined infeed conveyor that carries the waste up to the recycling building.
 */
export function buildReceiving(m: Mats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'receiving';
  const H = L.hall, A = L.apron;
  // apron: dark slab, yellow bay lines, bay numbers, branch of the haul road
  const aw = A.x1 - A.x0, ad = A.z1 - A.z0;
  box(g, aw, 0.08, ad, m.concreteDark, (A.x0 + A.x1) / 2, 0, (A.z0 + A.z1) / 2);
  for (const z of [-87, -72, -56, -41]) box(g, aw - 4, 0.02, 0.3, m.yellow, (A.x0 + A.x1) / 2, 0.1, z);
  [-80, -64, -48].forEach((z, i) => {
    const s = makeSign('BAY ' + (i + 1), 3.2, 0.9);
    s.position.set(A.x1 - 1, 0.5, z);
    s.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    g.add(s);
  });
  // the hall: open to the east, a push wall (concrete) at the back, a heap of waste
  building(g, m, { x: H.x, z: H.z, w: H.w, d: H.d, h: H.h, open: 'E', door: 'S' });
  const hs = makeSign('Tipping Hall', 14, 1.6);
  hs.position.set(H.x + H.w / 2 + 0.2, H.h - 1.2, H.z);
  hs.rotation.y = Math.PI / 2;
  g.add(hs);
  const rnd = rng(7);
  const cols = [m.casing, m.sand, m.motor, m.red, m.white, m.foliage, m.concreteDark];
  for (let i = 0; i < 46; i++) {
    const cx = H.x + 6 + (rnd() - 0.45) * 34, cz = H.z + (rnd() - 0.5) * 30;
    const peak = Math.max(0, 1 - Math.hypot((cx - (H.x + 6)) / 22, (cz - H.z) / 17));
    const s = 0.8 + rnd() * 1.6;
    box(g, s, s * 0.8, s * 1.2, cols[Math.floor(rnd() * cols.length)], cx, peak * 3.4 + rnd() * 0.4, cz).rotation.y = rnd() * 3;
  }
  for (const [x, z, r] of [[H.x + 6, H.z, 6], [H.x - 4, H.z - 8, 4], [H.x + 12, H.z + 9, 4.5]] as const) sphere(g, r, m.concreteDark, x, -r * 0.35, z).scale.y = 0.6;

  // infeed hopper at the west end of the hall and the inclined conveyor to the recycling building
  const hx = H.x - 31, hz = H.z + 10;
  for (const [w, d, dx, dz] of [[4.4, 0.3, 0, -2.1], [4.4, 0.3, 0, 2.1], [0.3, 4.4, -2.1, 0], [0.3, 4.4, 2.1, 0]] as const) box(g, w, 1.6, d, m.steel, hx + dx, 1.4, hz + dz);
  const pts = [new THREE.Vector3(hx, 2.4, hz), new THREE.Vector3(hx, 2.4, H.z + H.d / 2 + 2), new THREE.Vector3(hx, 7.6, L.mrf.z - L.mrf.d / 2 - 2), new THREE.Vector3(hx + 2, 6.4, -18)];
  for (let i = 0; i < pts.length - 1; i++) belt(g, m, pts[i], pts[i + 1], 1.4);
  for (const z of [H.z + H.d / 2 + 4, H.z + H.d / 2 + 9, L.mrf.z - L.mrf.d / 2 - 3]) {
    const t = (z - pts[1].z) / (pts[2].z - pts[1].z);
    const y = pts[1].y + (pts[2].y - pts[1].y) * Math.max(0, Math.min(1, t));
    for (const dx of [-0.9, 0.9]) box(g, 0.2, y, 0.2, m.steel, hx + dx, 0, z);
  }
  flow(anim, g, pts.map((p) => p.clone().setY(p.y + 0.3)), { color: 0xc2b280, speed: 1.4, spacing: 1.7, size: 0.28 });

  // wheel loader: shuttles between the heap and the hopper (turns at both ends, bucket up near the hopper)
  const ld = loader(m);
  g.add(ld.grp);
  const x0 = hx + 6, x1 = H.x + 3, lz = hz, span = x1 - x0, v = 2.6;
  every(anim, (t) => {
    const p = (t * v) % (2 * span);
    const fwd = p < span; // east to the heap with the bucket down, west to the hopper with the bucket up
    const u = fwd ? p : 2 * span - p;
    ld.grp.position.set(x0 + u, 0.05, lz);
    ld.grp.rotation.y = fwd ? Math.PI / 2 : -Math.PI / 2;
    ld.bucket.rotation.x = fwd ? 0 : -0.7 * Math.max(0, 1 - u / (span * 0.5));
  });
  return { id: 'receiving', nameBn: 'Tipping Hall & Receiving', group: g };
}
