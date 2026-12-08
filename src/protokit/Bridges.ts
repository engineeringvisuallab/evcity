// 20 bridge prototypes, each a different structural type / look. All parametric by length (m) along +x, centred on z = 0.
import * as THREE from 'three';
import { ProtoBuilder, type MatKey, type V3, v3, line, smooth } from './ProtoKit';
import {
  roadDeck, pier, spanPiers, abutments, girders, trussPlane, lateralBracing, archPoints, archY, railTrack, lamps, type PierStyle, type DeckOpts,
  reqWidth,
} from './Elements';
import type { ProtoDef, ProtoInfo } from './Types';
import { check, fact } from './Eng';

const clamp = THREE.MathUtils.clamp;
const BED = -4; // river bed: footings start here

function finish(b: ProtoBuilder, id: string, L: number, H: number, W: number): THREE.Group {
  const g = b.build(id);
  const info: ProtoInfo = { id, length: L, deckY: H, width: W };
  g.userData.proto = info;
  return g;
}

/** Concrete box / slab soffit under a straight deck from x0 to x1. */
function soffit(b: ProtoBuilder, x0: number, x1: number, H: number, W: number, depth: number, mat: MatKey = 'concrete', z = 0): void {
  if (x1 - x0 < 0.5) return;
  b.sweep(mat, line(v3(x0, H, z), v3(x1, H, z), 10), [[-W * 0.32, -depth], [W * 0.32, -depth], [W * 0.5, -0.5], [-W * 0.5, -0.5]]);
}

/** Plain approach viaduct (soffit box + piers) for the parts of a long bridge outside its signature span. */
function approach(b: ProtoBuilder, x0: number, x1: number, H: number, W: number, span: number, style: PierStyle, includeEnd: 'start' | 'end' | 'none' = 'none', depth = 2): void {
  if (x1 - x0 < 1) return;
  soffit(b, x0, x1, H, W, depth);
  const ps = spanPiers(x0, x1, span);
  if (includeEnd === 'start') ps.unshift(x0);
  if (includeEnd === 'end') ps.push(x1);
  for (const x of ps) pier(b, x, 0, BED, H - depth, W, style);
}

/** BIWTA inland waterway classes: vertical / horizontal clearance above the standard high water level (y = 0 here). */
const NAV = { I: [18.3, 76.22], II: [12.2, 76.22], III: [7.62, 30.48], IV: [5.0, 20.0] } as const;
function nav(cls: keyof typeof NAV, clearH: number, clearW: number): void {
  check('Navigation vertical clearance', clearH, 'm', NAV[cls][0], undefined, `BIWTA Class ${cls} ≥ ${NAV[cls][0]} m above SHWL`);
  check('Navigation horizontal clearance', clearW, 'm', NAV[cls][1], undefined, `BIWTA Class ${cls} ≥ ${NAV[cls][1]} m`);
}
/** Structural proportion (dimensionless) inside the usual design range for the type. */
function ratio(name: string, v: number, min: number, max: number, std: string): void {
  check(name, Math.round(v * 1000) / 1000, '', min, max, std);
}

/** Deck width: the design width, widened to the lanes it carries (3.65 m lanes, median, walkways, parapets). */
function wReq(w: number, o: Parameters<typeof reqWidth>[0]): number {
  return Math.ceil(Math.max(w, reqWidth(o)) * 10) / 10;
}

function deck(b: ProtoBuilder, L: number, H: number, o: DeckOpts, z = 0): V3[] {
  const p = line(v3(0, H, z), v3(L, H, z), 5);
  roadDeck(b, p, o);
  return p;
}

// ------------------------------------------------------------------------------------------------ 1..20

function b01(L: number): THREE.Group {
  // PC I-girder multi-span, hammerhead piers
  const b = new ProtoBuilder(), H = 10, W = wReq(16, { lanesEach: 2, walk: 1.5 });
  deck(b, L, H, { width: W, lanesEach: 2, lamps: 40, walk: 1.5 });
  const xs = [0, ...spanPiers(0, L, 32), L];
  for (let i = 0; i + 1 < xs.length; i++) girders(b, xs[i] + 0.3, xs[i + 1] - 0.3, H - 0.5, [-6, -3.6, -1.2, 1.2, 3.6, 6], 1.8);
  for (const x of xs.slice(1, -1)) pier(b, x, 0, BED, H - 2.3, W, 'hammer');
  const sp = xs[1] - xs[0];
  ratio('Span / girder depth', sp / 1.8, 15, 22, 'PSC I-girder L/D 15–22');
  check('Girder span', sp, 'm', 20, 40, 'Precast I-girder 20–40 m');
  nav('III', H - 2.3, sp - 1.5);
  abutments(b, L, H, W);
  return finish(b, 'bridge-01', L, H, W);
}

function b02(L: number): THREE.Group {
  // Balanced-cantilever concrete box girder, haunched at the piers, twin-wall piers
  const b = new ProtoBuilder(), H = 17, W = wReq(18, { lanesEach: 2, median: 0.8 });
  const p = deck(b, L, H, { width: W, lanesEach: 2, median: 0.8, lamps: 45, medianLamps: true });
  const ps = spanPiers(0, L, 85);
  const span = L / (ps.length + 1);
  const dp = Math.max(3.2, span / 18), dm = Math.max(2.5, span / 45); // depth at pier / midspan
  const dense = line(v3(0, H, 0), v3(L, H, 0), 2);
  void p;
  b.sweep('concrete', dense, (i) => {
    const x = dense[i].x;
    let dmin = Infinity;
    for (const q of ps) dmin = Math.min(dmin, Math.abs(x - q));
    const f = ps.length ? Math.max(0, 1 - dmin / (span * 0.5)) : 0;
    const d = dm + (dp - dm) * f * f;
    return [[-W * 0.3, -d], [W * 0.3, -d], [W * 0.5, -0.5], [-W * 0.5, -0.5]];
  });
  for (const x of ps) pier(b, x, 0, BED, H - dp, W, 'twinWall');
  ratio('Span / depth at pier', span / dp, 15, 20, 'Balanced cantilever box L/16–L/20 at pier');
  ratio('Span / depth at midspan', span / dm, 30, 50, 'Box L/30–L/50 at midspan (min 2.5 m for access)');
  { const f = Math.min(1, NAV.II[1] / 2 / (span / 2)); nav('II', H - dm - (dp - dm) * f * f, span - 6); } // clearance at the channel edges
  abutments(b, L, H, W);
  return finish(b, 'bridge-02', L, H, W);
}

function b03(L: number): THREE.Group {
  // Steel plate girder (blue) with X cross-frames, twin round columns
  const b = new ProtoBuilder(), H = 9, W = wReq(14, { lanesEach: 1, walk: 1.8 });
  deck(b, L, H, { width: W, lanesEach: 1, parapet: 'steel', parapetMat: 'steelBlue', walk: 1.8, lamps: 35 });
  const xs = [0, ...spanPiers(0, L, 40), L];
  const zs = [-4.5, -1.5, 1.5, 4.5];
  const D = 2.4, top = H - 0.5;
  for (let i = 0; i + 1 < xs.length; i++) {
    const x0 = xs[i] + 0.3, x1 = xs[i + 1] - 0.3;
    girders(b, x0, x1, top, zs, D, 'steelBlue');
    for (let x = x0 + 2; x < x1; x += 6) {
      for (let j = 0; j + 1 < zs.length; j++) {
        b.beam('steelBlue', v3(x, top - 0.2, zs[j]), v3(x, top - D + 0.3, zs[j + 1]), 0.15, 0.15);
        b.beam('steelBlue', v3(x, top - D + 0.3, zs[j]), v3(x, top - 0.2, zs[j + 1]), 0.15, 0.15);
      }
    }
  }
  for (const x of xs.slice(1, -1)) pier(b, x, 0, BED, top - D, W, 'twin');
  ratio('Span / girder depth', (xs[1] - xs[0]) / D, 15, 25, 'Steel composite plate girder L/D 15–25 (AASHTO 0.033L min)');
  nav('IV', top - D, xs[1] - xs[0] - 2);
  abutments(b, L, H, W);
  return finish(b, 'bridge-03', L, H, W);
}

function throughTruss(b: ProtoBuilder, k: MatKey, L: number, H: number, W: number, span: number, top: (x0: number, x1: number, x: number) => number, pattern: 'warren' | 'pratt' | 'k', size = 0.8, panelLen = 7.5): number[] {
  const xs = [0, ...spanPiers(0, L, span), L];
  const zt = W / 2 + 0.6;
  for (let i = 0; i + 1 < xs.length; i++) {
    const x0 = xs[i] + 0.4, x1 = xs[i + 1] - 0.4;
    let panels = Math.max(4, Math.round((x1 - x0) / panelLen));
    if (pattern === 'warren' && panels % 2) panels++;
    for (const z of [-zt, zt]) trussPlane(b, k, x0, x1, z, panels, () => H - 0.6, (x) => top(x0, x1, x), pattern, size);
    lateralBracing(b, k, x0, x1, -zt, zt, panels, (x) => top(x0, x1, x) + 0.3, size * 0.45);
    lateralBracing(b, k, x0, x1, -zt, zt, panels, () => H - 1.2, size * 0.4);
  }
  return xs;
}

function b04(L: number): THREE.Group {
  // Steel Warren through-truss (red), classic river crossing
  const b = new ProtoBuilder(), H = 8, W = wReq(11, { lanesEach: 1 });
  deck(b, L, H, { width: W, lanesEach: 1, parapet: 'steel', parapetMat: 'steelRed' });
  const xs = throughTruss(b, 'steelRed', L, H, W, 75, () => H + 10.5, 'warren', 0.85, 7.5);
  for (const x of xs.slice(1, -1)) pier(b, x, 0, BED, H - 1.2, W + 3, 'round', 'concreteDark');
  ratio('Truss span / depth', (xs[1] - xs[0]) / 11.1, 5, 10, 'Through truss L/D 5–10');
  nav('IV', H - 1.2, xs[1] - xs[0] - 3);
  abutments(b, L, H, W + 2);
  return finish(b, 'bridge-04', L, H, W);
}

function b05(L: number): THREE.Group {
  // Camelback Pratt truss (green), curved polygonal top chord
  const b = new ProtoBuilder(), H = 8, W = wReq(10, { lanesEach: 1, walk: 1.2 });
  deck(b, L, H, { width: W, lanesEach: 1, parapet: 'steel', parapetMat: 'steelGreen', walk: 1.2 });
  const xs = throughTruss(b, 'steelGreen', L, H, W, 62, (x0, x1, x) => H + 5 + 3.5 * Math.sin(Math.PI * (x - x0) / (x1 - x0)), 'pratt', 0.7, 6.2);
  for (const x of xs.slice(1, -1)) pier(b, x, 0, BED, H - 1.2, W + 3, 'wall', 'brick');
  ratio('Truss span / depth (crown)', (xs[1] - xs[0]) / 9.1, 5, 10, 'Camelback Pratt L/D 5–10');
  nav('IV', H - 1.2, xs[1] - xs[0] - 3);
  abutments(b, L, H, W + 2);
  return finish(b, 'bridge-05', L, H, W);
}

function b06(L: number): THREE.Group {
  // Network tied-arch (white), crossing inclined hangers, approach girders
  const b = new ProtoBuilder(), H = 10, W = wReq(20, { lanesEach: 2, median: 0.8, walk: 1.5 });
  deck(b, L, H, { width: W, lanesEach: 2, median: 0.8, lamps: 40, walk: 1.5 });
  const S = clamp(L * 0.6, 60, 260), xa = (L - S) / 2, xb = xa + S, rise = S / 5.5;
  const za = W / 2 + 0.9;
  approach(b, 0, xa, H, W, 35, 'hammer');
  approach(b, xb, L, H, W, 35, 'hammer');
  soffit(b, xa, xb, H, W, 1.4, 'concrete');
  for (const z of [-za, za]) {
    b.polyBeam('steelWhite', archPoints(xa, xb, H, rise, z, 40), 1.6, 2.0);
    b.box('steelWhite', (xa + xb) / 2, H - 0.6, z, S, 1.6, 1.4);
    const n = Math.round(S / 5), d = S * 0.13;
    for (let i = 1; i < n; i++) {
      const x = xa + (S * i) / n;
      for (const sgn of [-1, 1]) {
        const xt = x + sgn * d;
        if (xt <= xa + 2 || xt >= xb - 2) continue;
        b.rod('cable', v3(x, H + 0.2, z), v3(xt, archY(xt, xa, xb, H, rise) - 0.8, z), 0.06, 4);
      }
    }
  }
  for (let x = xa + S * 0.22; x < xb - S * 0.2; x += S / 10) {
    const y = archY(x, xa, xb, H, rise);
    b.beam('steelWhite', v3(x, y, -za), v3(x, y, za), 0.8, 0.8);
  }
  for (const x of [xa, xb]) pier(b, x, 0, BED, H - 1.4, W + 3, 'wall', 'concreteDark');
  ratio('Arch rise / span', rise / S, 1 / 7, 1 / 5, 'Tied arch f/L 1/7–1/5');
  nav('III', H - 1.4, S - 4);
  abutments(b, L, H, W);
  return finish(b, 'bridge-06', L, H, W);
}

function b07(L: number): THREE.Group {
  // Concrete open-spandrel deck arch, high valley/river crossing
  const b = new ProtoBuilder(), H = 26, W = wReq(14, { lanesEach: 1, walk: 1.8 });
  deck(b, L, H, { width: W, lanesEach: 1, parapet: 'ornate', parapetMat: 'steelDark', walk: 1.8, lamps: 30 });
  const rise = H - 3.2, S = clamp(L * 0.62, 60, rise * 6), xa = (L - S) / 2, xb = xa + S, ys = 0;
  soffit(b, 0, L, H, W, 1.3, 'concreteWarm');
  const zr = W * 0.3;
  for (const z of [-zr, zr]) b.polyBeam('concreteWarm', archPoints(xa, xb, ys, rise, z, 48), 2.2, 2.6);
  const nCol = 14, step = S / nCol;
  for (let i = 1; i < nCol; i++) {
    const x = xa + step * i, y = archY(x, xa, xb, ys, rise) + 1.2;
    b.beam('concreteWarm', v3(x, y, -zr), v3(x, y, zr), 1.0, 1.0);
    if (H - 1.3 - y > 1.2) for (const z of [-zr, zr]) b.box('concreteWarm', x, (y + H - 1.3) / 2, z, 1.0, H - 1.3 - y, 1.4);
  }
  for (const x of [xa, xb]) b.box('concreteDark', x, 0, 0, 8, 6, W * 0.9); // thrust blocks
  ratio('Arch rise / span', rise / S, 1 / 8, 1 / 4, 'Concrete deck arch f/L 1/8–1/4');
  nav('III', Math.min(archY(L / 2 - 15.24, xa, xb, ys, rise), archY(L / 2 + 15.24, xa, xb, ys, rise)) - 1.1, 30.48);
  for (let x = xa - step; x > 2; x -= step) pier(b, x, 0, BED, H - 1.3, W, 'twin', 'concreteWarm');
  for (let x = xb + step; x < L - 2; x += step) pier(b, x, 0, BED, H - 1.3, W, 'twin', 'concreteWarm');
  abutments(b, L, H, W);
  return finish(b, 'bridge-07', L, H, W);
}

function b08(L: number): THREE.Group {
  // Half-through trussed steel arch with stone pylons
  const b = new ProtoBuilder(), H = 12, W = wReq(20, { lanesEach: 2, median: 0.8, walk: 1.6 });
  deck(b, L, H, { width: W, lanesEach: 2, median: 0.8, lamps: 40, medianLamps: true, walk: 1.6 });
  const S = clamp(L * 0.6, 80, 420), xa = (L - S) / 2, xb = xa + S, ys = 1.5, rise = S * 0.21;
  approach(b, 0, xa, H, W, 30, 'portal');
  approach(b, xb, L, H, W, 30, 'portal');
  soffit(b, xa, xb, H, W, 1.2);
  const zp = W / 2 + 2;
  const n = 28;
  const lowY = (x: number) => archY(x, xa, xb, ys, rise);
  const upY = (x: number) => { const t = (x - xa) / S; return lowY(x) + 4 + 9 * Math.pow(1 - 4 * t * (1 - t), 1.5); };
  for (const z of [-zp, zp]) {
    const lo: V3[] = [], up: V3[] = [];
    for (let i = 0; i <= n; i++) { const x = xa + (S * i) / n; lo.push(v3(x, lowY(x), z)); up.push(v3(x, upY(x), z)); }
    b.polyBeam('steelOrange', lo, 1.4, 1.6);
    b.polyBeam('steelOrange', up, 1.2, 1.4);
    for (let i = 0; i <= n; i++) {
      b.beam('steelOrange', lo[i], up[i], 0.6, 0.6);
      if (i < n) b.beam('steelOrange', i % 2 ? lo[i] : up[i], i % 2 ? up[i + 1] : lo[i + 1], 0.5, 0.5);
      const x = lo[i].x, y = lo[i].y;
      if (y > H + 1.5) b.rod('steelGrey', v3(x, H, z - Math.sign(z) * 1.2), v3(x, y, z), 0.12, 5);
      else if (y < H - 2) b.box('steelOrange', x, (y + H - 1.2) / 2, z - Math.sign(z) * 1.2, 0.6, H - 1.2 - y, 0.6);
    }
  }
  for (let i = 2; i < n - 1; i += 2) { const x = xa + (S * i) / n; b.beam('steelOrange', v3(x, upY(x), -zp), v3(x, upY(x), zp), 0.6, 0.6); }
  ratio('Arch rise / span', rise / S, 1 / 7, 1 / 4, 'Half-through arch f/L 1/7–1/4');
  nav('III', H - 1.2, Math.max(0, S - 2 * (S / 2) * (1 - Math.sqrt(Math.max(0, 1 - (H - 1.2 - ys) / rise)))) - 4);
  for (const x of [xa, xb]) for (const z of [-zp - 1, zp + 1]) {
    b.box('concreteWarm', x + (x === xa ? -6 : 6), (BED + H + 16) / 2, z, 12, H + 16 - BED, 7);
    b.box('concreteWarm', x + (x === xa ? -6 : 6), H + 16.6, z, 13, 1.2, 8);
  }
  abutments(b, L, H, W);
  return finish(b, 'bridge-08', L, H, W);
}

function stayCables(b: ProtoBuilder, xp: number, zs: number[], zDeck: number[], anchorY: (j: number) => number, deckX: (j: number) => number, n: number, H: number, k: MatKey = 'cable'): void {
  for (let j = 0; j < n; j++) for (let s = 0; s < zs.length; s++) {
    b.rod(k, v3(xp, anchorY(j), zs[s]), v3(deckX(j), H + 0.4, zDeck[s]), 0.09, 4);
  }
}

function b09(L: number): THREE.Group {
  // Cable-stayed, single central pylon, harp (parallel) cables
  const b = new ProtoBuilder(), H = 14, W = wReq(27, { lanesEach: 3, median: 5 });
  deck(b, L, H, { width: W, lanesEach: 3, median: 5, lamps: 40 });
  const xp = L * 0.42, back = Math.min(xp - 5, 240), main = Math.min(L - xp - 5, 340);
  const Hp = 0.36 * Math.max(main, back * 1.2);
  soffit(b, 0, L, H, W, 3.2, 'concrete');
  b.rod('concrete', v3(xp, BED, 0), v3(xp, H + Hp, 0), 2.8, 20, 1.4);
  b.box('concreteDark', xp, BED - 0.5, 0, 14, 2, 14);
  const n = Math.max(6, Math.round(main / 18));
  const top = Hp * 0.95, low = 9;
  const hj = (j: number) => low + ((top - low) * j) / (n - 1);
  const zs = [-0.9, 0.9];
  stayCables(b, xp, zs, zs, (j) => H + hj(j), (j) => xp + (hj(j) / top) * main * 0.95, n, H);
  stayCables(b, xp, zs, zs, (j) => H + hj(j), (j) => xp - (hj(j) / top) * back * 0.95, n, H);
  const rest = [...spanPiers(0, xp - back, 50).filter((x) => x > 3), xp - back * 0.5, xp - back, xp + main];
  if (xp + main < L - 20) rest.push(...spanPiers(xp + main, L, 50));
  for (const x of rest) if (x > 3 && x < L - 3) pier(b, x, 0, BED, H - 3.2, W, 'round');
  ratio('Pylon height above deck / main span', Hp / main, 0.3, 0.45, 'Single-pylon harp 0.3–0.45');
  ratio('Back span / main span', back / main, 0.4, 1.0, 'Asymmetric single pylon 0.4–1.0 (with anchor piers)');
  ratio('Main span / girder depth', main / 3.2, 40, 200, 'Cable-stayed girder L/40–L/200');
  nav('III', H - 3.2, Math.min(main, 90) - 4);
  abutments(b, L, H, W);
  return finish(b, 'bridge-09', L, H, W);
}

function b10(L: number): THREE.Group {
  // Cable-stayed twin H-pylons, fan cables in two planes
  const b = new ProtoBuilder(), H = 16, W = wReq(24, { lanesEach: 2, median: 1.2, walk: 2 });
  deck(b, L, H, { width: W, lanesEach: 2, median: 1.2, lamps: 40, walk: 2 });
  const M = clamp(L * 0.5, 80, 500), xa = (L - M) / 2, xb = xa + M, Hp = M * 0.26;
  soffit(b, 0, L, H, W, 2.6, 'concrete');
  const zl = W / 2 + 1.6, zc = W / 2 + 0.4;
  for (const xp of [xa, xb]) {
    for (const z of [-zl, zl]) b.beam('concrete', v3(xp, BED, z), v3(xp, H + Hp, z * 0.85), 3.2, 2.6);
    for (const y of [H - 2, H + Hp * 0.72, H + Hp - 1]) { const zz = zl - (zl * 0.15 * (y - BED)) / (H + Hp - BED); b.beam('concrete', v3(xp, y, -zz), v3(xp, y, zz), 2.4, 2.4); }
    b.box('concreteDark', xp, BED - 0.5, 0, 12, 2, W + 8);
    const side = Math.min(xa, M / 2) - 4;
    const n = Math.max(5, Math.round(M / 2 / 12));
    const ay = (j: number) => H + Hp * (0.8 + (0.17 * j) / (n - 1));
    const inward = xp === xa ? 1 : -1;
    const zt = zl * 0.88;
    stayCables(b, xp, [-zt, zt], [-zc, zc], ay, (j) => xp + inward * (8 + ((M / 2 - 10) * (j + 0.5)) / n), n, H);
    stayCables(b, xp, [-zt, zt], [-zc, zc], ay, (j) => xp - inward * (8 + ((side - 6) * (j + 0.5)) / n), n, H);
    const sideEnd = xp - inward * side;
    if (sideEnd > 3 && sideEnd < L - 3) pier(b, sideEnd, 0, BED, H - 2.6, W, 'portal');
  }
  for (const x of [...spanPiers(0, xa - Math.min(xa, M / 2) + 4, 45)]) if (x > 3) pier(b, x, 0, BED, H - 2.6, W, 'portal');
  for (const x of [...spanPiers(xb + Math.min(xa, M / 2) - 4, L, 45)]) if (x < L - 3) pier(b, x, 0, BED, H - 2.6, W, 'portal');
  abutments(b, L, H, W);
  ratio('Pylon height above deck / main span', Hp / M, 0.2, 0.3, 'Fan cable-stayed 0.2–0.3');
  ratio('Side span / main span', (Math.min(xa, M / 2) - 4) / M, 0.3, 0.5, 'Cable-stayed side/main 0.3–0.5');
  ratio('Main span / girder depth', M / 2.6, 40, 250, 'Cable-stayed girder L/40–L/250');
  nav('II', H - 2.6, M - 10);
  return finish(b, 'bridge-10', L, H, W);
}

function b11(L: number): THREE.Group {
  // Cable-stayed diamond pylons, semi-fan cables from a central mast to both deck edges
  const b = new ProtoBuilder(), H = 18, W = wReq(22, { lanesEach: 2, median: 1 });
  deck(b, L, H, { width: W, lanesEach: 2, median: 1, lamps: 42 });
  const M = clamp(L * 0.55, 90, 600), xa = (L - M) / 2, xb = xa + M, Hp = M * 0.28;
  soffit(b, 0, L, H, W, 2.4, 'concreteWarm');
  const zo = W / 2 + 2, mastY = H + Hp * 0.6;
  for (const xp of [xa, xb]) {
    for (const s of [-1, 1]) {
      b.beam('concreteWarm', v3(xp, BED, s * 4), v3(xp, H - 2.4, s * zo), 2.6, 3);
      b.beam('concreteWarm', v3(xp, H - 2.4, s * zo), v3(xp, mastY, 0), 2.4, 2.6);
    }
    b.beam('concreteWarm', v3(xp, H - 2.4, -zo), v3(xp, H - 2.4, zo), 2.4, 2.4);
    b.box('concreteWarm', xp, mastY + (Hp * 0.4) / 2, 0, 3.4, Hp * 0.4 + 2, 3);
    b.box('concreteDark', xp, BED - 0.5, 0, 12, 2, 14);
    const n = Math.max(6, Math.round(M / 2 / 13));
    const ay = (j: number) => mastY + 2 + (Hp * 0.36 * j) / (n - 1);
    const side = Math.min(xa, M / 2) - 4;
    const inward = xp === xa ? 1 : -1;
    stayCables(b, xp, [0, 0], [-W / 2 - 0.2, W / 2 + 0.2], ay, (j) => xp + inward * (10 + ((M / 2 - 12) * (j + 0.5)) / n), n, H);
    stayCables(b, xp, [0, 0], [-W / 2 - 0.2, W / 2 + 0.2], ay, (j) => xp - inward * (10 + ((side - 8) * (j + 0.5)) / n), n, H);
  }
  const sideB = Math.min(xa, M / 2) - 4;
  for (const x of [xa - sideB, xb + sideB, ...spanPiers(0, xa - sideB, 50), ...spanPiers(xb + sideB, L, 50)]) if (x > 3 && x < L - 3) pier(b, x, 0, BED, H - 2.4, W, 'round', 'concreteWarm');
  abutments(b, L, H, W);
  ratio('Pylon height above deck / main span', Hp / M, 0.2, 0.3, 'Semi-fan cable-stayed 0.2–0.3');
  ratio('Side span / main span', sideB / M, 0.3, 0.5, 'Cable-stayed side/main 0.3–0.5');
  nav('II', H - 2.4, M - 10);
  return finish(b, 'bridge-11', L, H, W);
}

function b12(L: number): THREE.Group {
  // Suspension bridge: twin portal towers, parabolic main cables, vertical hangers, stiffening truss
  const b = new ProtoBuilder(), H = 20, W = wReq(22, { lanesEach: 2, median: 1, walk: 1.8 });
  deck(b, L, H, { width: W, lanesEach: 2, median: 1, lamps: 40, walk: 1.8 });
  const M = clamp(L * 0.62, 100, 1200), xa = (L - M) / 2, xb = xa + M;
  const sag = M / 10, yT = H + 4 + sag;
  const zc = W / 2 + 1.2;
  const panels = Math.round(L / 10);
  for (const z of [-zc, zc]) trussPlane(b, 'steelGrey', 0.5, L - 0.5, z, panels, () => H - 5.5, () => H - 0.4, 'warren', 0.5);
  lateralBracing(b, 'steelGrey', 0.5, L - 0.5, -zc, zc, panels, () => H - 5.5, 0.3);
  for (const xp of [xa, xb]) {
    for (const z of [-zc - 1, zc + 1]) b.beam('steelRed', v3(xp, BED, z * 1.05), v3(xp, yT + 2, z), 3.4, 4.2);
    for (const y of [H - 7, H + (yT - H) * 0.55, yT + 1.4]) b.beam('steelRed', v3(xp, y, -zc - 1), v3(xp, y, zc + 1), 2.6, y > H ? 3.2 : 2.6);
    b.box('concreteDark', xp, BED - 0.5, 0, 14, 2, W + 12);
  }
  const cableAt = (x: number) => (x >= xa && x <= xb ? yT - sag * 4 * ((x - xa) / M) * (1 - (x - xa) / M) : x < xa ? yT - (yT - H) * smooth((xa - x) / Math.max(1, xa)) * 0.92 : yT - (yT - H) * smooth((x - xb) / Math.max(1, L - xb)) * 0.92);
  for (const z of [-zc, zc]) {
    const pts: V3[] = [];
    for (let x = 0; x <= L + 0.01; x += 6) pts.push(v3(x, cableAt(x), z));
    b.polyRod('steelGrey', pts, 0.55, 10);
    for (let x = 10; x < L - 8; x += 10) {
      const y = cableAt(x);
      if (y - H > 1.2 && Math.abs(x - xa) > 3 && Math.abs(x - xb) > 3) b.rod('cable', v3(x, H, z), v3(x, y, z), 0.06, 4);
    }
  }
  for (const x of [0, L]) b.box('concreteDark', x + (x === 0 ? -8 : 8), H / 2, 0, 18, H + 2, W + 8); // anchor blocks
  for (const x of [...spanPiers(0, xa, 60), ...spanPiers(xb, L, 60)]) pier(b, x, 0, BED, H - 5.6, W, 'portal', 'concreteDark');
  ratio('Main cable sag / span', sag / M, 1 / 12, 1 / 8, 'Suspension f/L 1/12–1/8');
  ratio('Main span / stiffening truss depth', M / 5.5, 60, 180, 'Stiffening truss L/60–L/180');
  ratio('Side span / main span', Math.min(xa, M / 2) / M, 0.2, 0.5, 'Suspension side/main 0.2–0.5');
  nav('II', H - 5.6, M - 10);
  return finish(b, 'bridge-12', L, H, W);
}

function b13(L: number): THREE.Group {
  // Extradosed: short pylons in the median over each pier, low fan cables, deep concrete box
  const b = new ProtoBuilder(), H = 16, W = wReq(25, { lanesEach: 2, median: 4.2, walk: 1.5 });
  deck(b, L, H, { width: W, lanesEach: 2, median: 4.2, lamps: 0, walk: 1.5 });
  const ps = spanPiers(0, L, 110);
  const span = L / (ps.length + 1);
  const dp = Math.max(3.0, span / 30), dm = Math.max(2.5, span / 50), hp = span / 10; // girder depths, pylon height above deck
  const dense = line(v3(0, H, 0), v3(L, H, 0), 2);
  b.sweep('concrete', dense, (i) => {
    let dmin = Infinity;
    for (const q of ps) dmin = Math.min(dmin, Math.abs(dense[i].x - q));
    const f = ps.length ? Math.max(0, 1 - dmin / (span * 0.5)) : 0;
    const d = dm + (dp - dm) * f;
    return [[-W * 0.3, -d], [W * 0.3, -d], [W * 0.5, -0.5], [-W * 0.5, -0.5]];
  });
  const list = ps.length ? ps : [L / 2];
  for (const xp of list) {
    pier(b, xp, 0, BED, H - dp, W, 'wall');
    for (const z of [-0.9, 0.9]) b.box('concrete', xp, H + hp / 2, z, 2.6, hp, 1.0);
    const n = 7;
    const reach = Math.min(span * 0.42, 60);
    for (const sgn of [-1, 1]) stayCables(b, xp, [-0.9, 0.9], [-0.9, 0.9], (j) => H + hp * (0.5 + (0.45 * j) / (n - 1)), (j) => xp + sgn * (14 + ((reach - 14) * j) / (n - 1)), n, H, 'cableRed');
    lamps(b, [v3(xp - 30, H, 0), v3(xp + 30, H, 0)], [0], 30, 0.9);
  }
  ratio('Pylon height above deck / span', hp / span, 1 / 12, 1 / 8, 'Extradosed pylon L/12–L/8');
  ratio('Span / depth at pier', span / dp, 25, 35, 'Extradosed girder L/30 at pier');
  ratio('Span / depth at midspan', span / dm, 35, 55, 'Extradosed girder L/50 at midspan');
  { const f = Math.min(1, NAV.II[1] / 2 / (span / 2)); nav('II', H - dm - (dp - dm) * f, span - 6); }
  abutments(b, L, H, W);
  return finish(b, 'bridge-13', L, H, W);
}

function b14(L: number): THREE.Group {
  // Padma-style double-deck steel Warren truss: 4-lane road on top, railway inside the truss below, tall concrete piers
  const b = new ProtoBuilder(), H = 33, W = wReq(22, { lanesEach: 2, median: 1.2 });
  deck(b, L, H, { width: W, lanesEach: 2, median: 1.2, lamps: 37.5, slab: 0.35 });
  const D = 12.5, zt = 6.2, yB = H - 1 - D, yT = H - 1;
  const xs = [0, ...spanPiers(0, L, 150), L];
  for (let i = 0; i + 1 < xs.length; i++) {
    const x0 = xs[i] + 0.5, x1 = xs[i + 1] - 0.5;
    let panels = Math.max(4, Math.round((x1 - x0) / 12.5));
    if (panels % 2) panels++;
    for (const z of [-zt, zt]) trussPlane(b, 'steelGrey', x0, x1, z, panels, () => yB, () => yT, 'warren', 1.2);
    lateralBracing(b, 'steelGrey', x0, x1, -zt, zt, panels, () => yB - 0.4, 0.4);
    for (let p = 0; p <= panels; p++) {
      const x = x0 + ((x1 - x0) * p) / panels;
      b.beam('steelGrey', v3(x, yT, -W / 2), v3(x, yT, W / 2), 0.7, 1.0); // deck cross beams / cantilevers
      b.beam('steelGrey', v3(x, yT - 0.6, -W / 2 + 0.5), v3(x, yT - 4, -zt), 0.4, 0.4);
      b.beam('steelGrey', v3(x, yT - 0.6, W / 2 - 0.5), v3(x, yT - 4, zt), 0.4, 0.4);
    }
  }
  // rail deck inside the truss
  const rp = line(v3(0, yB + 0.5, 0), v3(L, yB + 0.5, 0), 5);
  b.sweepRect('concrete', rp, -zt + 0.6, zt - 0.6, -0.6, 0);
  b.sweepRect('steelGrey', rp, -zt + 0.8, -zt + 0.9, 0, 1.2);
  b.sweepRect('steelGrey', rp, zt - 0.9, zt - 0.8, 0, 1.2);
  railTrack(b, rp, 1.676, true);
  for (const x of xs.slice(1, -1)) pier(b, x, 0, BED - 2, yB - 0.6, 16, 'flared');
  ratio('Truss span / depth', (xs[1] - xs[0]) / D, 8, 14, 'Double-deck Warren truss L/D 8–14 (Padma 150 m / 12.5 m)');
  check('Rail deck headroom', yT - yB - 0.5 - 0.6, 'm', 6.5, undefined, 'BG rail inside truss ≥ 6.5 m (+ OHE)');
  nav('I', yB - 0.6, xs[1] - xs[0] - 6);
  fact('Reference', 'Padma Bridge: 41 × 150.12 m spans, 4-lane road over single-track BG rail');
  for (const x of [0, L]) {
    const sgn = x === 0 ? -1 : 1;
    b.box('concreteDark', x + sgn * 2, (BED + H) / 2, 0, 4, H - BED - 0.6, W + 1);
  }
  return finish(b, 'bridge-14', L, H, W);
}

function b15(L: number): THREE.Group {
  // Repeating concrete bowstring arches, vertical concrete hangers
  const b = new ProtoBuilder(), H = 8, W = wReq(12, { lanesEach: 1, walk: 1.6 });
  deck(b, L, H, { width: W, lanesEach: 1, parapet: 'steel', walk: 1.6, lamps: 28 });
  const xs = [0, ...spanPiers(0, L, 55), L];
  const za = W / 2 + 0.7;
  soffit(b, 0, L, H, W, 1.0);
  for (let i = 0; i + 1 < xs.length; i++) {
    const x0 = xs[i] + 0.5, x1 = xs[i + 1] - 0.5, S = x1 - x0, rise = Math.min(11, S / 5);
    for (const z of [-za, za]) {
      b.polyBeam('concreteWarm', archPoints(x0, x1, H - 0.5, rise + 0.5, z, 20), 1.1, 1.3);
      b.box('concreteWarm', (x0 + x1) / 2, H - 0.3, z, S, 1.0, 1.0);
      for (let x = x0 + S / 10; x < x1 - 1; x += S / 10) b.box('concreteWarm', x, (H + archY(x, x0, x1, H - 0.5, rise + 0.5)) / 2, z, 0.35, archY(x, x0, x1, H - 0.5, rise + 0.5) - H, 0.35);
    }
    for (const f of [0.35, 0.5, 0.65]) { const x = x0 + S * f; const y = archY(x, x0, x1, H - 0.5, rise + 0.5); b.beam('concreteWarm', v3(x, y, -za), v3(x, y, za), 0.6, 0.6); }
  }
  for (const x of xs.slice(1, -1)) pier(b, x, 0, BED, H - 1, W + 2, 'wall');
  { const S0 = xs[1] - xs[0] - 1; ratio('Arch rise / span', Math.min(11, S0 / 5) / S0, 1 / 7, 1 / 4.5, 'Bowstring arch f/L 1/7–1/5'); nav('IV', H - 1, S0 - 2); }
  abutments(b, L, H, W + 2);
  return finish(b, 'bridge-15', L, H, W);
}

function b16(L: number): THREE.Group {
  // Cantilever (Gerber) K-truss: deep over the main piers, shallow suspended centre span
  const b = new ProtoBuilder(), H = 14, W = wReq(14, { lanesEach: 1, walk: 1.6 });
  deck(b, L, H, { width: W, lanesEach: 1, parapet: 'steel', parapetMat: 'steelDark', walk: 1.6 });
  const M = clamp(L * 0.5, 120, 550), xa = (L - M) / 2, xb = xa + M;
  const arm = Math.min(xa - 1, M * 0.45);
  const D = M * 0.17;
  const x0 = xa - arm, x1 = xb + arm;
  const depth = (x: number): number => {
    const d = Math.min(Math.abs(x - xa), Math.abs(x - xb));
    const inside = x > xa && x < xb;
    const reach = inside ? M / 2 : arm;
    const f = 1 - Math.min(1, d / reach);
    return D * (inside ? 0.28 : 0.38) + D * (1 - (inside ? 0.28 : 0.38)) * f * f;
  };
  const zt = W / 2 + 0.8;
  const panels = Math.round((x1 - x0) / 9);
  for (const z of [-zt, zt]) trussPlane(b, 'steelDark', x0, x1, z, panels, () => H - 0.6, (x) => H + depth(x), 'k', 1.0);
  lateralBracing(b, 'steelDark', x0, x1, -zt, zt, panels, (x) => H + depth(x) + 0.3, 0.45);
  for (const xp of [xa, xb]) pier(b, xp, 0, BED, H - 1.4, W + 4, 'twin', 'concreteDark');
  for (const x of [x0, x1]) pier(b, x, 0, BED, H - 1.4, W + 4, 'wall', 'concreteDark');
  approach(b, 0, x0, H, W, 35, 'round');
  approach(b, x1, L, H, W, 35, 'round');
  ratio('Main span / depth at pier', M / D, 5, 8, 'Cantilever truss L/5–L/8 at pier');
  ratio('Suspended span / main span', 1 - 2 * 0.45 * 0.6, 0.3, 0.6, 'Gerber suspended span 0.3–0.6 of main');
  nav('II', H - 1.4, M - 6);
  abutments(b, L, H, W);
  return finish(b, 'bridge-16', L, H, W);
}

function b17(L: number): THREE.Group {
  // Butterfly arch: two white tubular arches leaning outward, cables to the deck edges
  const b = new ProtoBuilder(), H = 10, W = wReq(20, { lanesEach: 2, median: 1.0, walk: 2.2 });
  deck(b, L, H, { width: W, lanesEach: 2, median: 1.0, lamps: 36, walk: 2.2 });
  const S = clamp(L * 0.55, 60, 280), xa = (L - S) / 2, xb = xa + S, rise = S / 4, lean = S * 0.09;
  approach(b, 0, xa, H, W, 40, 'Y', 'none', 2.2);
  approach(b, xb, L, H, W, 40, 'Y', 'none', 2.2);
  soffit(b, xa, xb, H, W, 2.2, 'steelWhite');
  for (const s of [-1, 1]) {
    const pts = archPoints(xa, xb, H - 1, rise, s * (W / 2 + 1), 40, s * lean);
    b.polyRod('steelWhite', pts, 1.1, 14);
    for (let i = 2; i < pts.length - 2; i++) b.rod('cable', v3(pts[i].x, H + 0.2, s * (W / 2 - 0.3)), pts[i], 0.07, 4);
  }
  for (const x of [xa, xb]) pier(b, x, 0, BED, H - 2.2, W + 4, 'wall', 'concreteDark');
  ratio('Arch rise / span', rise / S, 1 / 6, 1 / 4, 'Inclined arch f/L 1/6–1/4');
  nav('III', H - 2.2, S - 4);
  abutments(b, L, H, W);
  return finish(b, 'bridge-17', L, H, W);
}

function b18(L: number): THREE.Group {
  // Rigid-frame concrete bridge on V-shaped (delta) piers, slim deck
  const b = new ProtoBuilder(), H = 16, W = wReq(14, { lanesEach: 1, walk: 2 });
  deck(b, L, H, { width: W, lanesEach: 1, parapet: 'steel', parapetMat: 'steelWhite', walk: 2, lamps: 30 });
  soffit(b, 0, L, H, W, 2.0, 'concrete');
  const vp = spanPiers(0, L, 60);
  for (const x of vp) pier(b, x, 0, BED + 2, H - 2, W, 'V');
  ratio('Span / deck depth', L / (vp.length + 1) / 2.0, 20, 35, 'Continuous rigid frame L/20–L/35');
  nav('III', H - 2, L / (vp.length + 1) - 12);
  abutments(b, L, H, W);
  return finish(b, 'bridge-18', L, H, W);
}

function b19(L: number): THREE.Group {
  // Lenticular (lens / fish-belly) truss spans, yellow
  const b = new ProtoBuilder(), H = 9.5, W = wReq(10, { lanesEach: 1 });
  deck(b, L, H, { width: W, lanesEach: 1, parapet: 'steel', parapetMat: 'steelYellow' });
  const xs = [0, ...spanPiers(0, L, 70), L];
  const zt = W / 2 + 0.6;
  for (let i = 0; i + 1 < xs.length; i++) {
    const x0 = xs[i] + 0.5, x1 = xs[i + 1] - 0.5;
    const f = (x: number) => Math.sin((Math.PI * (x - x0)) / (x1 - x0));
    const panels = Math.max(6, Math.round((x1 - x0) / 6) & ~1);
    for (const z of [-zt, zt]) {
      trussPlane(b, 'steelYellow', x0, x1, z, panels, (x) => H + 3 - 6.5 * f(x), (x) => H + 3 + 7 * f(x), 'warren', 0.7);
      for (let p = 1; p < panels; p++) { const x = x0 + ((x1 - x0) * p) / panels; b.beam('steelYellow', v3(x, H - 0.4, z), v3(x, H + 3 - 6.5 * f(x), z), 0.35, 0.35); }
    }
    lateralBracing(b, 'steelYellow', x0, x1, -zt, zt, panels, (x) => H + 3 + 7 * f(x) + 0.3, 0.3);
    soffit(b, x0, x1, H, W, 0.9, 'steelDark');
  }
  for (const x of xs.slice(1, -1)) pier(b, x, 0, BED, H - 4.2, W + 4, 'round', 'brick');
  ratio('Truss span / depth (centre)', (xs[1] - xs[0]) / 13.5, 4.5, 8, 'Lenticular truss L/D 4.5–8');
  nav('IV', H + 3 - 6.5 - 0.4, (xs[1] - xs[0]) * 0.5);
  abutments(b, L, H, W + 2);
  return finish(b, 'bridge-19', L, H, W);
}

function b20(L: number): THREE.Group {
  // Twin-deck viaduct: separate carriageways on Y-piers, glass noise barriers
  const b = new ProtoBuilder(), H = 22, Wd = 12.5, gap = 3;
  const zc = Wd / 2 + gap / 2;
  for (const z of [-zc, zc]) {
    const p = line(v3(0, H, z), v3(L, H, z), 5);
    roadDeck(b, p, { width: Wd, oneWayLanes: 3, lanesEach: 0, parapet: 'glass', lamps: 45 });
    soffit(b, 0, L, H, Wd, 2.3, 'concrete', z);
    for (const x of spanPiers(0, L, 45)) pier(b, x, z, BED, H - 2.3, Wd, 'Y');
  }
  { const sp = L / (spanPiers(0, L, 45).length + 1); ratio('Span / deck depth', sp / 2.3, 15, 25, 'Box/voided slab viaduct L/15–L/25'); }
  check('Lane width', (Wd - 1 - 1) / 3, 'm', 3.5, undefined, 'Lane ≥ 3.5 m');
  check('Vertical clearance under viaduct', H - 2.3, 'm', 5.7, undefined, 'Road under ≥ 5.7 m');
  abutments(b, L, H, Wd * 2 + gap);
  return finish(b, 'bridge-20', L, H, Wd * 2 + gap);
}

const def = (n: number, name: string, bn: string, material: ProtoDef['material'], about: string, build: (L: number) => THREE.Group, d: number, min: number, max: number): ProtoDef => ({
  id: `bridge-${String(n).padStart(2, '0')}`, category: 'bridge', name, bn, material, about, build, defaultLength: d, minLength: min, maxLength: max,
});

export const BRIDGES: ProtoDef[] = [
  def(1, 'PC I-girder bridge', 'কংক্রিট গার্ডার ব্রিজ', 'concrete', 'Multi-span precast I-girders on hammerhead piers', b01, 200, 40, 2000),
  def(2, 'Haunched box girder', 'বক্স গার্ডার (হাঞ্চড)', 'concrete', 'Balanced-cantilever box, deeper over twin-wall piers', b02, 340, 90, 3000),
  def(3, 'Steel plate girder', 'স্টিল প্লেট গার্ডার', 'steel', 'Blue steel I-girders with X cross-frames, twin columns', b03, 200, 40, 1500),
  def(4, 'Warren through truss', 'ওয়ারেন ট্রাস (লাল)', 'steel', 'Red steel through-truss, classic river bridge', b04, 300, 75, 2000),
  def(5, 'Camelback Pratt truss', 'ক্যামেলব্যাক ট্রাস', 'steel', 'Green truss with curved top chord, brick piers', b05, 250, 60, 1500),
  def(6, 'Network tied arch', 'নেটওয়ার্ক আর্চ', 'steel', 'White tied arch with crossing inclined hangers', b06, 320, 120, 1500),
  def(7, 'Concrete deck arch', 'কংক্রিট ডেক আর্চ', 'concrete', 'Open-spandrel arch under a high deck', b07, 300, 100, 900),
  def(8, 'Half-through truss arch', 'হাফ-থ্রু ট্রাস আর্চ', 'steel', 'Orange trussed arch through the deck, stone pylons', b08, 420, 140, 1400),
  def(9, 'Single-pylon harp cable-stayed', 'সিঙ্গেল পাইলন হার্প', 'mixed', 'One central pylon, parallel harp cables', b09, 420, 150, 1500),
  def(10, 'Twin H-pylon cable-stayed', 'টুইন এইচ-পাইলন', 'mixed', 'Two H towers, fan cables in two planes', b10, 600, 180, 2500),
  def(11, 'Diamond pylon cable-stayed', 'ডায়মন্ড পাইলন', 'mixed', 'Diamond towers, semi-fan cables to both deck edges', b11, 650, 180, 2500),
  def(12, 'Suspension bridge', 'সাসপেনশন ব্রিজ', 'steel', 'Red towers, main cables, hangers, stiffening truss', b12, 900, 200, 2500),
  def(13, 'Extradosed bridge', 'এক্সট্রাডোজড ব্রিজ', 'concrete', 'Short median pylons with low red cables', b13, 450, 120, 3000),
  def(14, 'Padma-style double deck', 'পদ্মা সেতুর মতো (ডাবল ডেক)', 'mixed', 'Road on top, railway inside a 150 m Warren truss', b14, 900, 150, 6500),
  def(15, 'Concrete bowstring arches', 'কংক্রিট বোস্ট্রিং আর্চ', 'concrete', 'Repeated concrete arches with vertical hangers', b15, 220, 55, 1500),
  def(16, 'Cantilever K-truss', 'ক্যান্টিলিভার ট্রাস', 'steel', 'Gerber truss, deep over main piers', b16, 520, 260, 1800),
  def(17, 'Butterfly arch', 'বাটারফ্লাই আর্চ', 'steel', 'Two outward-leaning white tube arches', b17, 300, 100, 1200),
  def(18, 'V-pier rigid frame', 'ভি-পিয়ার ফ্রেম', 'concrete', 'Slim deck on delta (V) legs', b18, 300, 60, 2000),
  def(19, 'Lenticular truss', 'লেন্টিকুলার ট্রাস', 'steel', 'Lens-shaped yellow trusses', b19, 280, 70, 1500),
  def(20, 'Twin-deck Y-pier viaduct', 'টুইন ডেক ভায়াডাক্ট', 'concrete', 'Two carriageways on Y piers with glass noise walls', b20, 360, 45, 5000),
];
