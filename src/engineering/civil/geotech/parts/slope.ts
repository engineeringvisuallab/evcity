import * as THREE from 'three';
import type { Mats } from '../../../core/materials';
import type { SolidShape } from '../../../core/solids';
import { makeSign } from '../../../core/Labels';
import { box, cyl, cylH } from '../../../core/prims';
import { prism, rod, Y0, type Extra } from './helpers';

/**
 * Z3 SLOPE AND RETAINING WALL (zone slab centre (28, -45), 80 x 50 m, x -12..68, z -70..-20). North band: A = unstable slope with tension cracks, a red slip
 * surface and instruments, C = soil nail wall. South band: B = cantilever retaining wall (its south end is a cross section: soil, gravel drain, stem, base slab).
 * The slope and the nail wall are extruded shapes: they have no automatic collision, so their (stepped) solids are returned.
 */
export function buildSlope(g: THREE.Group, m: Mats, _x: Extra): SolidShape[] {
  const sol: SolidShape[] = [];
  const S = (cx: number, cy: number, cz: number, hx: number, hy: number, hz: number): void => { sol.push({ kind: 'box', c: [cx, cy, cz], q: [0, 0, 0, 1], h: [hx, hy, hz] }); };

  // ---------------- A: unstable slope (z -68..-50), 9 m high, 1 : 1.5
  const H = 9, zc = -59, depth = 18;
  prism(g, m.soil, [[-11, 0], [-11, H], [9, H], [22.5, 0]], -68, -50);
  box(g, 20, 0.08, depth, m.grass, -1, Y0 + H, zc); // grass on the crest
  for (const xc of [3.8, 2.6]) box(g, 0.12, 0.04, 14, m.asphalt, xc, Y0 + H + 0.08, zc); // tension cracks
  box(g, 3.4, 0.6, 16, m.soil, 24.2, Y0, zc); // heave at the toe
  // slip surface: a red arc on the south face (circle centre (16, 13.5), radius 13)
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = ((-159.8 + (90.5 * i) / 24) * Math.PI) / 180;
    pts.push(new THREE.Vector3(16 + 13 * Math.cos(a), Y0 + 13.5 + 13 * Math.sin(a), -49.95));
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.08, 6), m.red));
  // instruments: inclinometer casing, standpipe piezometer, three survey prisms (crest, mid slope, toe), data cabinet
  cyl(g, 0.06, 1.0, m.white, 6, Y0 + H, -54, 10);
  cyl(g, 0.1, 0.1, m.yellow, 6, Y0 + H + 1.0, -54, 10);
  cyl(g, 0.04, 1.2, m.steel, 7.5, Y0 + H, -57, 8);
  cyl(g, 0.06, 0.08, m.yellow, 7.5, Y0 + H + 1.2, -57, 8);
  for (const [px, py, pz] of [[0, H, -62], [16, 9 - (16 - 9) / 1.5, -60], [23.5, 0, -60]] as const) {
    cyl(g, 0.03, 1.3, m.steel, px, Y0 + py, pz, 6);
    box(g, 0.2, 0.2, 0.04, m.red, px, Y0 + py + 1.3, pz);
  }
  box(g, 1, 1.4, 0.8, m.motor, 4.5, Y0 + H, -66);
  // danger sign on the east side (faces east, towards the entrance)
  const sign = makeSign('UNSTABLE SLOPE', 4, 1);
  sign.position.set(28, Y0 + 2.4, -55);
  sign.rotation.y = Math.PI / 2;
  g.add(sign);
  for (const dz of [-1.6, 1.6]) cyl(g, 0.06, 2.2, m.steel, 27.9, Y0, -55 + dz, 6);
  // collision of the slope: the crest block and four steps down the face
  S(-1, Y0 + H / 2, zc, 10, H / 2, depth / 2);
  [8, 6, 4, 2].forEach((h, k) => S(10.5 + 3 * k, Y0 + h / 2, zc, 1.5, h / 2, depth / 2));

  // ---------------- C: soil nail wall (x 36..52, z -68..-50), a cut 8 m high held by nails and sprayed concrete
  prism(g, m.soil, [[36, 0], [52, 0], [50, 8], [36, 8]], -68, -50);
  box(g, 14, 0.08, depth, m.grass, 43, Y0 + 8, zc);
  const face = box(g, 0.2, 8.3, depth, m.wall, 0, 0, 0); // shotcrete face, leaning back
  face.position.set(51.1, Y0 + 4.02, zc);
  face.rotation.z = Math.atan(2 / 8);
  for (const y of [1.2, 3.2, 5.2, 7.0]) for (let i = 0; i < 8; i++) box(g, 0.25, 0.3, 0.3, m.steel, 52 - 0.25 * y + 0.35, Y0 + y - 0.15, -66.5 + 2.2 * i); // nail heads
  S(43.2, Y0 + 4, zc, 7.2, 4, depth / 2);

  // ---------------- B: cantilever retaining wall (x -11..10, z -38..-22), 5 m of backfill
  const zb = -30, db = 16;
  box(g, 19, 5, db, m.soil, -1.5, Y0, zb); // backfill
  box(g, 19, 0.08, db, m.grass, -1.5, Y0 + 5, zb);
  box(g, 1.4, 5, db + 0.02, m.gravelBed, 7.3, Y0, zb); // gravel drain behind the wall
  box(g, 0.6, 5.3, db + 0.06, m.concrete, 8.3, Y0, zb); // stem
  box(g, 4.2, 0.6, db + 0.06, m.concreteDark, 7.5, Y0, zb); // base slab (heel under the fill, toe in front)
  for (const y of [1.2, 2.4, 3.6]) for (let i = 0; i < 6; i++) box(g, 0.05, 0.15, 0.15, m.asphalt, 8.62, Y0 + y, -37 + 2.8 * i); // weep holes
  cylH(g, 0.1, db, m.pipe.effluent, 10.2, Y0 + 0.15, zb, 'z', 10); // toe drain pipe

  // ---------------- total station on a tripod (for the survey of the prisms)
  const ts = new THREE.Vector3(28, Y0, -30);
  for (let k = 0; k < 3; k++) {
    const a = ((90 + 120 * k) * Math.PI) / 180;
    rod(g, m.steel, new THREE.Vector3(ts.x + 0.6 * Math.cos(a), Y0, ts.z + 0.6 * Math.sin(a)), new THREE.Vector3(ts.x, Y0 + 1.5, ts.z), 0.02, 6);
  }
  box(g, 0.3, 0.35, 0.3, m.yellow, ts.x, Y0 + 1.5, ts.z);
  return sol;
}
