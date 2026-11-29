import * as THREE from 'three';
import type { Mats } from '../../../core/materials';
import type { AnimSet } from '../../../core/anim';
import { box, cyl, cylH, building } from '../../../core/prims';
import type { Extra } from './helpers';

/**
 * SOIL LABORATORY (lab pad centre (92, 40), 22 x 16 m, x 81..103, z 32..48). A cut-away hut: the north wall is open (columns only) so the visitor walks in and sees:
 * a bench along the south wall (sieve shaker, balance, liquid limit device, direct shear, triaxial cell, consolidation frame), a drying oven and sample-tube shelves on the
 * west wall, a middle table (Proctor mould, sample jars), a computer desk on the east wall and ceiling lights. The sieve shaker shakes.
 */
export function buildLab(g: THREE.Group, m: Mats, x: Extra, anim: AnimSet): void {
  const cx = 92, cz = 40, F = 0.2; // F = floor top (the building's own slab)
  building(g, m, { x: cx, z: cz, w: 20, d: 14, h: 3.6, open: 'N' });
  // bench along the south wall
  const bz = 46.1, bt = F + 0.98; // bench centre z, bench top (slab top)
  box(g, 17.5, 0.9, 1.0, m.concreteDark, 92.75, F, bz);
  box(g, 17.5, 0.08, 1.1, m.trunk, 92.75, F + 0.9, bz);
  // 1) sieve shaker + sieve stack
  const shaker = new THREE.Group();
  shaker.position.set(85.5, bt, bz);
  box(shaker, 0.8, 0.45, 0.7, m.motor, 0, 0, 0);
  for (let i = 0; i < 5; i++) cyl(shaker, 0.3 - i * 0.02, 0.14, i % 2 ? m.steel : m.casing, 0, 0.45 + i * 0.15, 0, 18);
  cyl(shaker, 0.12, 0.08, m.steel, 0, 0.45 + 5 * 0.15, 0, 12); // lid knob
  shaker.name = 'sieveShaker';
  g.add(shaker);
  anim.add((t) => { shaker.position.x = 85.5 + Math.sin(t * 40) * 0.006; });
  // 2) balance
  box(g, 0.45, 0.12, 0.38, m.white, 88, bt, bz);
  box(g, 0.3, 0.02, 0.26, m.steel, 88, bt + 0.12, bz);
  // 3) liquid limit device (Casagrande cup) + a glass plate with soil threads (plastic limit)
  box(g, 0.4, 0.1, 0.22, m.trunk, 90, bt, bz);
  cyl(g, 0.07, 0.05, m.casing, 90.05, bt + 0.1, bz, 14);
  box(g, 0.1, 0.3, 0.05, m.steel, 90.2, bt + 0.1, bz - 0.05);
  box(g, 0.35, 0.02, 0.3, m.glass, 91.1, bt, bz);
  for (let i = 0; i < 3; i++) cylH(g, 0.012, 0.22, x.clay, 91.1, bt + 0.03, bz - 0.08 + i * 0.08, 'x', 6);
  // 4) direct shear machine: frame, shear box, hanger with three weights
  box(g, 1.1, 0.35, 0.5, m.steel, 93.4, bt, bz);
  box(g, 0.26, 0.16, 0.22, m.casing, 93.2, bt + 0.35, bz);
  cyl(g, 0.02, 0.5, m.steel, 93.2, bt + 0.51, bz, 6);
  for (let i = 0; i < 3; i++) cyl(g, 0.1, 0.05, m.casing, 93.2, bt + 0.62 + i * 0.06, bz, 12);
  // 5) triaxial cell: see-through cell, two columns and a cross head, pressure panel
  box(g, 0.6, 0.15, 0.55, m.steel, 96.2, bt, bz);
  cyl(g, 0.2, 0.55, m.glass, 96.2, bt + 0.15, bz, 18);
  for (const dx of [-0.32, 0.32]) cyl(g, 0.035, 1.05, m.steel, 96.2 + dx, bt + 0.15, bz, 8);
  box(g, 0.85, 0.1, 0.2, m.yellow, 96.2, bt + 1.2, bz);
  box(g, 0.5, 0.9, 0.4, m.motor, 97.6, bt, bz);
  box(g, 0.3, 0.2, 0.02, m.glass, 97.6, bt + 0.55, bz - 0.21); // pressure display
  // 6) consolidation (oedometer) frame with a lever and weights
  box(g, 0.5, 0.2, 0.45, m.steel, 99.6, bt, bz);
  box(g, 1.3, 0.07, 0.1, m.steel, 99.9, bt + 0.45, bz);
  cyl(g, 0.03, 0.4, m.steel, 99.6, bt + 0.05, bz, 6);
  for (let i = 0; i < 3; i++) cyl(g, 0.12, 0.05, m.casing, 100.5, bt + 0.05 + i * 0.06, bz, 12);
  // drying oven + sample-tube shelves on the west wall
  box(g, 1.0, 1.5, 0.9, m.steel, 83.4, F, 37.5);
  box(g, 0.04, 1.0, 0.7, m.glass, 83.92, F + 0.25, 37.5); // oven door, faces east into the room
  box(g, 0.04, 0.1, 0.1, m.red, 83.92, F + 1.3, 37.5); // power lamp
  for (const sy of [0.8, 1.4, 2.0]) {
    box(g, 0.45, 0.04, 5.2, m.trunk, 82.75, F + sy, 42.4);
    for (let i = 0; i < 9; i++) cylH(g, 0.04, 0.4, i % 3 === 0 ? x.clay : i % 3 === 1 ? m.sand : x.rock, 82.75, F + sy + 0.09, 40.1 + i * 0.55, 'x', 8);
  }
  // middle table: Proctor mould and rammer, sample jars
  box(g, 3.2, 0.06, 1.3, m.trunk, 92, F + 0.85, 39);
  for (const lx of [-1.5, 1.5]) for (const lz of [-0.55, 0.55]) cyl(g, 0.04, 0.85, m.steel, 92 + lx, F, 39 + lz, 6);
  cyl(g, 0.1, 0.12, m.casing, 91, F + 0.91, 39, 16);
  cyl(g, 0.02, 0.45, m.steel, 91.5, F + 0.91, 39, 6);
  cyl(g, 0.045, 0.1, m.steel, 91.5, F + 1.36, 39, 8);
  for (let i = 0; i < 6; i++) cyl(g, 0.05, 0.1, i % 2 ? m.glass : m.white, 92.4 + (i % 3) * 0.2, F + 0.91, 38.8 + Math.floor(i / 3) * 0.25, 10);
  // computer desk and chair on the east wall
  box(g, 0.7, 0.05, 1.6, m.trunk, 100.9, F + 0.75, 38);
  for (const dz of [-0.7, 0.7]) box(g, 0.6, 0.75, 0.05, m.concreteDark, 100.9, F, 38 + dz);
  box(g, 0.05, 0.38, 0.55, m.motor, 101.15, F + 0.8, 38);
  box(g, 0.45, 0.06, 0.45, m.motor, 99.9, F + 0.45, 38);
  box(g, 0.05, 0.45, 0.45, m.motor, 100.12, F + 0.5, 38);
  cyl(g, 0.03, 0.45, m.steel, 99.9, F, 38, 6);
  // ceiling lights
  for (const lx of [86, 92, 98]) for (const lz of [36, 42]) box(g, 3, 0.06, 0.3, m.yellow, lx, F + 3.25, lz);
}
