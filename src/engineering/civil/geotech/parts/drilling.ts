import * as THREE from 'three';
import type { Mats } from '../../../core/materials';
import type { AnimSet } from '../../../core/anim';
import { box, cyl, cylH, pipe, V } from '../../../core/prims';
import { rod, Y0, type Extra } from './helpers';

/**
 * Z1 DRILLING AND SAMPLING YARD (zone slab centre (-62, -45), 70 x 50 m): SPT tripod rig on a concrete platform, soil profile column (borehole log),
 * core sample trays, water tank + mud pump, casing rack. Everything stays inside x -97..-27, z -70..-20.
 */
export function buildDrilling(g: THREE.Group, m: Mats, x: Extra, anim: AnimSet): void {
  const cx = -80, cz = -45; // rig axis (the borehole)
  const H0 = Y0 + 0.3; // platform top
  const apexY = H0 + 8;
  // platform (5 x 5 x 0.3: a real step the player can walk onto)
  box(g, 5, 0.3, 5, m.concrete, cx, Y0, cz);
  // tripod: three steel legs meeting at the apex, small feet, a pulley at the top
  for (let k = 0; k < 3; k++) {
    const ang = ((90 + 120 * k) * Math.PI) / 180;
    const fx = cx + 3.2 * Math.cos(ang), fz = cz + 3.2 * Math.sin(ang);
    rod(g, m.steel, V(fx, Y0 + 0.1, fz), V(cx, apexY, cz), 0.1);
    box(g, 0.6, 0.1, 0.6, m.concreteDark, fx, Y0, fz);
  }
  cylH(g, 0.25, 0.3, m.casing, cx, apexY + 0.1, cz, 'x', 14);
  // borehole: casing at the platform, drill rod, anvil, 63.5 kg hammer lifted by a rope to the pulley and on to the winch
  cyl(g, 0.12, 0.6, m.steel, cx, H0, cz, 14);
  cyl(g, 0.04, 4.6, m.steel, cx, H0, cz, 8);
  box(g, 0.35, 0.12, 0.35, m.casing, cx, H0 + 4.6, cz);
  const hammer = box(g, 0.45, 0.55, 0.45, m.yellow, cx, H0 + 5.3, cz);
  hammer.name = 'hammer';
  const ropeTop = apexY + 0.1;
  const rope = rod(g, m.white, V(cx, H0 + 5.85, cz), V(cx, ropeTop, cz), 0.02, 6);
  // the SPT drop: the hammer is lifted 0.76 m, held, falls on the anvil and rests; the rope follows it (a 4 s cycle)
  const hRest = H0 + 4.72 + 0.275; // hammer centre when it sits on the anvil
  const ropeLen0 = ropeTop - (H0 + 5.85);
  anim.add((t) => {
    const c = t % 4;
    const lift = c < 2.4 ? 0.5 - 0.5 * Math.cos((Math.PI * c) / 2.4) : c < 2.7 ? 1 : c < 2.85 ? 1 - (c - 2.7) / 0.15 : 0;
    const yc = hRest + 0.76 * lift;
    hammer.position.y = yc;
    const top = yc + 0.275;
    const len = ropeTop - top;
    rope.scale.y = len / ropeLen0;
    rope.position.y = top + len / 2;
  });
  const winch = new THREE.Vector3(-85, Y0 + 1.4, -40);
  box(g, 1.4, 1, 1.2, m.motor, winch.x, Y0, winch.z);
  cylH(g, 0.35, 1.0, m.steel, winch.x, Y0 + 1.35, winch.z, 'x', 14);
  rod(g, m.white, V(cx, apexY + 0.1, cz), winch, 0.02, 6);

  // water tank + mud pump beside the rig, with a hose to the borehole
  cyl(g, 1.0, 2.0, m.motor, -92, Y0, -30, 20);
  box(g, 1.2, 0.9, 0.8, m.red, -88.5, Y0, -30);
  pipe(g, [V(-88.5, Y0 + 0.5, -30), V(-88.5, Y0 + 0.5, -45), V(-82, Y0 + 0.5, -45)], 0.05, m.pipe.raw);

  // soil profile column (borehole log): layers drawn top to bottom, a depth tick every metre
  const px = -48, pz = -58;
  const layers: [THREE.Material, number][] = [[m.soil, 0.5], [x.clay, 1.5], [m.sand, 1.2], [m.gravelBed, 0.9], [x.rock, 1.0]];
  const total = layers.reduce((s, l) => s + l[1], 0);
  let top = Y0 + total;
  for (const [mat, t] of layers) {
    top -= t;
    box(g, 2.6, t, 1.6, mat, px, top, pz);
  }
  for (let d = 0; d <= total; d += 1) box(g, 0.5, 0.04, 0.03, m.white, px - 1.6, Y0 + total - d, pz + 0.8);
  cyl(g, 0.04, total + 0.6, m.white, px - 1.6, Y0, pz + 0.8, 6); // depth scale post

  // core sample trays on a table: cores in the order they came out of the borehole
  const tx = -45, tz = -28;
  box(g, 3.6, 0.1, 1.2, m.trunk, tx, Y0 + 0.8, tz);
  for (const lx of [-1.7, 1.7]) for (const lz of [-0.55, 0.55]) cyl(g, 0.04, 0.8, m.steel, tx + lx, Y0, tz + lz, 6);
  const coreMats: THREE.Material[] = [m.soil, x.clay, m.sand, m.gravelBed, x.rock];
  // two trays side by side on the table (1.7 x 0.5 m each): the top five layers in tray 1, deeper rock cores in tray 2
  box(g, 1.7, 0.06, 0.5, m.trunk, tx, Y0 + 0.9, tz - 0.3);
  box(g, 1.7, 0.06, 0.5, m.trunk, tx, Y0 + 0.9, tz + 0.3);
  for (let i = 0; i < 5; i++) cylH(g, 0.035, 0.26, coreMats[i], tx - 0.6 + i * 0.3, Y0 + 1.0, tz - 0.3, 'x', 10);
  for (let i = 0; i < 5; i++) cylH(g, 0.035, 0.26, x.rock, tx - 0.6 + i * 0.3, Y0 + 1.0, tz + 0.3, 'x', 10);

  // casing rack: six pipes stacked in a pyramid
  const rx = -36;
  for (const dz of [-0.21, 0, 0.21]) cylH(g, 0.1, 3.4, m.steel, rx, Y0 + 0.1, -64 + dz, 'x', 10);
  for (const dz of [-0.105, 0.105]) cylH(g, 0.1, 3.4, m.steel, rx, Y0 + 0.28, -64 + dz, 'x', 10);
  cylH(g, 0.1, 3.4, m.steel, rx, Y0 + 0.46, -64, 'x', 10);
}
