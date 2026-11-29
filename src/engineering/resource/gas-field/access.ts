import * as THREE from 'three';
import type { Mats } from '../../core/materials';
import type { SolidShape } from '../../core/solids';
import { AnimSet, flow } from '../../core/anim';
import { box, cyl, pipe, V } from '../../core/prims';

/**
 * GAS-6a: the ACCESS DRIVE and the tanker LOADING BAY. Local frame as in index.ts (x east, z south, floor 0).
 *  - access drive: a 10 m asphalt strip that follows the ground from the end of the main road (z 165) south through the fence gate (z 225, gap x -15..15)
 *    to the collector road R2-8.1 (its edge is at z ~323). It is a visual strip on the terrain (the game's traffic does not use it).
 *  - gate: two concrete posts at the fence gap, the open sliding leaf, a name board.
 *  - loading bay: an asphalt apron on the west side of the storage zone (x 5..30, z -98..-80), a loading arm with hose fed from the condensate line over the dike wall.
 */
export const DRIVE = { x: 0, halfWidth: 5, zStart: 163, zEnd: 316 };
export const GATE = { z: 225, halfGap: 15 };
export const BAY = { x0: 5, x1: 30, z0: -98, z1: -80, stopX: 22, laneIn: -93, laneOut: -85 };
export const LOAD_ARM = { x: 22, z: -98 };

type Sol = (cx: number, cy: number, cz: number, hx: number, hy: number, hz: number) => void;

/** A flat ribbon that follows the ground: centre line x = cx, from z0 to z1, half width hw, height = ground + lift. */
function ribbon(x: number, z0: number, z1: number, hw: number, lift: number, groundY: (lx: number, lz: number) => number, step: number): THREE.BufferGeometry {
  const n = Math.max(1, Math.ceil((z1 - z0) / step));
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    pos.push(x - hw, groundY(x - hw, z) + lift, z, x + hw, groundY(x + hw, z) + lift, z);
    if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildAccess(g: THREE.Object3D, m: Mats, anim: AnimSet, solids: SolidShape[], groundY: (lx: number, lz: number) => number): void {
  const sol: Sol = (cx, cy, cz, hx, hy, hz) => { solids.push({ kind: 'box', c: [cx, cy, cz], q: [0, 0, 0, 1], h: [hx, hy, hz] }); };

  // ---- access drive: asphalt + white edge lines + dashed centre line, all draped on the ground
  const D = DRIVE;
  const asphalt = (m.asphalt as THREE.MeshStandardMaterial).clone();
  asphalt.polygonOffset = true; asphalt.polygonOffsetFactor = -2; asphalt.polygonOffsetUnits = -2;
  const paint = (m.white as THREE.MeshStandardMaterial).clone();
  paint.polygonOffset = true; paint.polygonOffsetFactor = -4; paint.polygonOffsetUnits = -4;
  anim.disposables.push(asphalt, paint);
  g.add(new THREE.Mesh(ribbon(D.x, D.zStart, D.zEnd, D.halfWidth, 0.07, groundY, 4), asphalt));
  for (const s of [-1, 1]) g.add(new THREE.Mesh(ribbon(D.x + s * (D.halfWidth - 0.4), D.zStart, D.zEnd, 0.1, 0.09, groundY, 4), paint));
  for (let z = D.zStart + 2; z + 3 <= D.zEnd; z += 9) g.add(new THREE.Mesh(ribbon(D.x, z, z + 3, 0.1, 0.09, groundY, 1.5), paint));
  g.traverse((o) => { if (o instanceof THREE.Mesh && (o.material === asphalt || o.material === paint)) { o.receiveShadow = true; o.castShadow = false; } });

  // ---- gate in the fence: two posts, the open leaf beside the road, a name board over the entrance
  const G = GATE;
  const gy = (x: number): number => groundY(x, G.z);
  for (const s of [-1, 1]) {
    box(g, 0.9, 3.6, 0.9, m.concrete, s * G.halfGap, gy(s * G.halfGap), G.z);
    box(g, 1.1, 0.25, 1.1, m.concreteDark, s * G.halfGap, gy(s * G.halfGap) + 3.6, G.z);
    sol(s * G.halfGap, gy(s * G.halfGap) + 1.8, G.z, 0.45, 1.8, 0.45);
  }
  const leafY = gy(-22);
  box(g, 12, 0.12, 0.12, m.steel, -21, leafY + 0.25, G.z - 1.2); // sliding leaf, opened to the west: rails and bars
  box(g, 12, 0.12, 0.12, m.steel, -21, leafY + 2.0, G.z - 1.2);
  for (let x = -26.5; x <= -15.5; x += 1.1) box(g, 0.08, 1.8, 0.08, m.steel, x, leafY + 0.25, G.z - 1.2);
  box(g, 9, 1.3, 0.15, m.white, 0, gy(0) + 4.8, G.z); // name board between the post tops (above the road)
  for (const s of [-1, 1]) box(g, 0.12, 1.3, 0.12, m.steel, s * 4.4, gy(s * 4.4) + 3.6, G.z);
  box(g, 8.4, 0.5, 0.2, m.red, 0, gy(0) + 5.3, G.z + 0.05);

  // ---- tanker loading bay on the west side of the storage zone: apron, painted bay, loading arm, hose
  const B = BAY;
  box(g, B.x1 - B.x0, 0.05, B.z1 - B.z0, m.asphalt, (B.x0 + B.x1) / 2, 0.075, (B.z0 + B.z1) / 2); // above the zone slab (0.07)
  box(g, 0.25, 0.02, 14, m.yellow, B.x1 - 0.5, 0.13, (B.z0 + B.z1) / 2);
  for (const z of [B.laneIn, B.laneOut]) for (let x = B.x0 + 3; x < B.stopX - 8; x += 6) box(g, 2.5, 0.02, 0.15, m.white, x, 0.13, z);
  box(g, 11, 0.02, 0.2, m.yellow, B.stopX, 0.13, B.laneIn + 2.1); // the tanker stops on this line (stop mark)
  box(g, 11, 0.02, 0.2, m.yellow, B.stopX, 0.13, B.laneIn - 2.1);
  const A = LOAD_ARM;
  box(g, 0.5, 4.2, 0.5, m.red, A.x, 0, A.z);
  box(g, 0.3, 0.3, 5.2, m.steel, A.x, 4.0, A.z + 2.4);
  cyl(g, 0.1, 1.0, m.steel, A.x, 3.0, B.laneIn - 0.2, 8); // hose down to the tank hatch
  sol(A.x, 2.1, A.z, 0.25, 2.1, 0.25);
  // fed from the condensate tank line: branch over the dike wall (x = 30) at y 2.4, then down to the arm
  const feed = [V(45, 2.4, A.z), V(31, 2.4, A.z), V(A.x + 1.2, 2.4, A.z), V(A.x + 1.2, 4.0, A.z), V(A.x, 4.0, A.z)];
  pipe(g, feed, 0.14, m.pipe.sludge, m.concreteDark);
  flow(anim, g, feed, { color: 0xb98a4a, speed: 2.5, spacing: 3, size: 0.1 });
}
