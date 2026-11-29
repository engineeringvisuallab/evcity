import * as THREE from 'three';
import type { Mats } from '../../core/materials';
import type { SolidShape } from '../../core/solids';
import { AnimSet, flow, every } from '../../core/anim';
import { box, cyl, cylH, pipe, valve, building, V } from '../../core/prims';

/**
 * GAS-2: the WELL FIELD (zone 'wells', local x -140..-20, z -150..40). Local frame as in index.ts (x east, z south, floor 0).
 *  - 6 producing wells on a 2 x 3 grid, each on its own 22 x 22 m pad: casing, "Christmas tree" (master valve, two wing valves, swab valve, cap)
 *  - flow lines (gas) from every wellhead east to the gathering header at x = -28, which runs south to the end of the zone (GAS-3 takes it on to processing)
 *  - one drilling rig on a 44 x 30 m pad at the south end of the zone: derrick with crown block and a moving travelling block, substructure, doghouse, mud tanks, generator house, pipe rack
 */
export const WELL_PAD_SIZE = 22;
/** [id, cx, cz] of the six wells (local metres). */
export const WELLS: readonly [string, number, number][] = [
  ['W1', -110, -115], ['W2', -50, -115],
  ['W3', -110, -65], ['W4', -50, -65],
  ['W5', -110, -15], ['W6', -50, -15],
];
export const RIG_PAD = { cx: -80, cz: 18, w: 44, d: 30 };
export const HEADER_X = -28;
export const HEADER_END_Z = 30;

type Sol = (cx: number, cy: number, cz: number, hx: number, hy: number, hz: number) => void;

/** One wellhead with its Christmas tree. (x, z) = the well centre. The flow line leaves the east wing valve. */
function wellhead(g: THREE.Object3D, m: Mats, x: number, z: number, sol: Sol): void {
  box(g, WELL_PAD_SIZE, 0.15, WELL_PAD_SIZE, m.concrete, x, 0, z); // pad
  for (const s of [-1, 1]) {
    box(g, WELL_PAD_SIZE, 0.02, 0.25, m.yellow, x, 0.15, z + s * (WELL_PAD_SIZE / 2 - 0.3));
    box(g, 0.25, 0.02, WELL_PAD_SIZE, m.yellow, x + s * (WELL_PAD_SIZE / 2 - 0.3), 0.15, z);
  }
  cyl(g, 0.9, 0.5, m.concreteDark, x, 0.15, z, 16); // cellar ring
  cyl(g, 0.45, 1.0, m.casing, x, 0.65, z, 14); // casing head
  box(g, 0.9, 1.0, 0.9, m.red, x, 1.65, z); // master valve block
  cyl(g, 0.12, 0.9, m.steel, x, 2.65, z, 8); // master valve stem
  cyl(g, 0.45, 0.2, m.yellow, x, 3.45, z, 12); // hand wheel
  box(g, 0.7, 0.8, 0.7, m.steel, x, 2.65, z); // tree cross
  cylH(g, 0.25, 1.6, m.casing, x + 0.8, 2.95, z, 'x', 12); // east wing (flow line side)
  cylH(g, 0.25, 1.2, m.casing, x - 0.7, 2.95, z, 'x', 12); // west wing (kill side, capped)
  valve(g, m, x + 0.9, 2.95, z, 0.35, 'x'); // wing valve
  cyl(g, 0.28, 0.9, m.casing, x, 3.45, z, 12); // swab valve
  cyl(g, 0.3, 0.3, m.steel, x, 4.35, z, 12); // top cap
  for (const [cx, cz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) cyl(g, 0.12, 1.4, m.yellow, x + cx, 0.15, z + cz, 6); // guard posts
  sol(x, 2.4, z, 0.6, 2.4, 0.6);
}

/** Drilling rig: lattice derrick (4 tapered legs, cross frames), crown block, travelling block that moves, substructure, doghouse, mud tanks, generator, pipe rack. */
function rig(g: THREE.Object3D, m: Mats, anim: AnimSet, sol: Sol): void {
  const { cx, cz, w, d } = RIG_PAD;
  box(g, w, 0.15, d, m.concrete, cx, 0, cz);
  // substructure (the floor the crew works on) 12 x 10 m, 3.6 m high, on four legs, with the rotary table
  box(g, 12, 0.6, 10, m.steel, cx, 3.0, cz);
  for (const [lx, lz] of [[-5.4, -4.4], [5.4, -4.4], [-5.4, 4.4], [5.4, 4.4]]) box(g, 0.8, 3.0, 0.8, m.casing, cx + lx, 0.15, cz + lz);
  box(g, 12, 0.2, 0.2, m.yellow, cx, 3.7, cz - 5); box(g, 12, 0.2, 0.2, m.yellow, cx, 3.7, cz + 5);
  cyl(g, 1.0, 0.4, m.concreteDark, cx, 3.6, cz, 16); // rotary table
  // derrick: four legs leaning in, a cross frame every 7 m
  const H = 38, base = 3.6, rB = 3.2, rT = 1.0;
  const corner = (r: number, i: number): [number, number] => [(i % 2 ? 1 : -1) * r, (i < 2 ? -1 : 1) * r];
  for (let i = 0; i < 4; i++) {
    const [bx, bz] = corner(rB, i), [tx, tz] = corner(rT, i);
    pipe(g, [V(cx + bx, base, cz + bz), V(cx + tx, base + H, cz + tz)], 0.22, m.yellow);
  }
  for (let k = 0; k <= 5; k++) {
    const t = k / 5, y = base + t * H, r = rB + (rT - rB) * t;
    box(g, 2 * r, 0.18, 0.18, m.yellow, cx, y, cz - r); box(g, 2 * r, 0.18, 0.18, m.yellow, cx, y, cz + r);
    box(g, 0.18, 0.18, 2 * r, m.yellow, cx - r, y, cz); box(g, 0.18, 0.18, 2 * r, m.yellow, cx + r, y, cz);
  }
  box(g, 3.4, 1.6, 3.4, m.red, cx, base + H, cz); // crown block
  const blockY0 = base + 5, blockY1 = base + H - 6;
  const trav = new THREE.Group(); // travelling block + hook + the pipe stand it carries
  box(trav, 1.8, 1.6, 1.8, m.red, 0, -0.8, 0);
  cyl(trav, 0.18, 6, m.steel, 0, -7.6, 0, 8);
  trav.position.set(cx, blockY1, cz);
  g.add(trav);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), m.steel); // one drilling line, stretched between the crown and the block
  g.add(cable);
  every(anim, (t) => {
    const k = 0.5 - 0.5 * Math.cos(t * 0.45); // 0..1..0, about 14 s per trip
    const y = blockY0 + (blockY1 - blockY0) * k;
    trav.position.y = y;
    const top = base + H, len = Math.max(0.1, top - (y + 0.8));
    cable.scale.set(1, len, 1);
    cable.position.set(cx + 0.5, top - len / 2, cz);
  });
  // ground equipment around the rig
  building(g, m, { x: cx + 15, z: cz - 5, w: 6, d: 4.5, h: 3.2, door: 'W' }); // doghouse: the driller's cabin
  for (const k of [-1, 1]) box(g, 10, 2.8, 3, m.motor, cx - 6, 0.15, cz + k * 10.5); // two mud tanks
  building(g, m, { x: cx + 15, z: cz + 6, w: 7, d: 5, h: 3.4, open: 'E' }); // generator house (diesel sets)
  for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) cylH(g, 0.22, 9, m.steel, cx - 17, 0.45 + r * 0.45 + 0.15, cz - 6 + q * 1.0 + (r % 2) * 0.5, 'x', 10); // drill pipe rack
  // collision: derrick legs, substructure, cabins, tanks
  sol(cx, 1.8, cz, 6, 1.8, 5);
  for (let i = 0; i < 4; i++) { const [bx, bz] = corner(rB, i); sol(cx + bx, 4.6, cz + bz, 0.3, 4.6, 0.3); }
  sol(cx + 15, 1.7, cz - 5, 3, 1.7, 2.25); sol(cx + 15, 1.7, cz + 6, 3.5, 1.7, 2.5);
  sol(cx - 6, 1.55, cz + 10.5, 5, 1.55, 1.5); sol(cx - 6, 1.55, cz - 10.5, 5, 1.55, 1.5);
}

export function buildWells(g: THREE.Object3D, m: Mats, anim: AnimSet, solids: SolidShape[]): void {
  const sol: Sol = (cx, cy, cz, hx, hy, hz) => { solids.push({ kind: 'box', c: [cx, cy, cz], q: [0, 0, 0, 1], h: [hx, hy, hz] }); };
  for (const [, x, z] of WELLS) wellhead(g, m, x, z, sol);
  // flow lines: from each east wing valve at y 2.95, down to a low line on saddles (0.9 m), east to the header at x = HEADER_X.
  // The west wells' lines run 6 m south of the row axis so they pass beside the east wells' trees.
  for (const [, x, z] of WELLS) {
    const off = x < -80 ? 6 : 0;
    const pts = [V(x + 1.7, 2.95, z), V(x + 3, 2.95, z), V(x + 3, 0.9, z), V(x + 3, 0.9, z + off), V(HEADER_X, 0.9, z + off)];
    pipe(g, pts, 0.2, m.pipe.gas, m.concreteDark);
    flow(anim, g, pts, { color: 0xffe9a0, speed: 3, spacing: 4, size: 0.2 });
  }
  // gathering header (bigger pipe) along x = HEADER_X from the first well line to the end of the zone
  const header = [V(HEADER_X, 0.9, -115), V(HEADER_X, 0.9, HEADER_END_Z)];
  pipe(g, header, 0.32, m.pipe.gas, m.concreteDark);
  flow(anim, g, header, { color: 0xffe9a0, speed: 3, spacing: 4, size: 0.3 });
  valve(g, m, HEADER_X, 0.9, 22, 0.5, 'z'); // isolation valve at the end of the zone (GAS-3 continues from here)
  box(g, 0.7, 0.5, 0.7, m.red, HEADER_X, 0.9, HEADER_END_Z + 0.5);
  rig(g, m, anim, sol);
}
