// 10 interchange prototypes, laid out like a highway engineer would: every ramp is built from straights and exact circular arcs
// (turtle()), radii chosen from the design speed (AASHTO, e = 8 %), grades limited (ramps 6 %, main line 4 %) with parabolic vertical
// curves, and one level = 7.5 m so every crossing keeps the RHD 5.7 m clearance under a 1.6 m deep deck.
// Main road A runs along +x (0..L) through the centre C = (L/2, 0); crossing road B runs along z.
import * as THREE from 'three';
import { ProtoBuilder, type V3, v3, line, profileY, arc, turtle, place, type Seg } from './ProtoKit';
import { roadDeck, supportPath, pier, reqWidth, type PierStyle } from './Elements';
import type { ProtoDef, ProtoInfo } from './Types';
import { easeClimb, STD, fact } from './Eng';

export const LV = 7.5; // one level: 5.7 m clearance + 1.6 m deck + margin
const RAMP_W = 8.5; // 1-lane ramp: 3.65 m lane + 1.2 / 2.4 m shoulders + barriers
const RAMP_W2 = 12.2; // 2-lane ramp
const SHOULDER = 1.0; // extra outer shoulder on the main lines

interface Main {
  y: (s: number) => number;
  width: number;
  /** centre line offset of a 1-lane ramp running alongside */
  side: number;
}

function climbY(s: number, h: number, flat: number): number {
  const d = Math.abs(s);
  if (h <= 0) return 0.12;
  if (d <= flat) return h;
  return h - easeClimb(d - flat, h - 0.12, STD.gradeMain);
}

/** Divided main road (lanesEach + 3 m median) along x (z = 0) or along z (x = C). Elevated over the middle when h > 0. */
function mainRoad(b: ProtoBuilder, axis: 'x' | 'z', L: number, lanesEach: number, h: number, flat: number, pierStyle: PierStyle = 'hammer'): Main {
  const C = L / 2;
  const width = reqWidth({ lanesEach, median: 3 }) + 2 * SHOULDER;
  const y = (s: number) => climbY(s, h, flat);
  const pts = line(v3(-C, 0, 0), v3(C, 0, 0), 4).map((p) => (axis === 'x' ? v3(C + p.x, y(p.x), 0) : v3(C, y(p.x), p.x)));
  roadDeck(b, pts, { width, lanesEach, median: 3, parapet: h > 0 ? 'jersey' : 'none', lamps: 50, medianLamps: true, slab: h > 0 ? 0.45 : 0.1, slabMat: h > 0 ? 'concrete' : 'concreteDark', kind: 'main', speed: 80 });
  if (h > 0) supportPath(b, pts, width, 32, pierStyle);
  return { y, width, side: width / 2 + RAMP_W / 2 + 0.5 };
}

/** Height profile on a plan path: ys at the start, ye at the end, peak in between, grade-limited (6 %). */
function heights(plan: V3[], ys: number, ye: number, peak = Math.max(ys, ye), G = STD.gradeRamp): V3[] {
  return profileY(plan, (s, T) => Math.min(peak, ys + easeClimb(s, peak - ys, G), ye + easeClimb(T - s, peak - ye, G)));
}

/** One-way ramp deck + supports. speed = design speed (km/h) of its sharpest curve. */
function ramp(b: ProtoBuilder, path: V3[], lanes = 1, speed = 40, style: PierStyle = 'round'): void {
  const p = path.map((q) => v3(q.x, Math.max(0.14, q.y), q.z));
  const w = lanes === 1 ? RAMP_W : RAMP_W2;
  roadDeck(b, p, { width: w, oneWayLanes: lanes, lanesEach: 0, parapet: 'jersey', slab: 0.4, kind: 'ramp', speed });
  supportPath(b, p, w, 28, style);
}

function finish(b: ProtoBuilder, id: string, L: number, width: number): THREE.Group {
  const g = b.build(id);
  const info: ProtoInfo = { id, length: L, deckY: 0.12, width };
  g.userData.proto = info;
  return g;
}

function signalPole(b: ProtoBuilder, x: number, z: number, y = 0): void {
  b.column('steelDark', x, z, y, y + 6, 0.15, 8);
  b.box('steelDark', x, y + 5.5, z, 0.5, 1.4, 0.5);
  b.box('lamp', x + 0.26, y + 5.9, z, 0.05, 0.25, 0.25);
}

/** Last point and heading of a turtle path. */
function endOf(p: V3[]): { x: number; z: number } { const e = p[p.length - 1]; return { x: e.x, z: e.z }; }

/** Cut a path where it first comes within dist of (cx, cz). */
function clipNear(p: V3[], cx: number, cz: number, dist: number): V3[] {
  const out: V3[] = [];
  for (const q of p) { out.push(q); if (Math.hypot(q.x - cx, q.z - cz) <= dist) break; }
  return out;
}

const E = (L: number) => L / 2 - 40; // how far from the centre the ramps leave / join the main lines

// ------------------------------------------------------------------------------------------------ 1. cloverleaf
function i01(L: number): THREE.Group {
  const b = new ProtoBuilder(), C = L / 2;
  const A = mainRoad(b, 'x', L, 3, 0, 0);
  const B = mainRoad(b, 'z', L, 3, LV, 170);
  const r = 55, R = 360, oA = A.side, oB = B.side;
  fact('Loop ramps', `4 × R ${r} m (40 km/h), 270°`);
  fact('Outer connectors', `4 × R ${R} m (80 km/h)`);
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const loop = turtle(C + oB + 8, oA, 0, [r - 8, [r, 270], r - 8]);
    const lp = place(loop, C, sx, sz);
    ramp(b, heights(lp, 0.12, B.y(oA + 8)), 1, 40);
    const tail = Math.min(60, E(L) - oB - R);
    const outer = turtle(C + oB + R + tail, oA, 180, [tail, [R, -90], tail]);
    const op = place(outer, C, sx, sz);
    ramp(b, heights(op, 0.12, B.y(oA + R + tail)), 1, 80);
  }
  return finish(b, 'interchange-01', L, A.width);
}

// ------------------------------------------------------------------------------------------------ 2. diamond
function i02(L: number): THREE.Group {
  const b = new ProtoBuilder(), C = L / 2;
  const A = mainRoad(b, 'x', L, 3, LV, 60);
  const B = mainRoad(b, 'z', L, 2, 0, 0);
  const Rt = 25; // terminal curve at the signal (30 km/h)
  fact('Ramp terminals', `signalised, R ${Rt} m (30 km/h)`);
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const x0 = E(L), straight = x0 - Rt - B.side;
    const p = place(turtle(C + x0, A.side, 180, [straight, [Rt, -90], 30]), C, sx, sz);
    ramp(b, heights(p, A.y(x0), 0.12), 1, 30);
    signalPole(b, C + sx * (B.width / 2 + 1.5), sz * (A.side + Rt + 6));
  }
  return finish(b, 'interchange-02', L, A.width);
}

// ------------------------------------------------------------------------------------------------ 3. single-point urban (SPUI)
function i03(L: number): THREE.Group {
  const b = new ProtoBuilder(), C = L / 2;
  const A = mainRoad(b, 'x', L, 3, LV, 75, 'portal');
  const B = mainRoad(b, 'z', L, 3, 0, 0);
  // single 90 m span over the whole junction: deep steel box girders under A, abutments only under A's width
  b.box('steelBlue', C, LV - 1.1, 0, 90, 1.6, A.width * 0.8);
  for (const x of [C - 45, C + 45]) pier(b, x, 0, 0, LV - 1.9, A.width * 0.9, 'wall', 'concreteDark');
  fact('Main span over the junction', '90 m single span');
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const x0 = E(L);
    const p = place(turtle(C + x0, A.width / 2 + RAMP_W2 / 2 + 0.5, 180, [x0 - 50, [50, 15], 26]), C, sx, sz);
    ramp(b, heights(p, A.y(x0), 0.12), 2, 40);
  }
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) signalPole(b, C + sx * (B.width / 2 + 2), sz * (A.width / 2 + 2));
  return finish(b, 'interchange-03', L, A.width);
}

// ------------------------------------------------------------------------------------------------ 4. trumpet (3-leg)
function i04(L: number): THREE.Group {
  const b = new ProtoBuilder(), C = L / 2;
  const A = mainRoad(b, 'x', L, 3, 0, 0);
  const Zs = 320;
  const stemW = reqWidth({ lanesEach: 2, median: 3 }) + 2;
  roadDeck(b, line(v3(C, 0.12, L / 2), v3(C, 0.12, Zs), 4), { width: stemW, lanesEach: 2, median: 3, parapet: 'none', slab: 0.1, slabMat: 'concreteDark', lamps: 50, medianLamps: true, kind: 'main' });
  const r = 55, R1 = 130, Rb = 180, oA = A.side;
  // loop (west): stem -> 270 deg -> along A
  ramp(b, heights(turtle(C - 6, Zs, 270, [Zs - (oA + r), [r, -270], 50]), 0.12, 0.12, 0.12), 1, 40);
  // flyover: stem -> over A -> west along the north side
  const z1 = R1 - oA;
  ramp(b, heights(turtle(C + 6, Zs, 270, [Zs - z1, [R1, -90], E(L) - R1 - 6]), 0.12, 0.12, LV), 1, 60, 'Y');
  // bell (2 lanes): stem -> east
  const oA2 = A.width / 2 + RAMP_W2 / 2 + 0.5;
  ramp(b, heights(turtle(C + 20, Zs, 270, [Zs - (oA2 + Rb), [Rb, 90], 60]), 0.12, 0.12, 0.12), 2, 70);
  fact('Loop', `R ${r} m (40 km/h)`); fact('Flyover', `R ${R1} m (60 km/h), level 1`); fact('Bell ramp', `R ${Rb} m (70 km/h), 2 lanes`);
  return finish(b, 'interchange-04', L, A.width);
}

// ------------------------------------------------------------------------------------------------ 5. four-level stack
function i05(L: number): THREE.Group {
  const b = new ProtoBuilder(), C = L / 2;
  const A = mainRoad(b, 'x', L, 3, 0, 0);
  const B = mainRoad(b, 'z', L, 3, LV, 260);
  const o = A.side, R = 130, Ro = 140, o2 = o + RAMP_W + 1;
  const e = E(L);
  for (let k = 0; k < 4; k++) {
    const xs = -B.side + R; // arc start x (relative to C)
    const plan = turtle(C + e, o, 180, [e - xs, [R, 90], e - (R - o)]);
    const p = place(plan, C, 1, 1, k);
    const ys = k % 2 === 0 ? 0.12 : B.y(e);
    const ye = k % 2 === 0 ? B.y(e) : 0.12;
    ramp(b, heights(p, ys, ye, k % 2 === 0 ? 2 * LV : 3 * LV + 0.6), 1, 60, 'Y');
  }
  for (const [sx, sz] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const p = place(turtle(C + e, o2, 180, [e - (B.side + RAMP_W + 1) - Ro, [Ro, -90], e - o2 - Ro]), C, sx, sz);
    ramp(b, heights(p, 0.12, B.y(e)), 1, 60);
  }
  fact('Directional flyovers', `4 × R ${R} m (60 km/h) on levels 3 and 4 (15 m / 22.5 m)`);
  fact('Outer connectors', `4 × R ${Ro} m (60 km/h)`);
  return finish(b, 'interchange-05', L, A.width);
}

// ------------------------------------------------------------------------------------------------ 6. turbine / whirlpool
function i06(L: number): THREE.Group {
  const b = new ProtoBuilder(), C = L / 2;
  const A = mainRoad(b, 'x', L, 3, 0, 0);
  const B = mainRoad(b, 'z', L, 3, LV, 260);
  const o = A.side, e = E(L), Rt = 165, R1 = 140, Ro = 140, o2 = o + RAMP_W + 1;
  const core: Seg[] = [[R1, -25], [Rt, 140], [R1, -25]];
  // solve the first straight so the ramp ends on B's west line
  const trial = turtle(0, o, 180, core);
  const xEnd = endOf(trial).x; // relative to start x = 0
  const x0 = -B.side - xEnd; // start x relative to C
  for (let k = 0; k < 4; k++) {
    const head = turtle(C + e, o, 180, [e - x0]);
    const mid = turtle(C + x0, o, 180, core);
    const zEnd = endOf(mid).z;
    const tail = turtle(endOf(mid).x, zEnd, 270, [zEnd + e]);
    const plan = [...head, ...mid.slice(1), ...tail.slice(1)];
    const p = place(plan, C, 1, 1, k);
    const ys = k % 2 === 0 ? 0.12 : B.y(e);
    const ye = k % 2 === 0 ? B.y(e) : 0.12;
    ramp(b, heights(p, ys, ye, LV * (k % 2 === 0 ? 2 : 3)), 1, 60, 'round');
  }
  for (const [sx, sz] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const p = place(turtle(C + e, o2, 180, [e - (B.side + RAMP_W + 1) - Ro, [Ro, -90], e - o2 - Ro]), C, sx, sz);
    ramp(b, heights(p, 0.12, B.y(e)), 1, 60);
  }
  fact('Spiral ramps', `4 × R ${Rt} m swirl + R ${R1} m reverse curves (60 km/h)`);
  return finish(b, 'interchange-06', L, A.width);
}

// ------------------------------------------------------------------------------------------------ 7. two-bridge roundabout
function i07(L: number): THREE.Group {
  const b = new ProtoBuilder(), C = L / 2;
  const A = mainRoad(b, 'x', L, 3, 0, 0);
  const Rr = 80;
  const ringW = reqWidth({ oneWayLanes: 3 });
  const ring = arc(C, 0, Rr, 0, Math.PI * 2, LV, LV, 4);
  roadDeck(b, ring, { width: ringW, oneWayLanes: 3, lanesEach: 0, parapet: 'jersey', kind: 'ramp', speed: 40 });
  supportPath(b, ring, ringW, 26, 'round');
  b.column('grass', C, 0, LV - 0.6, LV + 0.3, Rr - ringW / 2 - 0.5, 48);
  b.column('concreteWarm', C, 0, LV, 30, 2.2, 12, 1.2);
  b.box('steelYellow', C, 31, 0, 3, 2, 3);
  const armW = reqWidth({ lanesEach: 2, median: 3 }) + 2;
  for (const sz of [1, -1]) {
    const arm = line(v3(C, 0, sz * (Rr + ringW / 2)), v3(C, 0, sz * (L / 2)), 4);
    const p = profileY(arm, (s) => LV - easeClimb(Math.max(0, s - 20), LV - 0.12, STD.gradeMain));
    roadDeck(b, p, { width: armW, lanesEach: 2, median: 3, parapet: 'jersey', lamps: 45, medianLamps: true, kind: 'main' });
    supportPath(b, p, armW, 30, 'twin');
  }
  // four slip roads: A -> climb alongside -> 35 deg turn into the ring (entry at 30 km/h)
  const e = E(L);
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const plan = clipNear(turtle(C + e, A.side, 180, [e - 160, [60, -35], 200]), C, 0, Rr + ringW / 2 + 1);
    ramp(b, heights(place(plan, C, sx, sz), 0.12, LV, LV), 1, 30);
  }
  fact('Roundabout', `R ${Rr} m, 3 lanes, level 1 over the highway`);
  return finish(b, 'interchange-07', L, A.width);
}

// ------------------------------------------------------------------------------------------------ 8. partial cloverleaf (parclo)
function i08(L: number): THREE.Group {
  const b = new ProtoBuilder(), C = L / 2;
  const A = mainRoad(b, 'x', L, 3, 0, 0);
  const B = mainRoad(b, 'z', L, 3, LV, 170);
  const r = 55, R = 360, Rs = 130, oA = A.side, oB = B.side;
  for (const [sx, sz] of [[1, 1], [-1, -1]]) {
    ramp(b, heights(place(turtle(C + oB + 8, oA, 0, [r - 8, [r, 270], r - 8]), C, sx, sz), 0.12, B.y(oA + 8)), 1, 40);
    const tail = Math.min(60, E(L) - oB - R);
    ramp(b, heights(place(turtle(C + oB + R + tail, oA, 180, [tail, [R, -90], tail]), C, sx, sz), 0.12, B.y(oA + R + tail)), 1, 80);
  }
  for (const [sx, sz] of [[1, -1], [-1, 1]]) {
    const e = E(L);
    ramp(b, heights(place(turtle(C + e, oA, 180, [e - oB - Rs, [Rs, -90], e - oA - Rs]), C, sx, sz), 0.12, B.y(e)), 1, 60);
  }
  fact('Loops', `2 × R ${r} m`); fact('Outer connectors', `2 × R ${R} m + 2 × R ${Rs} m`);
  return finish(b, 'interchange-08', L, A.width);
}

// ------------------------------------------------------------------------------------------------ 9. diverging diamond (DDI)
function i09(L: number): THREE.Group {
  const b = new ProtoBuilder(), C = L / 2;
  const A = mainRoad(b, 'x', L, 3, LV, 70, 'portal');
  const cw = reqWidth({ oneWayLanes: 2 }), off = cw / 2 + 1.5;
  const Rx = 60, phi = (Math.acos(1 - off / Rx) * 180) / Math.PI, xLen = 2 * Rx * Math.sin((phi * Math.PI) / 180);
  const dz = 95;
  for (const s of [1, -1]) {
    // carriageway going +z at x = C + s*off, swapping to the other side between the cross-overs
    const st: Seg[] = [L / 2 - dz - xLen / 2, [Rx, s * phi], [Rx, -s * phi], 2 * dz - xLen, [Rx, -s * phi], [Rx, s * phi], L / 2 - dz - xLen / 2];
    const p = turtle(C + s * off, -L / 2, 90, st).map((q) => v3(q.x, 0.12, q.z));
    roadDeck(b, p, { width: cw, oneWayLanes: 2, lanesEach: 0, parapet: 'none', slab: 0.1, slabMat: 'concreteDark', kind: 'ramp', speed: 40 });
  }
  for (const z of [-dz, dz]) { signalPole(b, C + cw + 2, z); signalPole(b, C - cw - 2, z); }
  b.box('concreteWarm', C, 0.25, 0, 2, 0.3, 2 * dz - xLen - 10);
  const Rt = 25, e = E(L);
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const xr = off + cw / 2 + RAMP_W / 2 + 0.5;
    const p = place(turtle(C + e, A.side, 180, [e - xr - Rt, [Rt, -90], 25]), C, sx, sz);
    ramp(b, heights(p, A.y(e), 0.12), 1, 30);
  }
  fact('Cross-overs', `reverse curves R ${Rx} m (40 km/h), signalised`);
  return finish(b, 'interchange-09', L, A.width);
}

// ------------------------------------------------------------------------------------------------ 10. directional T
function i10(L: number): THREE.Group {
  const b = new ProtoBuilder(), C = L / 2;
  const A = mainRoad(b, 'x', L, 3, 0, 0);
  const Zs = 260, e = E(L);
  const stemW = reqWidth({ lanesEach: 2, median: 3 }) + 2;
  roadDeck(b, line(v3(C, 0.12, L / 2), v3(C, 0.12, Zs), 4), { width: stemW, lanesEach: 2, median: 3, parapet: 'none', slab: 0.1, slabMat: 'concreteDark', lamps: 50, medianLamps: true, kind: 'main' });
  const o = A.side, R1 = 150, R3 = 180;
  // two flyovers over A
  ramp(b, heights(turtle(C + 6, Zs, 270, [Zs - (R1 - o), [R1, 90], e - 6 - R1]), 0.12, 0.12, LV), 1, 60, 'Y');
  ramp(b, heights(turtle(C - e, -o, 0, [e - 6 - R1, [R1, 90], Zs - (R1 - o)]), 0.12, 0.12, LV), 1, 60, 'Y');
  // two at-grade sweeping ramps
  ramp(b, heights(turtle(C - 20, Zs, 270, [Zs - (o + R3), [R3, -90], e - 20 - R3]), 0.12, 0.12, 0.12), 1, 70);
  ramp(b, heights(turtle(C + e, o, 180, [e - 20 - R3, [R3, -90], Zs - (o + R3)]), 0.12, 0.12, 0.12), 1, 70);
  fact('Flyovers', `2 × R ${R1} m (60 km/h)`); fact('At-grade ramps', `2 × R ${R3} m (70 km/h)`);
  return finish(b, 'interchange-10', L, A.width);
}

const def = (n: number, name: string, bn: string, about: string, build: (L: number) => THREE.Group): ProtoDef => ({
  id: `interchange-${String(n).padStart(2, '0')}`, category: 'interchange', name, bn, material: 'concrete', about, build, defaultLength: 1000, minLength: 1000, maxLength: 1800,
});

export const INTERCHANGES: ProtoDef[] = [
  def(1, 'Cloverleaf', 'ক্লোভারলিফ', '4 loops (R 55) + 4 outer connectors (R 360), crossing road on a bridge', i01),
  def(2, 'Diamond', 'ডায়মন্ড', 'Highway on a bridge, 4 straight ramps, signals below', i02),
  def(3, 'Single-point urban (SPUI)', 'সিঙ্গেল পয়েন্ট (SPUI)', 'All ramps meet at one signal under a 90 m span', i03),
  def(4, 'Trumpet (3-leg)', 'ট্রাম্পেট', 'Loop + flyover + 2-lane bell ramp for a T junction', i04),
  def(5, 'Four-level stack', 'ফোর-লেভেল স্ট্যাক', 'Directional flyovers on levels 3 and 4', i05),
  def(6, 'Turbine / whirlpool', 'টারবাইন', 'Four sweeping spiral ramps around the centre', i06),
  def(7, 'Two-bridge roundabout', 'রাউন্ডঅ্যাবাউট ইন্টারচেঞ্জ', 'Elevated R 80 ring with a monument above the highway', i07),
  def(8, 'Partial cloverleaf (parclo)', 'পার্শিয়াল ক্লোভারলিফ', '2 loops + 2 big + 2 small connectors', i08),
  def(9, 'Diverging diamond (DDI)', 'ডাইভার্জিং ডায়মন্ড', 'Crossing road swaps sides under the bridge', i09),
  def(10, 'Directional T', 'ডিরেকশনাল টি', 'Two flyovers + two sweeping ramps, no loop', i10),
];
void line; void v3;
