// STEP 5 + 7 (EV upgrade): the SEA LINKS. Two 4-lane roads (R4 section) that continue a road which dead-ends in the rim mountains:
// TUNNEL through the ridge -> a road along the outer hillside down to the coast -> a long CURVED sea bridge -> the island.
// Pure functions of the plan and the natural ground (same result in the main thread and in every chunk worker).
//
// Alignment: from the end of the parent road, in its own heading, a chain of legs [length m, radius m] (radius 0 = straight; + turns to +angle,
// angle = atan2(dz, dx), i.e. clockwise seen from above with north up). Points every STEP m.
// Profile (finished road level): the LOWER ENVELOPE of a target line with the grade limit, so a ridge is passed in a tunnel, never climbed:
//   target = natural ground on land, the bridge crest line over the sea (deck rises to `crest` m over the middle of the water for ships);
//   y <= target, |grade| <= maxGrade, y(0) = level of the parent road end; a few smoothing passes round the vertical curves.
// Ranges: TUNNEL where the ground stands more than COVER m over the road (portals where the cover falls below PORTAL m);
//         STRUCTURE (bridge / viaduct) where the ground is under water or more than FILL m below the road (plus an approach slab at each end).

export interface SeaLinkPlan {
  name: string;
  /** Parent road name and the end that the link continues (A = first point, B = last point). */
  from: string;
  end: 'A' | 'B';
  legs: [number, number][];
  /** Deck height (m above sea) over the middle of the water; at the shore the deck starts SHORE m up. */
  crest: number;
  /** Deck height at the shore (m above sea), default SEA_LINK.shore. */
  shore?: number;
  /** Optional: waypoints [x, z] instead of legs: a centripetal Catmull-Rom curve from the parent end (in its heading) through them. */
  way?: [number, number][];
  /** Optional vertical control [s, y] (tunnel + hillside part): the profile follows these levels (linear, then rounded); after the last one the envelope rule. */
  vpts?: [number, number][];
}

export interface SeaLinkDesigned {
  name: string;
  s: number[];
  pts: number[][];
  ys: number[];
  gnd: number[];
  /** [s0, s1] of the bridges / viaducts (station = metres from the first point). */
  structs: [number, number][];
  tunnels: [number, number][];
  maxGrade: number;
  minR: number;
  minRAt: number;
}

export const SEA_LINK = {
  step: 8,
  maxGrade: 0.045,
  /** Tunnel where the cover over the road is more than this (m), portals where it falls below `portal`. */
  cover: 16,
  portal: 9,
  /** Structure where the road is this far (m) over the ground. */
  fill: 9,
  shore: 12,
  approach: 16,
  /** Keep the road at least this far over the sea on the ground near the shore (m). */
  dryY: 3,
} as const;

/** The two links (user 2026-12-08: 'tunnel kore ber kore paharer ga ghese island er dike jabe', '2 ta boro lomba bridge akabaka'). */
export const SEA_LINK_PLANS: SeaLinkPlan[] = [
  // WEST: R4-5 (dead end at x -3248, 50 m, in the hills) -> tunnel under the 500 m west ridge -> along the outer slope -> S-curved bridge to Island 20
  { name: 'SL-W', from: 'R4-5', end: 'B', legs: [[1500, 0], [700, -900], [450, -800], [500, 0], [600, 700], [350, -800], [400, 700], [400, 0]], crest: 24, vpts: [[0, 50.4], [200, 48], [2300, 24], [3000, 16]] },
  // NORTH: R4-3 (dead end at -3361 / -3650) -> curve to the north -> tunnel under the north ridge -> along the outer slope -> curved bridge to Island 14
  { name: 'SL-N', from: 'R4-3', end: 'B', legs: [], way: [[-3700, -3800], [-3830, -4150], [-3800, -4700], [-3650, -5250], [-3350, -5480], [-2900, -5530], [-2650, -5600], [-2510, -5760], [-2480, -5980], [-2580, -6250], [-2560, -6550], [-2470, -6850], [-2420, -7000]], crest: 30, shore: 27, vpts: [[0, 30.4], [150, 31], [1700, 57], [2300, 60], [3000, 31]] },
];

export function designSeaLink(p: SeaLinkPlan, parent: { xs: ArrayLike<number>; zs: ArrayLike<number>; ys: ArrayLike<number> }, ground: (x: number, z: number) => number): SeaLinkDesigned {
  const S = SEA_LINK.step;
  const n0 = parent.xs.length;
  const e = p.end === 'A' ? 0 : n0 - 1, pv = p.end === 'A' ? 1 : n0 - 2;
  let x = parent.xs[e], z = parent.zs[e];
  let th = Math.atan2(parent.zs[e] - parent.zs[pv], parent.xs[e] - parent.xs[pv]);
  const y0 = parent.ys[e];
  let pts: number[][] = [[x, z]];
  let minR = Infinity;
  let minRAt = -1;
  if (p.way && p.way.length) {
    const ctrl: number[][] = [[x - Math.cos(th) * 150, z - Math.sin(th) * 150], [x, z], ...p.way];
    const last = ctrl[ctrl.length - 1], prev = ctrl[ctrl.length - 2];
    ctrl.push([last[0] * 2 - prev[0], last[1] * 2 - prev[1]]);
    const dense: number[][] = [];
    for (let k = 1; k + 2 < ctrl.length; k++) {
      const P0 = ctrl[k - 1], P1 = ctrl[k], P2 = ctrl[k + 1], P3 = ctrl[k + 2];
      const tj = (a: number[], b: number[]): number => Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1e-3;
      const t0 = 0, t1 = t0 + tj(P0, P1), t2 = t1 + tj(P1, P2), t3 = t2 + tj(P2, P3);
      for (let q = 0; q < 60; q++) {
        const t = t1 + ((t2 - t1) * q) / 60;
        const L = (A: number[], B: number[], ta: number, tb: number): number[] => [((tb - t) * A[0] + (t - ta) * B[0]) / (tb - ta), ((tb - t) * A[1] + (t - ta) * B[1]) / (tb - ta)];
        const A1 = L(P0, P1, t0, t1), A2 = L(P1, P2, t1, t2), A3 = L(P2, P3, t2, t3);
        const B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3);
        dense.push(L(B1, B2, t1, t2));
      }
    }
    dense.push(ctrl[ctrl.length - 2]);
    // resample by arc length
    const cum = [0];
    for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    const Ltot = cum[cum.length - 1];
    const nn = Math.max(2, Math.round(Ltot / S));
    pts = [];
    let j = 0;
    for (let k = 0; k <= nn; k++) {
      const d = (Ltot * k) / nn;
      while (j < dense.length - 2 && cum[j + 1] < d) j++;
      const t = (d - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
      pts.push([dense[j][0] + (dense[j + 1][0] - dense[j][0]) * t, dense[j][1] + (dense[j + 1][1] - dense[j][1]) * t]);
    }
    for (let i = 1; i + 1 < pts.length; i++) {
      const a = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]), b = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
      let da = b - a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      const ds = Math.hypot(pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1]) / 2;
      if (Math.abs(da) > 1e-6 && ds / Math.abs(da) < minR) { minR = ds / Math.abs(da); minRAt = i; }
    }
  } else for (const [L, R] of p.legs) {
    const n = Math.max(1, Math.round(L / S));
    const ds = L / n;
    if (R !== 0) minR = Math.min(minR, Math.abs(R));
    for (let i = 0; i < n; i++) {
      if (R !== 0) th += ds / R / 2;
      x += Math.cos(th) * ds; z += Math.sin(th) * ds;
      if (R !== 0) th += ds / R / 2;
      pts.push([x, z]);
    }
  }
  const n = pts.length;
  const s: number[] = [0];
  for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const gnd = pts.map(([px, pz]) => ground(px, pz));
  // water runs (ground under 0.5 m): the bridge crest line over each
  const wet = gnd.map((h) => h < 0.5);
  const target = gnd.map((h) => Math.max(h, SEA_LINK.dryY));
  for (let i = 0; i < n; ) {
    if (!wet[i]) { i++; continue; }
    let j = i; while (j + 1 < n && wet[j + 1]) j++;
    const a = Math.max(0, i - 6), b = Math.min(n - 1, j + 6);
    for (let k = a; k <= b; k++) { const u = (s[k] - s[a]) / Math.max(1, s[b] - s[a]); const sh = p.shore ?? SEA_LINK.shore; target[k] = Math.max(target[k], sh + (p.crest - sh) * Math.sin(Math.PI * u)); }
    i = j + 1;
  }
  // lower envelope with the grade limit, start fixed
  const G = SEA_LINK.maxGrade;
  if (p.vpts && p.vpts.length) {
    const v = p.vpts;
    const sEnd = v[v.length - 1][0];
    for (let i = 0; i < n; i++) {
      if (s[i] > sEnd) break;
      let k = 0; while (k + 1 < v.length && v[k + 1][0] < s[i]) k++;
      const a = v[k], b = v[Math.min(v.length - 1, k + 1)];
      target[i] = b[0] > a[0] ? a[1] + ((b[1] - a[1]) * (s[i] - a[0])) / (b[0] - a[0]) : a[1];
    }
  }
  let y = target.slice();
  y[0] = y0;
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 1; i < n; i++) y[i] = Math.min(y[i], y[i - 1] + G * (s[i] - s[i - 1]));
    for (let i = n - 2; i >= 1; i--) y[i] = Math.min(y[i], y[i + 1] + G * (s[i + 1] - s[i]));
    for (let i = 1; i < n; i++) y[i] = Math.max(y[i], y[i - 1] - G * (s[i] - s[i - 1])); // never fall faster than the limit (a dip is a viaduct / fill, not a dive)
    y[0] = y0;
    // round the vertical curves (moving average over ~64 m), the first 3 points stay on the parent level
    const sm = y.slice();
    for (let i = 3; i < n - 1; i++) { let acc = 0, c = 0; for (let k = Math.max(0, i - 4); k <= Math.min(n - 1, i + 4); k++) { acc += y[k]; c++; } sm[i] = acc / c; }
    y = sm.map((v, i) => (i === 0 ? y0 : Math.min(v, target[i] + (pass < 5 ? 0 : 0.5))));
    for (let i = 0; i < n; i++) if (wet[i]) y[i] = Math.max(y[i], SEA_LINK.shore - 2);
  }
  for (let i = 0; i < n; i++) if (wet[i]) y[i] = Math.max(y[i], SEA_LINK.shore - 2);
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < n; i++) y[i] = Math.max(y[i], y[i - 1] - G * (s[i] - s[i - 1]));
    for (let i = n - 2; i >= 1; i--) y[i] = Math.max(y[i], y[i + 1] - G * (s[i + 1] - s[i]));
  }
  // ranges
  const runs = (f: (i: number) => boolean, ext: (i: number) => boolean, minLen: number, pad: number): [number, number][] => {
    const out: [number, number][] = [];
    for (let i = 0; i < n; ) {
      if (!f(i)) { i++; continue; }
      let a = i, b = i;
      while (b + 1 < n && f(b + 1)) b++;
      while (a > 0 && ext(a - 1)) a--;
      while (b + 1 < n && ext(b + 1)) b++;
      if (s[b] - s[a] >= minLen) out.push([Math.max(0, s[a] - pad), Math.min(s[n - 1], s[b] + pad)]);
      i = b + 1;
    }
    // merge overlaps
    const m: [number, number][] = [];
    for (const r of out) { if (m.length && r[0] <= m[m.length - 1][1] + 24) m[m.length - 1][1] = Math.max(m[m.length - 1][1], r[1]); else m.push([r[0], r[1]]); }
    return m;
  };
  const tunnels = runs((i) => gnd[i] - y[i] > SEA_LINK.cover, (i) => gnd[i] - y[i] > SEA_LINK.portal, 60, 0);
  const structs = runs((i) => wet[i] || y[i] - gnd[i] > SEA_LINK.fill, (i) => y[i] - gnd[i] > 3, 40, SEA_LINK.approach);
  let maxGrade = 0;
  for (let i = 1; i < n; i++) maxGrade = Math.max(maxGrade, Math.abs(y[i] - y[i - 1]) / Math.max(1e-6, s[i] - s[i - 1]));
  return { name: p.name, s, pts, ys: y, gnd, structs, tunnels, maxGrade, minR, minRAt };
}
