// STEP 3 (EV upgrade): Bogura-kit superstructures on the plain road bridges.
// The game deck, parapets, abutments and the deck collider stay exactly as RingBridgeGeometry builds them. This file only adds the steel / concrete
// superstructure that a real bridge of that span would need (truss, tied arch, cable-stayed pylons, bowstring), plus the piers at the sub-span joints.
// All members stand OUTSIDE the parapets (u = ±(W + gap)) or high above the lanes (>= 6.8 m), so no lane, no car and no collider is touched.
// Built in world coordinates along the road's own frames (the members follow the deck line exactly, also on a slight curve).
import * as THREE from 'three';
import type { RoadNetwork } from '../RoadNetwork';
import type { BridgeSpec, RoadSpec } from '../RoadTypes';
import { STRUCT } from './RingStructures';
import { ProtoBuilder, v3, type MatKey, type V3 } from '../../protokit/ProtoKit';

export type SkinKind = 'stayed' | 'arch' | 'truss' | 'camel' | 'pony' | 'bow' | 'seaStayed';

export interface SkinPlan {
  kind: SkinKind;
  roadId: number;
  /** Arc length (m) of the main span ends (between the abutments) and the sub-span joints (piers), s0 first, s1 last. */
  joints: number[];
  W: number;
  narrow: boolean;
  steel: MatKey;
}

/** Numbers of the skins (one place). */
export const SKIN = {
  /** Lateral gap (m) between the deck edge and the member centre line. */
  gap: 0.8,
  /** Main span shorter than this: left as the plain girder. */
  minSpan: 30,
  /** Road deviation from its chord above this (m): curved bridge, left plain. */
  maxDev: 5.5,
  /** Grade above this = "steep": parallel chord truss that follows the deck. */
  steep: 0.035,
  /** Max sub-span (m) per kind. */
  maxSub: { truss: 100, camel: 125, pony: 60, arch: 140, bow: 60 },
  /** Narrow road = deck half width up to this. */
  narrowW: 8,
  /** Sea link navigation span (m) between the two pylons, and the back span the stays reach on the outer side. */
  seaMain: 320,
  seaBack: 140,
} as const;

interface F { x: number; y: number; z: number; nx: number; nz: number }

function frameAt(r: RoadSpec, s: number): F {
  const n = r.xs.length;
  let lo = 0, hi = n - 1;
  while (lo < hi - 1) { const m = (lo + hi) >> 1; if (r.cum[m] <= s) lo = m; else hi = m; }
  const j = Math.min(n - 1, lo + 1);
  const t = Math.min(1, Math.max(0, (s - r.cum[lo]) / Math.max(1e-6, r.cum[j] - r.cum[lo])));
  const nxm = r.nx[lo] + (r.nx[j] - r.nx[lo]) * t, nzm = r.nz[lo] + (r.nz[j] - r.nz[lo]) * t;
  const nl = Math.hypot(nxm, nzm) || 1;
  return { x: r.xs[lo] + (r.xs[j] - r.xs[lo]) * t, y: r.ys[lo] + (r.ys[j] - r.ys[lo]) * t, z: r.zs[lo] + (r.zs[j] - r.zs[lo]) * t, nx: nxm / nl, nz: nzm / nl };
}

function natAt(r: RoadSpec, s: number): number {
  const k = Math.max(0, Math.min(r.xs.length - 1, Math.round(s / r.step)));
  let low = Infinity;
  for (let q = k - 1; q <= k + 1; q++) low = Math.min(low, r.hNat[Math.min(r.xs.length - 1, Math.max(0, q))]);
  return low;
}

/** Another road near the bridge body (would cross a member): checked along both member lines. */
function crowded(roads: RoadNetwork, r: RoadSpec, s0: number, s1: number, W: number): boolean {
  const end = Math.max(14, W + 10);
  for (let s = s0 + end; s <= s1 - end; s += 6) {
    const f = frameAt(r, s);
    for (const o of roads.roads) {
      if (o.id === r.id) continue;
      const reach = W + 2 + o.halfWidth;
      for (let q = 0; q + 1 < o.xs.length; q++) {
        const ax = o.xs[q], az = o.zs[q];
        if (Math.abs(f.x - ax) > reach + 40 || Math.abs(f.z - az) > reach + 40) continue;
        const bx = o.xs[q + 1] - ax, bz = o.zs[q + 1] - az;
        const l2 = bx * bx + bz * bz || 1;
        const t = Math.max(0, Math.min(1, ((f.x - ax) * bx + (f.z - az) * bz) / l2));
        const oy = o.ys[q] + (o.ys[q + 1] - o.ys[q]) * t;
        if (Math.hypot(f.x - ax - bx * t, f.z - az - bz * t) < reach && oy > f.y - 4 && oy < f.y + 18) return true; // a road passing UNDER is fine (piers check it)
      }
    }
  }
  return false;
}

/** Another road within pier reach of (x, z) (any height): no pier / pylon foot there. */
export function roadAt(roads: RoadNetwork, selfId: number, x: number, z: number, pad = 5): boolean {
  for (const o of roads.roads) {
    if (o.id === selfId) continue;
    const reach = o.halfWidth + o.shoulder + pad;
    for (let q = 0; q + 1 < o.xs.length; q++) {
      const ax = o.xs[q], az = o.zs[q];
      if (Math.abs(x - ax) > reach + 40 || Math.abs(z - az) > reach + 40) continue;
      const bx = o.xs[q + 1] - ax, bz = o.zs[q + 1] - az;
      const l2 = bx * bx + bz * bz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / l2));
      if (Math.hypot(x - ax - bx * t, z - az - bz * t) < reach) return true;
    }
  }
  return false;
}

/** The plan of the skin of one structure, or null (stays plain). `signature` = it already has its own design (ring designs, strait, node). */
export function planSkin(roads: RoadNetwork, b: BridgeSpec, signature: boolean, k: number): SkinPlan | null {
  if (signature) return null;
  const r = roads.roads[b.roadId];
  const ap = Math.ceil(STRUCT.approach / r.step);
  const k0 = Math.min(b.i1, b.i0 + ap), k1 = Math.max(b.i0, b.i1 - ap);
  const s0 = r.cum[k0], s1 = r.cum[k1];
  const Lm = s1 - s0;
  if (Lm < SKIN.minSpan) return null;
  // STEP 5+7 EV: the long curved sea bridges of the sea links get a cable-stayed NAVIGATION span (320 m) over the highest deck point (the ship channel)
  if (r.name.startsWith('SL-')) {
    if (Lm < 700) return null;
    let kc = k0;
    for (let k = k0; k <= k1; k++) if (r.ys[k] > r.ys[kc] + 0.01) kc = k;
    const sc = Math.min(s1 - 320, Math.max(s0 + 320, r.cum[kc]));
    return { kind: 'seaStayed', roadId: r.id, joints: [sc - SKIN.seaMain / 2, sc + SKIN.seaMain / 2], W: b.deckHalfWidth, narrow: false, steel: 'steelWhite' };
  }
  const ax = r.xs[b.i0], az = r.zs[b.i0], bx = r.xs[b.i1], bz = r.zs[b.i1];
  const L = Math.hypot(bx - ax, bz - az) || 1;
  let dev = 0;
  for (let i = b.i0; i <= b.i1; i++) {
    const t = ((r.xs[i] - ax) * (bx - ax) + (r.zs[i] - az) * (bz - az)) / (L * L);
    dev = Math.max(dev, Math.hypot(r.xs[i] - (ax + t * (bx - ax)), r.zs[i] - (az + t * (bz - az))));
  }
  if (dev > SKIN.maxDev) return null;
  const W = b.deckHalfWidth;
  if (crowded(roads, r, s0, s1, W)) return null;
  const narrow = W <= SKIN.narrowW;
  const grade = Math.abs(r.ys[k1] - r.ys[k0]) / Lm;
  let kind: SkinKind;
  if (grade > SKIN.steep) kind = narrow ? 'truss' : 'pony';
  else if (Lm >= 250 && ![0.25, 0.75, 0.125, 0.875].some((t) => { const f = frameAt(r, s0 + Lm * t); return [-1, 0, 1].some((sd) => roadAt(roads, r.id, f.x + f.nx * sd * (W + 2.4), f.z + f.nz * sd * (W + 2.4))); })) kind = 'stayed';
  else if (narrow) kind = Lm >= 120 ? (k % 2 ? 'truss' : 'camel') : Lm >= 60 ? 'camel' : 'bow';
  else kind = Lm >= 60 ? 'arch' : 'bow';
  const sub = kind === 'stayed' ? Lm : SKIN.maxSub[kind];
  const n = Math.max(1, Math.ceil(Lm / sub - 0.05));
  const joints: number[] = [];
  for (let i = 0; i <= n; i++) joints.push(s0 + (Lm * i) / n);
  const steel: MatKey = kind === 'truss' ? 'steelRed' : kind === 'camel' ? 'steelGreen' : kind === 'pony' ? 'steelGrey' : kind === 'bow' ? 'concreteWarm' : 'steelWhite';
  return { kind, roadId: r.id, joints, W, narrow, steel };
}

/** Build the skin (visual only). */
export function buildSkin(roads: RoadNetwork, p: SkinPlan): THREE.Group {
  const r = roads.roads[p.roadId];
  const b = new ProtoBuilder();
  const W = p.W, U = W + SKIN.gap;
  const P = (s: number, u: number, h: number): V3 => { const f = frameAt(r, s); return v3(f.x + f.nx * u, f.y + h, f.z + f.nz * u); };
  const sides = [-1, 1];

  // edge brackets: short outrigger under the member line at every panel point, from inside the deck edge out to the member
  const bracket = (s: number): void => { for (const sd of sides) b.beam('steelDark', P(s, sd * (W - 0.4), -0.55), P(s, sd * (U + 0.5), -0.55), 0.5, 0.8); };
  // bottom chord / tie girder along the deck edge
  const tie = (sa: number, sb: number, mat: MatKey, w: number, h: number, y = -0.1): void => {
    const n = Math.max(2, Math.ceil((sb - sa) / 6));
    for (const sd of sides) { const pts: V3[] = []; for (let i = 0; i <= n; i++) pts.push(P(sa + ((sb - sa) * i) / n, sd * U, y)); b.polyBeam(mat, pts, w, h); }
  };

  // ---------------------------------------------------------------- piers at the sub-span joints (the girder piers of the road are dropped for skinned bridges)
  const pierAt = (s: number, wide = false): void => {
    const f = frameAt(r, s);
    const top = f.y - STRUCT.deckDepth;
    const foot = natAt(r, s) - 4;
    if (top - foot < 3) return;
    const us = p.narrow ? [0] : wide ? [-U, U] : [-W * 0.5, W * 0.5];
    if (us.some((u) => { const q = P(s, u, 0); return roadAt(roads, r.id, q.x, q.z); })) return; // a road below: the continuous girder spans over it
    for (const u of us) { const q = P(s, u, 0); b.column('concrete', q.x, q.z, foot, top - 1.1, p.narrow ? 1.4 : 1.6, 16, p.narrow ? 1.1 : 1.3); }
    b.beam('concrete', P(s, -(wide ? U + 1 : W - 0.6), -STRUCT.deckDepth - 0.55), P(s, wide ? U + 1 : W - 0.6, -STRUCT.deckDepth - 0.55), 2.4, 1.1);
  };
  const J = p.joints;
  for (let i = 1; i + 1 < J.length; i++) pierAt(J[i], p.kind !== 'bow');

  // ---------------------------------------------------------------- per kind
  if (p.kind === 'truss' || p.kind === 'camel' || p.kind === 'pony') {
    const pony = p.kind === 'pony';
    for (let i = 0; i + 1 < J.length; i++) {
      const sa = J[i], sb = J[i + 1], Ls = sb - sa;
      const H0 = pony ? 4.2 : p.kind === 'camel' ? 7.2 : Math.max(7.6, Math.min(11, Ls / 9));
      const Hmax = p.kind === 'camel' ? Math.max(H0 + 1, Math.min(14, Ls / 6.5)) : H0;
      const panelLen = pony ? 5 : H0 * 1.05;
      const n = Math.max(4, 2 * Math.round(Ls / panelLen / 2));
      const S = (j: number): number => sa + (Ls * j) / n;
      const Ht = (j: number): number => (p.kind === 'camel' ? H0 + (Hmax - H0) * Math.sin((Math.PI * j) / n) : H0);
      const sz = pony ? 0.55 : 0.85;
      for (const sd of sides) {
        const bot = (j: number): V3 => P(S(j), sd * U, 0.1);
        const top = (j: number): V3 => P(S(j), sd * U, Ht(j));
        for (let j = 0; j < n; j++) {
          b.beam(p.steel, bot(j), bot(j + 1), sz, sz * 1.3);
          if (j > 0 && j < n - 1) b.beam(p.steel, top(j), top(j + 1), sz, sz * 1.3);
        }
        // inclined end posts (a real through truss): from the bearing to the first top panel point
        b.beam(p.steel, bot(0), top(1), sz, sz * 1.3);
        b.beam(p.steel, bot(n), top(n - 1), sz, sz * 1.3);
        for (let j = 1; j < n; j++) b.beam(p.steel, bot(j), top(j), sz * 0.6, sz * 0.6); // verticals
        for (let j = 1; j < n - 1; j++) { // diagonals: Pratt (in tension toward mid-span)
          if (j < n / 2) b.beam(p.steel, top(j), bot(j + 1), sz * 0.7, sz * 0.7);
          else b.beam(p.steel, bot(j), top(j + 1), sz * 0.7, sz * 0.7);
        }
      }
      for (let j = 0; j <= n; j++) bracket(S(j));
      if (!pony && W <= 16) { // top lateral bracing + portal frames (clear height >= 6.8 m over the lanes)
        for (let j = 1; j < n - 1; j++) {
          b.beam(p.steel, P(S(j), -U, Ht(j)), P(S(j), U, Ht(j)), 0.45, 0.6);
          b.beam('steelDark', P(S(j), -U, Ht(j)), P(S(j + 1), U, Ht(j + 1)), 0.25, 0.25);
          b.beam('steelDark', P(S(j), U, Ht(j)), P(S(j + 1), -U, Ht(j + 1)), 0.25, 0.25);
        }
        b.beam(p.steel, P(S(n - 1), -U, Ht(n - 1)), P(S(n - 1), U, Ht(n - 1)), 0.45, 0.6);
        for (const j of [1, n - 1]) { // portal knee braces + name plate
          for (const sd of sides) b.beam(p.steel, P(S(j), sd * U, Ht(j) - 2.2), P(S(j), sd * (U - 2.2), Ht(j)), 0.35, 0.35);
          b.beam('steelYellow', P(S(j), -2.2, Ht(j) - 0.9), P(S(j), 2.2, Ht(j) - 0.9), 0.15, 0.9);
        }
      }
    }
  } else if (p.kind === 'arch' || p.kind === 'bow') {
    const bow = p.kind === 'bow';
    for (let i = 0; i + 1 < J.length; i++) {
      const sa = J[i], sb = J[i + 1], Ls = sb - sa;
      const rise = Math.min(bow ? 9 : 30, Ls * (bow ? 0.16 : 0.19));
      const n = 24;
      const A = (t: number, sd: number): V3 => P(sa + Ls * t, sd * U, 0.2 + rise * 4 * t * (1 - t));
      const asz = bow ? [1.0, 1.1] : [1.3, 1.6];
      for (const sd of sides) {
        const pts: V3[] = []; for (let j = 0; j <= n; j++) pts.push(A(j / n, sd));
        b.polyBeam(p.steel, pts, asz[0], asz[1]);
        // springing blocks (knuckles) where the arch meets the tie
        for (const t of [0, 1]) { const q = A(t, sd); b.box(bow ? 'concreteWarm' : 'concreteDark', q.x, q.y - 0.4, q.z, 3, 2, 2, 0); }
      }
      tie(sa, sb, bow ? 'concreteWarm' : p.steel, bow ? 0.9 : 1.0, bow ? 1.2 : 1.6, -0.3);
      const hn = Math.max(4, Math.round(Ls / (bow ? 4.5 : 5.5)));
      for (const sd of sides) {
        for (let j = 1; j < hn; j++) {
          const t = j / hn;
          if (bow) { const q = A(t, sd); b.beam('concreteWarm', P(sa + Ls * t, sd * U, 0), q, 0.35, 0.35); continue; }
          // network arch: two crossing inclined hangers per node (Nielsen-Lohse / network pattern)
          for (const dt of [-0.12, 0.12]) { const ta = t + dt; if (ta <= 0.03 || ta >= 0.97) continue; b.rod('cable', P(sa + Ls * t, sd * U, 0.3), A(ta, sd), 0.06, 6); }
        }
      }
      for (let j = 0; j <= hn; j++) bracket(sa + (Ls * j) / hn);
      if (!bow && W <= 14) for (let j = 4; j <= n - 4; j += 2) { const t = j / n; if (0.2 + rise * 4 * t * (1 - t) < 8) continue; b.beam(p.steel, A(t, -1), A(t, 1), 0.6, 0.8); }
    }
  } else if (p.kind === 'stayed') {
    const s0 = J[0], s1 = J[J.length - 1], Lm = s1 - s0;
    const pyl = [s0 + Lm * 0.25, s1 - Lm * 0.25];
    const main = pyl[1] - pyl[0];
    const Hp = Math.min(70, Math.max(32, main * 0.22));
    const legU = U + 1.6;
    for (const sp of pyl) {
      const f = frameAt(r, sp);
      const foot = natAt(r, sp) - 4;
      // H pylon: two tapered legs, a strut under the deck, one at the top, one at mid height
      for (const sd of sides) {
        const base = P(sp, sd * legU, 0), q = P(sp, sd * (legU - 0.8), Hp);
        b.beam('concrete', v3(base.x, foot, base.z), v3(base.x, f.y, base.z), 3.6, 4.4);
        b.beam('concrete', v3(base.x, f.y, base.z), q, 2.6, 3.4);
        b.box('concreteDark', base.x, foot + 1.5, base.z, 9, 3, 9, 0);
      }
      b.beam('concrete', P(sp, -legU, -STRUCT.deckDepth - 0.8), P(sp, legU, -STRUCT.deckDepth - 0.8), 3.2, 1.8);
      if (W <= 16) b.beam('concrete', P(sp, -(legU - 0.8), Hp - 1.5), P(sp, legU - 0.8, Hp - 1.5), 2.4, 2.4);
      b.beam('concrete', P(sp, -(legU - 0.4), Hp * 0.55), P(sp, legU - 0.4, Hp * 0.55), 2.2, 2.0);
      for (const sd of sides) {
        const q = P(sp, sd * (legU - 0.8), Hp + 2.5);
        b.box('steelRed', q.x, q.y, q.z, 1.2, 1.2, 1.2, 0); // aviation warning light housing
      }
      // semi-fan stays: 11 each way, anchored on the upper part of the legs, to the deck edge
      const nc = 11, reach = Math.min(main / 2 - 6, Lm * 0.25 - 6);
      for (const sd of sides) {
        for (const dir of [-1, 1]) {
          for (let c = 1; c <= nc; c++) {
            const sd2 = sp + dir * (8 + ((reach - 8) * c) / nc);
            const anchor = P(sp, sd * (legU - 0.8), Hp - 3 - ((nc - c) * (Hp * 0.3)) / nc);
            b.rod('cable', anchor, P(sd2, sd * U, 0.2), 0.12, 6);
          }
        }
      }
    }
    tie(s0, s1, 'steelWhite', 0.9, 1.4, -0.3); // edge girders of the composite deck
    for (let s = s0; s <= s1 + 0.1; s += 8) bracket(s);
    // auxiliary piers in the side spans
    pierAt(s0 + Lm * 0.125, true);
    pierAt(s1 - Lm * 0.125, true);
  }
  if (p.kind === 'seaStayed') {
    const [pa, pb] = p.joints;
    const Hp = 72;
    const legU = U + 1.8;
    for (const sp of [pa, pb]) {
      const f = frameAt(r, sp);
      const foot = natAt(r, sp) - 3;
      for (const sd of sides) { // A-leaning H pylon: legs lean in above the deck
        const base = P(sp, sd * legU, 0), q = P(sp, sd * (legU - 2.5), Hp);
        b.beam('concrete', v3(base.x, foot, base.z), v3(base.x, f.y, base.z), 4.2, 5.2);
        b.beam('concrete', v3(base.x, f.y, base.z), q, 3.0, 4.0);
        b.box('concreteDark', base.x, Math.max(foot + 2, -0.5), base.z, 11, 4, 11, 0); // pile cap at the water line
        const top = P(sp, sd * (legU - 2.5), Hp + 3);
        b.box('steelRed', top.x, top.y, top.z, 1.2, 1.2, 1.2, 0);
      }
      b.beam('concrete', P(sp, -legU, -STRUCT.deckDepth - 1), P(sp, legU, -STRUCT.deckDepth - 1), 3.4, 2.0); // deck cross girder
      b.beam('concrete', P(sp, -(legU - 2.5), Hp - 2), P(sp, legU - 2.5, Hp - 2), 2.6, 2.6); // top strut (clear 60 m over the lanes)
      b.beam('concrete', P(sp, -(legU - 1.3), Hp * 0.5), P(sp, legU - 1.3, Hp * 0.5), 2.4, 2.2);
      // semi-fan stays: 14 to the main span (half of it) and 14 to the back span, anchored on the upper 35 % of the legs
      const nc = 14;
      for (const sd of sides) for (const dir of [-1, 1]) {
        const toMain = (sp === pa && dir > 0) || (sp === pb && dir < 0);
        const reach = toMain ? SKIN.seaMain / 2 - 6 : SKIN.seaBack;
        for (let c = 1; c <= nc; c++) {
          const s2 = sp + dir * (10 + ((reach - 10) * c) / nc);
          const anchor = P(sp, sd * (legU - 2.5), Hp - 4 - ((nc - c) * (Hp * 0.33)) / nc);
          b.rod('cable', anchor, P(s2, sd * U, 0.3), 0.11, 6);
        }
      }
    }
    tie(pa - SKIN.seaBack - 8, pb + SKIN.seaBack + 8, 'steelWhite', 0.9, 1.6, -0.35); // edge girders of the cable-stayed part
    for (let s = pa - SKIN.seaBack; s <= pb + SKIN.seaBack + 0.1; s += 10) bracket(s);
  }
  const g = b.build(`bogura-skin-${p.kind}`);
  return g;
}
