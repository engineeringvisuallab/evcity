import * as THREE from 'three';
import type { Mats } from '../../../core/materials';
import { makeSign } from '../../../core/Labels';
import { box, cyl } from '../../../core/prims';
import { rod, Y0, type Extra } from './helpers';

/**
 * Z4 FOUNDATIONS (zone slab centre (28, 45), 80 x 50 m, x -12..68, z 20..70).
 *  - Foundation soil bin (x 10..46, z 60..64, 5 m of see-through soil in four layers) with three bays seen through the glass on its north side:
 *    isolated footing (x 10..22), raft under a small frame building (x 22..34), pile group on rock (x 34..46).
 *  - Trial pit model (shoring frame with struts, ladder, spoil heap, tape) at x 51..60, z 28..36. It stands on the slab (a real hole would need a terrain change).
 * Soil layers from the bottom: rock 1.0 m, sand 1.8 m, clay 1.6 m, topsoil 0.6 m (soil top = Y0 + 5).
 */
export function buildFoundation(g: THREE.Group, m: Mats, x: Extra): void {
  const cx = 28, cz = 62, L = 36;
  // bin shell: base, back (south) wall, end walls, bay dividers, glass front on the north side
  box(g, L + 0.6, 0.3, 4.6, m.concreteDark, cx, Y0 - 0.0, cz);
  box(g, L + 0.6, 5.3, 0.3, m.concreteDark, cx, Y0 + 0.3, cz + 2.15);
  for (const wx of [10, 22, 34, 46]) box(g, 0.3, 5.3, 4.6, m.concrete, wx, Y0 + 0.3, cz);
  // soil layers (see-through), bottom to top; the bin floor is the 0.3 m base, so the layers start at Y0 + 0.3 and the top is Y0 + 5.3
  const T = Y0 + 0.3;
  const layers: [THREE.Material, number][] = [[x.xRock, 1.0], [x.xSand, 1.8], [x.xClay, 1.6], [x.xTop, 0.6]];
  let y = T;
  for (const [mat, h] of layers) { box(g, L - 0.3, h, 3.9, mat, cx, y, cz - 0.05); y += h; }
  const top = y; // soil surface
  box(g, L + 0.6, 5.3, 0.06, m.fenceMesh, cx, T, cz - 2.3); // glass front
  // bay 1: isolated footing 1 m below the surface + column
  box(g, 2.2, 0.6, 2.2, m.concrete, 16, top - 1.0, cz);
  box(g, 0.5, 3.4, 0.5, m.concrete, 16, top - 0.4, cz);
  // bay 2: raft under a small three-level frame
  box(g, 10, 0.6, 3.0, m.concrete, 28, top - 1.2, cz);
  for (const px of [24, 32]) for (const pz of [cz - 1, cz + 1]) box(g, 0.4, 6.4, 0.4, m.concrete, px, top - 0.6, pz);
  for (const fy of [top + 0.6, top + 3.0, top + 5.4]) box(g, 8.8, 0.25, 3.0, m.concreteDark, 28, fy, cz);
  // bay 3: four piles down to the rock, pile cap flush with the surface, column
  for (const px of [39, 41]) for (const pz of [cz - 1, cz + 1]) cyl(g, 0.3, 4.0, m.casing, px, T + 0.4, pz, 14);
  box(g, 3.4, 0.7, 3.4, m.concrete, 40, top - 0.7, cz);
  box(g, 0.6, 3.0, 0.6, m.concrete, 40, top, cz);
  // name boards on posts in front of the glass, facing north (the visitor comes from the north)
  [['Isolated footing', 16], ['Raft foundation', 28], ['Pile foundation', 40]].forEach(([text, bx]) => {
    const s = makeSign(text as string, 6, 1.2);
    s.position.set(bx as number, 1.9, 57.5);
    s.rotation.y = Math.PI;
    g.add(s);
    for (const dx of [-2.6, 2.6]) cyl(g, 0.06, 2.3, m.steel, (bx as number) + dx, Y0, 57.6, 6);
  });

  // ---------------- trial pit model: four timber walls, struts, ladder, spoil heap, tape
  const px = 55, pz = 32;
  for (const dz of [-1.5, 1.5]) box(g, 3.2, 1.4, 0.12, m.trunk, px, Y0, pz + dz);
  for (const dx of [-1.6, 1.6]) box(g, 0.12, 1.4, 3.0, m.trunk, px + dx, Y0, pz);
  box(g, 3.0, 0.02, 2.9, m.asphalt, px, Y0, pz); // dark floor
  for (const sy of [0.45, 1.0]) for (const sx of [-0.9, 0, 0.9]) box(g, 0.12, 0.12, 2.9, m.trunk, px + sx, Y0 + sy, pz);
  rod(g, m.steel, new THREE.Vector3(px + 1.6, Y0 + 1.5, pz + 0.7), new THREE.Vector3(px + 2.5, Y0, pz + 0.9), 0.03, 6);
  rod(g, m.steel, new THREE.Vector3(px + 1.6, Y0 + 1.5, pz + 1.1), new THREE.Vector3(px + 2.5, Y0, pz + 1.3), 0.03, 6);
  for (let k = 1; k <= 4; k++) rod(g, m.steel, new THREE.Vector3(px + 1.6 + 0.9 * (k / 5), Y0 + 1.5 * (1 - k / 5), pz + 0.7 + 0.2 * (k / 5)), new THREE.Vector3(px + 1.6 + 0.9 * (k / 5), Y0 + 1.5 * (1 - k / 5), pz + 1.1 + 0.2 * (k / 5)), 0.02, 4);
  const heap = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.2, 14), m.soil);
  heap.position.set(px - 3.6, Y0 + 0.6, pz);
  g.add(heap);
  for (const [qx, qz] of [[51, 28.5], [60, 28.5], [60, 36], [51, 36]] as const) cyl(g, 0.03, 1.1, m.steel, qx, Y0, qz, 6);
  box(g, 9, 0.04, 0.04, m.yellow, 55.5, Y0 + 1.0, 28.5);
  box(g, 9, 0.04, 0.04, m.yellow, 55.5, Y0 + 1.0, 36);
  box(g, 0.04, 0.04, 7.5, m.yellow, 51, Y0 + 1.0, 32.25);
  box(g, 0.04, 0.04, 7.5, m.yellow, 60, Y0 + 1.0, 32.25);
}
