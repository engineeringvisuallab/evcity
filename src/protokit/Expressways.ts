// 5 expressway segment prototypes. Along +x from 0 to L, centred on z = 0. Join several in a row for a long road.
import * as THREE from 'three';
import { ProtoBuilder, v3, line, smooth, profileY, turtle } from './ProtoKit';
import { climbLen, easeClimb, STD } from './Eng';
import { roadDeck, supportPath, groundRoad, pier, railTrack, catenary, lamps, parapet } from './Elements';
import type { ProtoDef, ProtoInfo } from './Types';

function finish(b: ProtoBuilder, id: string, L: number, deckY: number, width: number): THREE.Group {
  const g = b.build(id);
  const info: ProtoInfo = { id, length: L, deckY, width };
  g.userData.proto = info;
  return g;
}

/** Boundary fence (posts + wire panels) along z. */
function fence(b: ProtoBuilder, L: number, z: number, y = 0): void {
  for (let x = 0; x <= L; x += 3) b.box('steelDark', x, y + 1, z, 0.08, 2, 0.08);
  b.box('steelGrey', L / 2, y + 1.1, z, L, 1.6, 0.02);
}

/** Overhead sign gantry spanning z0..z1 at x. */
function gantry(b: ProtoBuilder, x: number, z0: number, z1: number, y = 0, signs = 2): void {
  for (const z of [z0, z1]) b.box('steelGrey', x, y + 4, z, 0.5, 8, 0.5);
  b.box('steelGrey', x, y + 7.6, (z0 + z1) / 2, 0.5, 0.5, Math.abs(z1 - z0));
  b.box('steelGrey', x, y + 6.6, (z0 + z1) / 2, 0.3, 0.3, Math.abs(z1 - z0));
  for (let i = 0; i < signs; i++) {
    const z = z0 + ((z1 - z0) * (i + 0.5)) / signs;
    b.box('signGreen', x - 0.4, y + 6.5, z, 0.15, 2.4, Math.min(8, Math.abs(z1 - z0) / signs - 1));
  }
}

function shrubs(b: ProtoBuilder, L: number, z: number, y: number, step = 6): void {
  for (let x = step / 2; x < L; x += step) b.box('steelGreen', x, y + 0.6, z, 2.2, 1.2, 2.2, (x * 0.37) % 1.5);
}

function e01(L: number): THREE.Group {
  // At-grade 8-lane expressway: planted median, W-beam rails, service roads, fences, gantries
  const b = new ProtoBuilder();
  const cw = 17, med = 8;
  for (const s of [-1, 1]) {
    const p = line(v3(0, 0.12, s * (med / 2 + cw / 2)), v3(L, 0.12, s * (med / 2 + cw / 2)), 5);
    roadDeck(b, p, { width: cw, oneWayLanes: 4, lanesEach: 0, parapet: 'steel', slab: 0.1, slabMat: 'concreteDark' });
    groundRoad(b, line(v3(0, 0, s * (med / 2 + cw + 12)), v3(L, 0, s * (med / 2 + cw + 12)), 5), 9, 1);
    fence(b, L, s * (med / 2 + cw + 18));
  }
  b.box('grass', L / 2, 0.15, 0, L, 0.3, med);
  shrubs(b, L, 0, 0.3, 7);
  lamps(b, line(v3(0, 0.3, 0), v3(L, 0.3, 0), 10), [0], 45);
  for (let x = 200; x < L; x += 400) for (const s of [-1, 1]) gantry(b, x, s * (med / 2 + 0.5), s * (med / 2 + cw + 0.5), 0, 2);
  return finish(b, 'expressway-01', L, 0.12, 2 * cw + med);
}

function e02(L: number): THREE.Group {
  // Elevated expressway on single T-columns above a city road (Dhaka elevated expressway style), noise walls, one on-ramp
  const b = new ProtoBuilder();
  const H = 14, W = 18;
  const p = line(v3(0, H, 0), v3(L, H, 0), 5);
  roadDeck(b, p, { width: W, lanesEach: 2, median: 0.8, parapet: 'glass', lamps: 40, medianLamps: true });
  b.sweep('concrete', p, [[-W * 0.3, -2.4], [W * 0.3, -2.4], [W * 0.5, -0.5], [-W * 0.5, -0.5]]);
  for (let x = 20; x < L; x += 40) pier(b, x, 0, 0, H - 2.4, W, 'hammer');
  for (const s of [-1, 1]) groundRoad(b, line(v3(0, 0, s * 9), v3(L, 0, s * 9), 5), 14, 2);
  b.box('concreteWarm', L / 2, 0.3, 0, L, 0.4, 3.6);
  // on-ramp: climbs beside the city road (outside its kerb) at <= 6 %, then a reverse curve (R 200) merges it next to the deck
  const r0 = L * 0.06, zr = 22, zm = W / 2 + 4.25 + 0.5;
  const th = (Math.acos(1 - (zr - zm) / 400) * 180) / Math.PI;
  const S1 = Math.max(20, climbLen(H - 0.14, STD.gradeRamp) - 60);
  const plan = turtle(r0, zr, 0, [S1, [200, -th], [200, th], 30]);
  const rp = profileY(plan, (s2) => Math.min(H, 0.14 + easeClimb(s2, H - 0.14, STD.gradeRamp)));
  roadDeck(b, rp, { width: 8.5, oneWayLanes: 1, lanesEach: 0, parapet: 'jersey', kind: 'ramp', speed: 60 });
  supportPath(b, rp, 8.5, 26, 'round');
  return finish(b, 'expressway-02', L, H, W);
}

function e03(L: number): THREE.Group {
  // Expressway on a raised earth embankment (flood-safe), grass slopes, box culverts, guard rails
  const b = new ProtoBuilder();
  const H = 5, cw = 11, med = 3;
  const W = cw * 2 + med;
  const p = line(v3(0, H, 0), v3(L, H, 0), 5);
  b.sweep('grass', p, [[-W / 2 - 2.5 * H, 0, true], [W / 2 + 2.5 * H, 0, true], [W / 2 + 0.8, -0.15], [-W / 2 - 0.8, -0.15]]);
  b.sweep('earth', p, [[-W / 2 - 0.8, -0.15], [W / 2 + 0.8, -0.15], [W / 2 + 0.8, -0.05], [-W / 2 - 0.8, -0.05]], true, false);
  for (const s of [-1, 1]) {
    const cp = line(v3(0, H, s * (med / 2 + cw / 2)), v3(L, H, s * (med / 2 + cw / 2)), 5);
    roadDeck(b, cp, { width: cw, oneWayLanes: 2, lanesEach: 0, parapet: 'steel', slab: 0.15, slabMat: 'concreteDark' });
  }
  parapet(b, p, -med / 2, 'jersey', undefined, -1);
  b.box('grass', L / 2, H - 0.02, 0, L, 0.1, med - 1);
  for (let x = 120; x < L - 50; x += 240) {
    b.box('concreteDark', x, H / 2 - 0.4, 0, 6, 4.2, W + 5 * H + 2);
    b.box('asphalt', x, 1.4, 0, 4.2, 2.6, W + 5 * H + 2.2);
  }
  lamps(b, p, [0], 50, 0.9);
  return finish(b, 'expressway-03', L, H, W);
}

function e04(L: number): THREE.Group {
  // Expressway with an elevated metro rail viaduct in the wide median, station in the middle
  const b = new ProtoBuilder();
  const cw = 14, med = 14, Hm = 13;
  for (const s of [-1, 1]) {
    const p = line(v3(0, 0.12, s * (med / 2 + cw / 2)), v3(L, 0.12, s * (med / 2 + cw / 2)), 5);
    roadDeck(b, p, { width: cw, oneWayLanes: 3, lanesEach: 0, parapet: 'jersey', slab: 0.1, slabMat: 'concreteDark', lamps: 40 });
  }
  b.box('grass', L / 2, 0.12, 0, L, 0.24, med - 1);
  const mp = line(v3(0, Hm, 0), v3(L, Hm, 0), 5);
  b.sweep('concrete', mp, [[-5, -2.2], [5, -2.2], [5, 1.2], [4.6, 1.2], [4.6, -0.6], [-4.6, -0.6], [-4.6, 1.2], [-5, 1.2]]); // U-girder
  for (const z of [-2.1, 2.1]) {
    const tp = line(v3(0, Hm - 0.6, z), v3(L, Hm - 0.6, z), 5);
    railTrack(b, tp, 1.435, false);
    catenary(b, tp, z > 0 ? 3.9 : -3.9, 45);
  }
  for (let x = 15; x < L; x += 30) {
    if (Math.abs(x - L / 2) < 50) continue;
    b.column('concrete', x, 0, 0, Hm - 3.4, 1.0, 16);
    b.box('concrete', x, Hm - 2.8, 0, 2.2, 1.2, 8);
  }
  // station: wide platform deck, roof, stair towers
  const sx = L / 2;
  b.box('concreteWarm', sx, Hm - 1.2, 0, 140, 1.2, 24);
  for (const z of [-8, 8]) b.box('concreteWarm', sx, Hm + 0.2, z, 140, 0.6, 7);
  for (const x of [sx - 50, sx - 15, sx + 15, sx + 50]) for (const z of [-9, 9]) b.box('concrete', x, (Hm - 1.8) / 2, z, 2, Hm - 1.8, 2);
  b.box('tollRoof', sx, Hm + 7, 0, 150, 0.5, 26);
  for (let x = sx - 65; x <= sx + 65; x += 13) for (const z of [-11.5, 11.5]) b.box('steelWhite', x, Hm + 3.5, z, 0.4, 7, 0.4);
  for (const x of [sx - 60, sx + 60]) for (const z of [-(med / 2 + cw + 6), med / 2 + cw + 6]) {
    b.box('glass', x, Hm / 2, z, 6, Hm, 6);
    b.box('steelGrey', x, Hm + 0.5, z, 6.4, 1, 6.4);
    b.box('concreteWarm', x, Hm - 1.2, z / 2, 4, 0.8, Math.abs(z) - 10);
  }
  return finish(b, 'expressway-04', L, 0.12, 2 * cw + med);
}

function e05(L: number): THREE.Group {
  // Toll plaza: 3+3 lanes widen to 8+8 booths under a big canopy
  const b = new ProtoBuilder();
  const base = 12, wide = 34, med = 4, xc = L / 2, taper = Math.min(180, L * 0.35);
  const half = (x: number) => {
    const d = Math.abs(x - xc);
    const f = d < 40 ? 1 : d > 40 + taper ? 0 : smooth(1 - (d - 40) / taper);
    return base + (wide - base) * f;
  };
  const p = line(v3(0, 0.12, 0), v3(L, 0.12, 0), 3);
  b.sweep('asphalt', p, (i) => { const h = half(p[i].x); return [[-h - med / 2, -0.1], [h + med / 2, -0.1], [h + med / 2, 0], [-h - med / 2, 0]]; });
  b.sweep('concrete', p, (i) => { const h = half(p[i].x); return [[h + med / 2, -0.1], [h + med / 2 + 0.6, -0.1], [h + med / 2 + 0.6, 0.9], [h + med / 2, 0.9]]; });
  b.sweep('concrete', p, (i) => { const h = half(p[i].x); return [[-h - med / 2 - 0.6, -0.1], [-h - med / 2, -0.1], [-h - med / 2, 0.9], [-h - med / 2 - 0.6, 0.9]]; });
  // edge + median lines (follow the widening)
  for (const s of [-1, 1]) b.sweep('marking', p, (i) => { const h = half(p[i].x); const u = s * (h + med / 2 - 0.4); return [[u - 0.08, 0], [u + 0.08, 0], [u + 0.08, 0.012], [u - 0.08, 0.012]]; });
  b.sweepRect('concreteWarm', line(v3(0, 0.12, 0), v3(L, 0.12, 0), 5), -med / 2, med / 2, 0, 0.3);
  // booths
  const lanes = 8, lw = (wide - 2) / lanes;
  for (const s of [-1, 1]) for (let i = 0; i <= lanes; i++) {
    const z = s * (med / 2 + 1 + i * lw);
    b.box('concreteWarm', xc, 0.35, z, 26, 0.5, 1.6);
    b.box('steelWhite', xc, 1.9, z, 3, 2.6, 1.4);
    b.box('glass', xc, 2.2, z, 3.1, 1.2, 1.5);
    b.box('markingYellow', xc - 12.6, 0.7, z, 0.6, 0.6, 1.6);
    if (i < lanes) { b.box('steelYellow', xc + 4, 1.1, z + s * lw / 2, 0.1, 0.1, lw - 1.2); b.box('marking', xc - 30, 0.13, z + s * lw / 2, 30, 0.02, 0.15); }
  }
  // canopy
  b.box('tollRoof', xc, 7.4, 0, 30, 1.2, 2 * wide + med + 6);
  for (const z of [-wide - 2, -wide / 2, 0, wide / 2, wide + 2]) for (const x of [xc - 11, xc + 11]) b.column('steelGrey', x, z, 0, 7, 0.45, 12);
  lamps(b, line(v3(0, 0.3, 0), v3(L, 0.3, 0), 10), [0], 40);
  return finish(b, 'expressway-05', L, 0.12, 2 * base + med);
}

const def = (n: number, name: string, bn: string, about: string, build: (L: number) => THREE.Group, d = 800, min = 200, max = 5000): ProtoDef => ({
  id: `expressway-${String(n).padStart(2, '0')}`, category: 'expressway', name, bn, material: 'concrete', about, build, defaultLength: d, minLength: min, maxLength: max,
});

export const EXPRESSWAYS: ProtoDef[] = [
  def(1, 'At-grade 8-lane expressway', '৮ লেন এক্সপ্রেসওয়ে', 'Planted median, service roads, fences, sign gantries', e01),
  def(2, 'Elevated expressway', 'এলিভেটেড এক্সপ্রেসওয়ে', 'On T-columns above a city road, noise walls, on-ramp', e02, 700, 520),
  def(3, 'Embankment expressway', 'বাঁধের উপর এক্সপ্রেসওয়ে', 'Raised earth fill with grass slopes and box culverts', e03),
  def(4, 'Expressway + metro rail', 'এক্সপ্রেসওয়ে + মেট্রো রেল', 'Elevated metro in the median with a station', e04, 700, 300),
  def(5, 'Toll plaza segment', 'টোল প্লাজা', 'Widens to 8+8 booths under a canopy', e05, 600, 380),
];
