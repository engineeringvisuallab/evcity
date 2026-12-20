import { Config } from '../core/Config';
import type { RiverNetwork, RiverSegment } from './RiverNetwork';

/**
 * RIVER PLAN (2026-12-20, user: "river jevabe ashe width barbe 100-400 m; jaiga bhedel onno sob ignore; old airport er jayga theke river soriye old airport er samner
 * paharer jhorna te naw; left side a river continue kore loop hobe; river gula sundor, smooth; r o river / lake add koro"). See HANDOFF_RIVER.md section 8.
 *
 * Runs ONCE (RiverNetwork.applyPlan) after the network and the STP / Hatikamrul moves, BEFORE the roads, rail, pads and buildings are planned. Pure function of the seed.
 * Config.terrain.river.plan.enabled = false -> the old rivers exactly.
 *
 *  1. The old main river's upper reach (through the old airport pad) is removed with every stream that fed it.
 *  2. The hill stream (jhorna) becomes the main river down to the sea. The path keeps every old node, but is made a smooth curve (Catmull-Rom, a point every ~50 m).
 *     Cascade = as before; from the pool at its foot the width grows 100 -> 400 m, stays 400 m, and opens to 500 m in the last km (estuary).
 *  3. The water level is a smooth, never rising profile kept below the natural ground over the whole width (no dikes) with a limited steepness.
 *  4. LEFT LOOP: a branch leaves the main river, runs west and south round the low plain and reaches the sea on its own (the land between the two mouths is an island).
 *  5. Extra rivers (E2 east to the sea, E3 north joining the north river) and three lakes (L1..L3).
 *  6. Every other river (north / west streams) keeps its place but is smoothed (Laplacian on the nodes).
 */

const sm = (a: number, b: number, x: number): number => {
  const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
  return t * t * (3 - 2 * t);
};
const key = (x: number, z: number): string => `${Math.round(x * 2)},${Math.round(z * 2)}`;

export const planStats = { snapped: 0, removed: 0, mainSegs: 0, mainLengthM: 0, poolD: 0, loopLengthM: 0, extraSegments: 0, maxHalfWidth: 0, mouthHalfWidth: 0, smoothed: 0 };

interface Pt { x: number; z: number; span: number; t: number; orig: boolean }

/** Catmull-Rom through the control points (they stay exactly), one point about every `step` m. */
function resample(ctrl: [number, number][], step: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < ctrl.length; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    const n = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number): number => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), z: f(p0[1], p1[1], p2[1], p3[1]), span: i, t, orig: k === 0 });
    }
  }
  const l = ctrl[ctrl.length - 1];
  out.push({ x: l[0], z: l[1], span: ctrl.length - 2, t: 1, orig: true });
  return out;
}

const blur = (a: number[], passes: number, keepEnds = true): number[] => {
  let v = a.slice();
  for (let p = 0; p < passes; p++) {
    const w = v.slice();
    for (let i = keepEnds ? 1 : 0; i < v.length - (keepEnds ? 1 : 0); i++) w[i] = 0.25 * v[Math.max(0, i - 1)] + 0.5 * v[i] + 0.25 * v[Math.min(v.length - 1, i + 1)];
    v = w;
  }
  return v;
};

interface Built { pts: Pt[]; ws: number[]; hw: number[]; wd: number[]; D: number[] }

interface Opts {
  step?: number;
  widthFn: (d: number, total: number) => number; // FULL width (m)
  depthFn: (w: number) => number;
  startWs?: number;
  endWs?: number;
  bankDrop: number;
  maxDrop: number;
  exactEnd?: boolean;
}

/** Water level profile for a polyline: kept below the lowest ground over the width, never rising downstream, limited steepness. */
function profile(base: (x: number, z: number) => number, pts: Pt[], hw: number[], o: Opts, from = 0, w0?: number): number[] {
  const n = pts.length;
  const c: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const px = -(b.z - a.z) / L, pz = (b.x - a.x) / L;
    let lo = Infinity;
    for (const f of [-0.8, -0.4, 0, 0.4, 0.8]) lo = Math.min(lo, base(pts[i].x + px * hw[i] * f, pts[i].z + pz * hw[i] * f));
    c.push(Math.max(0, lo - o.bankDrop));
  }
  const w = new Array<number>(n).fill(0);
  w[from] = w0 !== undefined ? Math.min(w0, c[from]) : o.startWs !== undefined ? Math.min(o.startWs, c[from]) : c[from];
  for (let i = from + 1; i < n; i++) w[i] = Math.min(c[i], w[i - 1]);
  for (let i = n - 2; i >= from; i--) {
    const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
    w[i] = Math.min(w[i], w[i + 1] + o.maxDrop * len);
  }
  if (o.endWs !== undefined && o.exactEnd) {
    // v3: the river ends exactly at the water level of the river it joins (no step); the reach before it is lowered gently (never above the ground, never rising)
    w[n - 1] = o.endWs;
    for (let i = n - 2; i >= from; i--) {
      const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
      w[i] = Math.max(Math.min(w[i], w[i + 1] + o.maxDrop * len), w[i + 1]);
    }
    return w;
  }
  if (o.endWs !== undefined) for (let i = from; i < n; i++) w[i] = Math.max(w[i], o.endWs);
  return w;
}

function build(base: (x: number, z: number) => number, ctrl: [number, number][], o: Opts): Built {
  const pts = resample(ctrl, o.step ?? 50);
  const D: number[] = [0];
  for (let i = 1; i < pts.length; i++) D.push(D[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  const total = D[D.length - 1];
  const hw = blur(pts.map((_, i) => o.widthFn(D[i], total) / 2), 3, false);
  const wd = blur(hw.map((h) => o.depthFn(h * 2)), 3, false);
  const ws = profile(base, pts, hw, o);
  return { pts, ws, hw, wd, D };
}

function emit(net: RiverNetwork, b: Built, fixed: boolean): number {
  let n = 0;
  for (let i = 0; i + 1 < b.pts.length; i++) {
    const A = b.pts[i], B = b.pts[i + 1];
    const len = Math.hypot(B.x - A.x, B.z - A.z);
    if (len < 1) continue;
    net.segments.push({ ax: A.x, az: A.z, bx: B.x, bz: B.z, len, wsA: b.ws[i], wsB: b.ws[i + 1], wdA: b.wd[i], wdB: b.wd[i + 1], hwA: b.hw[i], hwB: b.hw[i + 1], steps: 0, fixed });
    net.stats.lengthM += len;
    n++;
  }
  return n;
}

/** Control points of the designed rivers (world metres, x east, z south). */
const LOOP_CTRL: [number, number][] = [[-250, 1520], [-700, 1790], [-1150, 1930], [-1500, 2040], [-1650, 2300], [-1500, 2560], [-1250, 2760], [-1100, 2960], [-1050, 3200]];
const E2_CTRL: [number, number][] = [[3100, 1900], [2700, 2250], [2300, 2550], [1900, 2800], [1750, 3040], [1700, 3250]];
const E3_CTRL: [number, number][] = [[520, -3900], [480, -3600], [430, -3300], [470, -3150]];
/** Lakes (v1 plan): centre, radius. The level is found from the ground (below the lowest shore). */
const LAKES: [number, number, number][] = [[-2000, -2650, 250], [300, -2600, 250], [-400, 400, 250]];

/**
 * v3 (user's marked map, 2026-12-20): the old L1 / L2 / L3 go away, new lakes: top lake T (source of the north river), NE lake, E lake (source of east river 1),
 * and the "bend" lake (a chain of overlapping circles in the NW valley, all at one common water level). Spec = [x, z, R, group] (same group = one water level).
 */
const LAKES_V3: [number, number, number, number][] = [
  [-700, -4300, 300, 1],
  [3650, -2900, 300, 2],
  [3750, -1050, 280, 3],
  [-1650, -4380, 150, 4], [-1790, -4150, 150, 4], [-1840, -3920, 150, 4], [-1800, -3700, 140, 4],
];
/** v3: old lakes / ponds that are removed (x, z, tolerance m). Natural lakes (830,-1721) (1021,390) (2681,738), the ponds of the removed NW streams. */
export const V3_REMOVE_LAKES: [number, number, number][] = [
  [829, -1721, 40], [1021, 390, 40], [2681, 738, 40],
  [-2200, -3865, 40], [-1160, -2840, 40], [-920, -2633, 40],
  [3640, -2862, 40], [3320, -2876, 40],
];

export interface PlanLake { x: number; z: number; R: number; level: number; depth: number }

export function planLakes(base: (x: number, z: number) => number): PlanLake[] {
  const lowest = (x: number, z: number, R: number): number => {
    let lo = Infinity;
    for (let a = 0; a < 6.283; a += 0.4) for (const r of [0, R * 0.8, R * 1.25]) lo = Math.min(lo, base(x + Math.cos(a) * r, z + Math.sin(a) * r));
    return lo;
  };
  if (Config.terrain.river.plan.v3) {
    const grp = new Map<number, number>();
    for (const [x, z, R, g] of LAKES_V3) grp.set(g, Math.min(grp.get(g) ?? Infinity, lowest(x, z, R)));
    return LAKES_V3.map(([x, z, R, g]) => ({ x, z, R, level: grp.get(g)! - 0.4, depth: 6 + R * 0.02 }));
  }
  return LAKES.map(([x, z, R]) => ({ x, z, R, level: lowest(x, z, R) - 0.4, depth: 8 }));
}

/** v3: the main river continues into the sea (x -900..-500 at z ~3400). */
const MOUTH_EXT: [number, number][] = [[-640, 3150], [-690, 3420]];

/** v3 control points of the new big rivers (user's marked map, 2026-12-20). World metres, x east, z south. */
const WEST_CTRL: [number, number][] = [[-3750, -2150], [-3100, -1450], [-2450, -760], [-1330, 50], [-950, 330], [-600, 610], [-540, 1130], [-450, 1650]];
const NORTH_CTRL: [number, number][] = [[-560, -4180], [-420, -3850], [-280, -3500], [40, -3300], [440, -3180], [820, -2850], [1170, -2450], [1380, -1950], [1500, -1550], [1550, -1300]];
const E1_CTRL: [number, number][] = [[3480, -1050], [3000, -1050], [2500, -1020], [2150, -1000], [1900, -1000]];
const E2_V3_CTRL: [number, number][] = [[3900, 300], [3450, 200], [3000, 130], [2450, -100], [2000, -180], [1750, -200]];
const E3_V3_CTRL: [number, number][] = [[600, -4500], [520, -4100], [480, -3700], [450, -3300], [440, -3180]];
/** Old streams that are deleted completely (seed point: the stream nearest to it and everything connected to it). */
const REMOVE_STREAM_SEEDS: [number, number][] = [[-2800, -3930], [-3000, -3250], [-1000, -2700], [3800, -3000], [3440, -2850]];

const nearestIdx = (b: Built, x: number, z: number): { i: number; d: number } => {
  let bi = 0, bd = Infinity;
  for (let i = 0; i < b.pts.length; i++) { const d = Math.hypot(b.pts[i].x - x, b.pts[i].z - z); if (d < bd) { bd = d; bi = i; } }
  return { i: bi, d: bd };
};

/**
 * v3 design: west river, north river (from the top lake), east rivers 1 and 2, E3 (joins the north river). Old streams under / beside them and the NW stream group are removed;
 * old streams that lose their downstream part are joined to the nearest new river (orphan snap). No left loop, no old E2, no L1..L3 (see planLakes).
 */
function designV3(net: RiverNetwork, base: (x: number, z: number) => number, all: RiverSegment[], main: Built, mainWsAt: Map<string, number>): void {
  const cfg = Config.terrain.river.plan;
  const lakes = planLakes(base);
  const lakeAt = (x: number, z: number): PlanLake | undefined => lakes.find((l) => Math.hypot(l.x - x, l.z - z) < 60);
  const depthFn = (w: number): number => 2.2 + 3.0 * sm(60, 300, w);
  const common = { bankDrop: cfg.bankDrop, maxDrop: 0.06, step: 50, exactEnd: true };

  // snap the last control point onto the centre line of a target river
  const snapEnd = (ctrl: [number, number][], tgt: Built, reach: number): { ctrl: [number, number][]; ws: number | undefined } => {
    const last = ctrl[ctrl.length - 1];
    const n = nearestIdx(tgt, last[0], last[1]);
    if (n.d > reach) return { ctrl, ws: undefined };
    return { ctrl: ctrl.slice(0, -1).concat([[tgt.pts[n.i].x, tgt.pts[n.i].z]]), ws: tgt.ws[n.i] };
  };

  const north0 = snapEnd(NORTH_CTRL, main, 700);
  const topLake = lakeAt(-700, -4300);
  const north = build(base, north0.ctrl, { ...common, widthFn: (d) => cfg.northWidth[0] + (cfg.northWidth[1] - cfg.northWidth[0]) * sm(0, 3000, d), depthFn, startWs: topLake?.level, endWs: north0.ws });
  const west0 = snapEnd(WEST_CTRL, main, 700);
  const west = build(base, west0.ctrl, { ...common, widthFn: (d) => cfg.westWidth[0] + (cfg.westWidth[1] - cfg.westWidth[0]) * sm(0, 2500, d), depthFn, endWs: west0.ws });
  const e1c = snapEnd(E1_CTRL, main, 700);
  const eastLake = lakeAt(3750, -1050);
  const e1 = build(base, e1c.ctrl, { ...common, widthFn: (d) => cfg.e1Width[0] + (cfg.e1Width[1] - cfg.e1Width[0]) * sm(0, 1500, d), depthFn, startWs: eastLake?.level, endWs: e1c.ws });
  const e2c = snapEnd(E2_V3_CTRL, main, 700);
  const e2 = build(base, e2c.ctrl, { ...common, widthFn: (d) => cfg.e2Width[0] + (cfg.e2Width[1] - cfg.e2Width[0]) * sm(0, 1500, d), depthFn, endWs: e2c.ws });
  const e3c = snapEnd(E3_V3_CTRL, north, 700);
  const e3 = build(base, e3c.ctrl, { ...common, widthFn: (d) => cfg.e3Width[0] + (cfg.e3Width[1] - cfg.e3Width[0]) * sm(0, 1200, d), depthFn, endWs: e3c.ws });
  const rivers: Built[] = [north, west, e1, e2, e3];

  // ---- delete: the NW stream group (and the ponds of it, see TerrainGenerator)
  const nodeKeys = (s: RiverSegment): [string, string] => [key(s.ax, s.az), key(s.bx, s.bz)];
  const dead = new Set<RiverSegment>();
  for (const [sx, sz] of REMOVE_STREAM_SEEDS) {
    let seed: RiverSegment | null = null, sd = 350;
    for (const s of all) { if (s.fixed) continue; const d = Math.hypot((s.ax + s.bx) / 2 - sx, (s.az + s.bz) / 2 - sz); if (d < sd) { sd = d; seed = s; } }
    if (!seed) continue;
    const byNode = new Map<string, RiverSegment[]>();
    for (const s of all) if (!s.fixed) for (const k of nodeKeys(s)) { let l = byNode.get(k); if (!l) byNode.set(k, (l = [])); l.push(s); }
    const q = [seed]; dead.add(seed);
    while (q.length) { const c = q.pop()!; for (const k of nodeKeys(c)) for (const o of byNode.get(k) ?? []) if (!dead.has(o)) { dead.add(o); q.push(o); } }
  }
  // ---- delete: old streams that run under / beside the new rivers
  const nearRiver = (x: number, z: number): boolean => {
    for (const r of rivers) for (let i = 0; i < r.pts.length; i++) if (Math.hypot(r.pts[i].x - x, r.pts[i].z - z) < r.hw[i] + 70) return true;
    return false;
  };
  for (const s of all) if (!s.fixed && !dead.has(s) && nearRiver((s.ax + s.bx) / 2, (s.az + s.bz) / 2)) dead.add(s);
  const goneKeys = new Set<string>();
  for (const s of dead) for (const k of nodeKeys(s)) goneKeys.add(k);
  const keep = all.filter((s) => !dead.has(s));
  all.length = 0; for (const s of keep) all.push(s);
  planStats.removed += dead.size;

  // ---- add
  for (const r of rivers) planStats.extraSegments += emit(net, r, true);
  net.ponds.splice(0, net.ponds.length, ...net.ponds.filter((p) => !V3_REMOVE_LAKES.some(([x, z, t]) => Math.hypot(p.x - x, p.z - z) < t)));

  // ---- orphans: a stream whose downstream part was deleted runs into the nearest new river instead
  const startKeys = new Set<string>();
  for (const s of all) startKeys.add(key(s.ax, s.az));
  const targets: Built[] = [main, ...rivers];
  let snapped = 0;
  for (const s of all) {
    if (s.fixed) continue;
    const kb = key(s.bx, s.bz);
    if (!goneKeys.has(kb) || startKeys.has(kb)) continue;
    let best: { b: Built; i: number; d: number } | null = null;
    for (const b of targets) { const n = nearestIdx(b, s.bx, s.bz); if (!best || n.d < best.d) best = { b, i: n.i, d: n.d }; }
    if (!best || best.d > 1200) continue;
    s.bx = best.b.pts[best.i].x; s.bz = best.b.pts[best.i].z;
    s.len = Math.hypot(s.bx - s.ax, s.bz - s.az);
    s.wsB = best.b.ws[best.i];
    if (s.wsA < s.wsB) s.wsA = s.wsB;
    snapped++;
  }
  planStats.smoothed += 0;
  planStats.snapped = snapped;
  planStats.loopLengthM = 0;
  void mainWsAt;
}

export function planRiver(net: RiverNetwork, base: (x: number, z: number) => number): void {
  const cfg = Config.terrain.river.plan;
  const v3 = cfg.v3;
  const all = net.segments;
  const nearestStart = (x: number, z: number, maxD: number): RiverSegment | null => {
    let best: RiverSegment | null = null, bd = maxD;
    for (const s of all) { const d = Math.hypot(s.ax - x, s.az - z); if (d < bd) { bd = d; best = s; } }
    return best;
  };
  const byA = new Map<string, RiverSegment>();
  for (const s of all) byA.set(key(s.ax, s.az), s);
  const down = (s: RiverSegment): RiverSegment | undefined => byA.get(key(s.bx, s.bz));
  const follow = (from: RiverSegment, stop?: Set<RiverSegment>): RiverSegment[] => {
    const out: RiverSegment[] = [];
    const seen = new Set<RiverSegment>();
    let c: RiverSegment | undefined = from;
    while (c && !seen.has(c) && out.length < 3000) {
      if (stop && stop.has(c)) break;
      out.push(c); seen.add(c); c = down(c);
    }
    return out;
  };

  // ---- 1 + 2: the new main chain and the old airport reach
  const start = nearestStart(cfg.source.x, cfg.source.z, 80);
  if (!start) return;
  const chain = follow(start);
  const chainSet = new Set(chain);
  const oldStart = nearestStart(cfg.oldSource.x, cfg.oldSource.z, 120);
  const dead = new Set<RiverSegment>();
  if (oldStart && !chainSet.has(oldStart)) {
    for (const s of follow(oldStart, chainSet)) dead.add(s);
    // everything that fed the removed reach
    const ups = new Map<string, RiverSegment[]>();
    for (const s of all) { const k = key(s.bx, s.bz); let l = ups.get(k); if (!l) ups.set(k, (l = [])); l.push(s); }
    const q = [...dead];
    while (q.length) {
      const s = q.pop()!;
      for (const u of ups.get(key(s.ax, s.az)) ?? []) if (!dead.has(u) && !chainSet.has(u)) { dead.add(u); q.push(u); }
    }
  }
  planStats.removed = dead.size;

  // control points = every old node of the chain (a river junction stays exactly where it was)
  const ctrl: [number, number][] = [[chain[0].ax, chain[0].az]];
  for (const s of chain) ctrl.push([s.bx, s.bz]);
  const oldSegs = chain.length;
  if (v3) for (const q of MOUTH_EXT) ctrl.push(q); // the river continues straight into the sea (user: down to z ~3400, x -900..-500)
  const oldWs = (p: Pt): number => { if (p.span >= oldSegs) return 0; const s = chain[p.span]; return s.wsA + (s.wsB - s.wsA) * p.t; };
  const oldHw = (p: Pt): number => { if (p.span >= oldSegs) return chain[oldSegs - 1].hwB; const s = chain[p.span]; return s.hwA + (s.hwB - s.hwA) * p.t; };
  const oldWd = (p: Pt): number => { if (p.span >= oldSegs) return chain[oldSegs - 1].wdB; const s = chain[p.span]; return s.wdA + (s.wdB - s.wdA) * p.t; };

  const pts = resample(ctrl, 50);
  // a wide river needs gentle bends: smooth the centre line (junctions with other streams, the cascade, the source and the estuary stay where they are)
  const joint = new Set<string>();
  for (const s of all) if (!chainSet.has(s) && !dead.has(s)) { joint.add(key(s.ax, s.az)); joint.add(key(s.bx, s.bz)); }
  const firstWide = pts.findIndex((p) => oldWs(p) < cfg.poolWs);
  const lockP = pts.map((p, i) => i <= Math.max(2, firstWide + 2) || i >= pts.length - 10 || (p.orig && joint.has(key(p.x, p.z))));
  for (let pass = 0; pass < cfg.smoothPasses; pass++) {
    const nx = pts.map((p) => p.x), nz = pts.map((p) => p.z);
    for (let i = 1; i < pts.length - 1; i++) if (!lockP[i]) { nx[i] = 0.5 * pts[i].x + 0.25 * (pts[i - 1].x + pts[i + 1].x); nz[i] = 0.5 * pts[i].z + 0.25 * (pts[i - 1].z + pts[i + 1].z); }
    for (let i = 0; i < pts.length; i++) { pts[i].x = nx[i]; pts[i].z = nz[i]; }
  }
  const D: number[] = [0];
  for (let i = 1; i < pts.length; i++) D.push(D[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  const total = D[D.length - 1];
  let poolI = pts.findIndex((p) => oldWs(p) < cfg.poolWs);
  if (poolI < 0) poolI = 0;
  const poolD = D[poolI];
  planStats.poolD = poolD;
  const extI = v3 ? pts.findIndex((p) => p.span >= oldSegs) : -1; // first point of the mouth extension
  const totalW = extI >= 0 ? D[extI] : total; // the estuary (500 m) is reached at the old mouth
  const wFn = (i: number): number => {
    if (i < poolI) return oldHw(pts[i]) * 2;
    const d = D[i] - poolD;
    let w = cfg.widthMin + (cfg.widthMain - cfg.widthMin) * sm(0, cfg.growLen, d);
    w += (cfg.widthMouth - cfg.widthMain) * sm(totalW - cfg.mouthLen, totalW, Math.min(D[i], totalW));
    if (v3) {
      // user: the main river is a little wider near its source (x 2450..2850, z -3150..-2700)
      const sb = cfg.sourceBump;
      w = Math.max(w, sb.width * (1 - sm(sb.r0, sb.r1, Math.hypot(pts[i].x - sb.x, pts[i].z - sb.z))));
      if (extI >= 0 && i >= extI) w = cfg.widthMouth + (cfg.extWidth - cfg.widthMouth) * sm(0, 300, D[i] - D[extI]);
    }
    return w;
  };
  // the land beside the river limits the width: where the ground rises more than `relief` m above the water the river stays narrower (no canyon walls), never below `minHalf`
  const o0: Opts = { widthFn: () => 0, depthFn: () => 0, bankDrop: cfg.bankDrop, maxDrop: cfg.maxDrop };
  const narrow = pts.map(() => 25);
  const wsPre = profile(base, pts, narrow, o0, Math.max(0, poolI - 1), oldWs(pts[Math.max(0, poolI - 1)]));
  const lim = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const px = -(b.z - a.z) / L, pz = (b.x - a.x) / L;
    const want = wFn(i) / 2;
    const reach = (side: number): number => {
      for (let r = 30; r <= want; r += 10) if (base(p.x + px * side * r, p.z + pz * side * r) > wsPre[i] + cfg.relief) return r - 10;
      return want;
    };
    const eL = reach(1), eR = reach(-1);
    return i < poolI || D[i] > totalW - cfg.mouthLen * 1.5 ? want : Math.min(want, Math.max(cfg.minHalf, Math.min(eL, eR) * 0.7 + 0.15 * (eL + eR)));
  });
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < lim.length; i++) lim[i] = Math.min(lim[i], lim[i - 1] + cfg.widthRate * (D[i] - D[i - 1]));
    for (let i = lim.length - 2; i >= 0; i--) lim[i] = Math.min(lim[i], lim[i + 1] + cfg.widthRate * (D[i + 1] - D[i]));
  }
  const hw = blur(lim, 6, false);
  const depthOf = (w: number): number => cfg.depthMin + (cfg.depthMax - cfg.depthMin) * sm(100, 400, w);
  const wd = blur(pts.map((p, i) => (i < poolI ? oldWd(p) : depthOf(hw[i] * 2))), 4, false);
  const o: Opts = { widthFn: () => 0, depthFn: depthOf, bankDrop: cfg.bankDrop, maxDrop: cfg.maxDrop };
  const ws = new Array<number>(pts.length).fill(0);
  for (let i = 0; i < poolI; i++) ws[i] = oldWs(pts[i]);
  const prof = profile(base, pts, hw, o, Math.max(0, poolI - 1), Math.min(oldWs(pts[Math.max(0, poolI - 1)]), 1e9));
  for (let i = Math.max(0, poolI - 1); i < pts.length; i++) ws[i] = prof[i];
  for (let i = 1; i < pts.length; i++) ws[i] = Math.min(ws[i], ws[i - 1]);
  // the last old nodes were at sea level (estuary): keep the water exactly 0 there
  for (let i = 0; i < pts.length; i++) if (oldWs(pts[i]) <= 0 && ws[i] > 0) ws[i] = 0;
  const main: Built = { pts, ws, hw, wd, D };

  // remove the old chain + the airport reach, add the new main river
  const keep = all.filter((s) => !chainSet.has(s) && !dead.has(s));
  all.length = 0;
  for (const s of keep) all.push(s);
  planStats.mainSegs = emit(net, main, true);
  planStats.mainLengthM = total;
  planStats.maxHalfWidth = Math.max(...hw);
  planStats.mouthHalfWidth = hw[hw.length - 1];
  const mainWsAt = new Map<string, number>();
  pts.forEach((p, i) => { if (p.orig) mainWsAt.set(key(p.x, p.z), ws[i]); });

  if (!v3) {
    // ---- 4: the left loop (a branch of the main river that reaches the sea on its own)
    let bi = 0, bd = Infinity;
    pts.forEach((p, i) => { const d = Math.hypot(p.x - cfg.loopFrom.x, p.z - cfg.loopFrom.z); if (d < bd) { bd = d; bi = i; } });
    const loopCtrl: [number, number][] = [[pts[bi].x, pts[bi].z], ...LOOP_CTRL];
    const loop = build(base, loopCtrl, {
      widthFn: (d) => cfg.loopWidth * (0.55 + 0.45 * sm(0, 1200, d)),
      depthFn: (w) => 1.8 + 3.2 * sm(60, 300, w), startWs: ws[bi], bankDrop: cfg.bankDrop, maxDrop: cfg.maxDrop, step: 50,
    });
    loop.hw[0] = Math.min(loop.hw[0], hw[bi]);
    // the loop ends in the sea: water at 0 where the ground is at / below the shore
    for (let i = 0; i < loop.pts.length; i++) if (base(loop.pts[i].x, loop.pts[i].z) < 0.8) loop.ws[i] = 0;
    planStats.loopLengthM = loop.D[loop.D.length - 1];
    planStats.extraSegments += emit(net, loop, true);

    // ---- 5: extra rivers
    const e2 = build(base, E2_CTRL, { widthFn: (d) => 120 * (0.3 + 0.7 * sm(0, 700, d)), depthFn: (w) => 1.8 + 2.4 * sm(40, 200, w), bankDrop: cfg.bankDrop, maxDrop: 0.06, step: 50 });
    for (let i = 0; i < e2.pts.length; i++) if (base(e2.pts[i].x, e2.pts[i].z) < 0.8) e2.ws[i] = 0;
    planStats.extraSegments += emit(net, e2, true);
    // E3 joins the north river: the last point snaps to the nearest old node
    let jn: { x: number; z: number; ws: number } | null = null, jd = 400;
    for (const s of all) { if (s.fixed) continue; const d = Math.hypot(s.bx - 470, s.bz + 3100); if (d < jd) { jd = d; jn = { x: s.bx, z: s.bz, ws: s.wsB }; } }
    if (jn) {
      const e3c = E3_CTRL.slice(0, -1).concat([[jn.x, jn.z]]);
      const e3 = build(base, e3c, { widthFn: (d) => 80 * (0.35 + 0.65 * sm(0, 500, d)), depthFn: (w) => 1.6 + 1.6 * sm(30, 120, w), endWs: jn.ws, bankDrop: cfg.bankDrop, maxDrop: 0.06, step: 50 });
      planStats.extraSegments += emit(net, e3, true);
    }

  } else {
    designV3(net, base, all, main, mainWsAt);
  }

  // ---- 3b: streams that join the main river take its new water level at the junction (their upper reaches are raised if needed, never the other way)
  const downNow = new Map<string, RiverSegment>();
  for (const s of all) if (!s.fixed) downNow.set(key(s.ax, s.az), s);
  for (let pass = 0; pass < 60; pass++) {
    let ch = false;
    for (const s of all) {
      if (s.fixed) continue;
      const d = downNow.get(key(s.bx, s.bz));
      const target = d ? d.wsA : mainWsAt.get(key(s.bx, s.bz));
      if (target === undefined || Math.abs(s.wsB - target) < 1e-6) continue;
      s.wsB = target;
      if (s.wsA < s.wsB) s.wsA = s.wsB;
      ch = true;
    }
    if (!ch) break;
  }

  // ---- 6: smooth every other river (Laplacian on the nodes; junctions with the new rivers, mouths and sources stay)
  const pos = new Map<string, { x: number; z: number; nb: Set<string>; lock: boolean }>();
  const node = (x: number, z: number, lock: boolean) => {
    const k = key(x, z);
    let n = pos.get(k);
    if (!n) pos.set(k, (n = { x, z, nb: new Set(), lock }));
    else if (lock) n.lock = true;
    return n;
  };
  for (const s of all) {
    const a = node(s.ax, s.az, !!s.fixed || s.wsA <= 0.8), b = node(s.bx, s.bz, !!s.fixed || s.wsB <= 0.8);
    a.nb.add(key(s.bx, s.bz)); b.nb.add(key(s.ax, s.az));
  }
  for (const s of all) if (s.fixed) { node(s.ax, s.az, true); node(s.bx, s.bz, true); }
  for (const n of pos.values()) if (n.nb.size === 1) n.lock = true; // sources
  for (const n of pos.values()) if (n.nb.size > 2) n.lock = true; // junctions
  for (let pass = 0; pass < 3; pass++) {
    const nxt = new Map<string, [number, number]>();
    for (const [k, n] of pos) {
      if (n.lock || n.nb.size === 0) continue;
      let sx = 0, sz = 0;
      for (const m of n.nb) { const q = pos.get(m)!; sx += q.x; sz += q.z; }
      nxt.set(k, [n.x * 0.4 + (sx / n.nb.size) * 0.6, n.z * 0.4 + (sz / n.nb.size) * 0.6]);
    }
    for (const [k, v] of nxt) { const n = pos.get(k)!; n.x = v[0]; n.z = v[1]; }
  }
  let moved = 0;
  for (const s of all) {
    if (s.fixed) continue;
    const a = pos.get(key(s.ax, s.az))!, b = pos.get(key(s.bx, s.bz))!;
    if (a.x !== s.ax || a.z !== s.az || b.x !== s.bx || b.z !== s.bz) moved++;
    s.ax = a.x; s.az = a.z; s.bx = b.x; s.bz = b.z;
    s.len = Math.hypot(s.bx - s.ax, s.bz - s.az);
  }
  planStats.smoothed = moved;
}
