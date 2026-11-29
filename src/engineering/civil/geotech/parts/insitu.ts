import * as THREE from 'three';
import type { Mats } from '../../../core/materials';
import type { AnimSet } from '../../../core/anim';
import { box, cyl, cylH, building, pipe, V } from '../../../core/prims';
import { Y0 } from './helpers';

/**
 * Z2 IN-SITU TESTING (zone slab centre (-62, 45), 70 x 50 m): CPT truck with its push frame, plate load test (kentledge + reaction beam + jack + dial gauges),
 * data hut. Everything stays inside x -97..-27, z 20..70.
 */
export function buildInsitu(g: THREE.Group, m: Mats, anim: AnimSet): void {
  // ---- CPT truck: cab at the west end, body, three axles, push frame at the east (rear) end, rod pushed into the ground
  const tz = 38;
  box(g, 7, 0.5, 2.4, m.casing, -84.5, Y0 + 0.6, tz); // chassis
  box(g, 4.6, 2.2, 2.4, m.white, -83.7, Y0 + 1.1, tz); // instrument body
  box(g, 2, 2.2, 2.4, m.motor, -89, Y0 + 0.9, tz); // cab
  box(g, 0.1, 1, 2.0, m.glass, -90.05, Y0 + 1.7, tz);
  for (const x of [-89, -85, -82.5]) for (const z of [tz - 1.3, tz + 1.3]) cylH(g, 0.5, 0.4, m.concreteDark, x, Y0 + 0.5, z, 'z', 16);
  // push frame: two columns, a top beam, a moving head with the rod, two hydraulic rams, two arms to the chassis
  for (const dz of [-0.9, 0.9]) {
    box(g, 0.25, 4.5, 0.25, m.yellow, -79.8, Y0 + 0.9, tz + dz);
    box(g, 1.2, 0.3, 0.3, m.steel, -80.4, Y0 + 0.9, tz + dz);
  }
  box(g, 0.3, 0.3, 2.2, m.yellow, -79.8, Y0 + 5.2, tz);
  const head = box(g, 0.5, 0.4, 1.4, m.steel, -79.8, Y0 + 3.0, tz); // push head
  head.name = 'cptHead';
  const rams = [-0.5, 0.5].map((dz) => cyl(g, 0.08, 2.1, m.steel, -79.8, Y0 + 0.9, tz + dz, 10));
  const rod = cyl(g, 0.04, 3.0, m.steel, -79.8, Y0, tz, 8); // the CPT rod: from the ground up to the head
  // the push: the head goes down 1.6 m in 6 s (rod into the ground, rams shorten), then returns in 2 s (an 8 s cycle)
  anim.add((t) => {
    const c = t % 8;
    const f = c < 6 ? c / 6 : 1 - (c - 6) / 2;
    const hb = 3.0 - 1.6 * f; // head bottom above the slab
    head.position.y = Y0 + hb + 0.2;
    rod.scale.y = hb / 3.0;
    rod.position.y = Y0 + hb / 2;
    const rl = hb - 0.9;
    for (const r of rams) { r.scale.y = rl / 2.1; r.position.y = Y0 + 0.9 + rl / 2; }
  });
  cyl(g, 0.18, 0.1, m.concreteDark, -79.8, Y0, tz, 12); // base plate at the hole
  // ---- plate load test at (-48, 52): kentledge stacks, reaction beam, jack column, load cell, steel plate, datum beam with dial gauges
  const px = -48, pz = 52;
  for (const dx of [-4.7, 4.7]) for (let k = 0; k < 3; k++) box(g, 2.4, 1.2, 2.4, m.concrete, px + dx, Y0 + k * 1.2, pz); // 2 x 3 concrete blocks
  box(g, 10.4, 0.5, 0.7, m.yellow, px, Y0 + 3.6, pz); // reaction beam
  cyl(g, 0.45, 0.06, m.steel, px, Y0, pz, 24); // 0.9 m plate on the soil
  cyl(g, 0.2, 0.4, m.red, px, Y0 + 0.06, pz, 14); // load cell
  cyl(g, 0.22, 1.0, m.motor, px, Y0 + 0.46, pz, 14); // hydraulic jack
  cyl(g, 0.12, 2.14, m.steel, px, Y0 + 1.46, pz, 12); // extension column up to the beam
  for (const dz of [-4.6, 4.6]) cyl(g, 0.03, 0.8, m.steel, px + 1.6, Y0, pz + dz, 6); // datum beam stands
  box(g, 0.06, 0.06, 9.2, m.steel, px + 1.6, Y0 + 0.8, pz);
  for (const dz of [-1.0, 1.0]) cyl(g, 0.05, 0.12, m.white, px + 1.6, Y0 + 0.68, pz + dz, 10); // dial gauges
  box(g, 0.8, 0.8, 0.8, m.motor, -52, Y0, 58); // hydraulic hand pump
  pipe(g, [V(-52, Y0 + 0.9, 58), V(-50, Y0 + 0.9, 55), V(px, Y0 + 0.9, pz)], 0.03, m.pipe.air);
  // ---- data hut: the CPT and plate records are logged here
  building(g, m, { x: -36, z: 30, w: 6, d: 4, h: 3, door: 'W' });
}
