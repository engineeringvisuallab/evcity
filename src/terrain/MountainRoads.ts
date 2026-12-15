/**
 * MOUNTAIN ROADS (2026-12-14): beside every hilly road stretch (MountainData) the hills are raised into jagged cliffs, coloured in one of five looks,
 * and the trees are thinned. Nothing changes within CLEAR m of ANY road edge, on water, or where something is built. Switch off: MOUNTAIN.enabled = false.
 */
import { MOUNTAIN_STRETCHES } from './MountainData';
import type { Noise2D } from './Noise';

export const MOUNTAIN = { enabled: true, clear: 16, rise: 55, full: 190, reach: 330 };
/** Per style: cliff height (m), share of trees kept, slim poplar share. */
export const MOUNTAIN_STYLES = [
  { amp: 62, keep: 0.25, slim: 0.6 }, // golden ochre
  { amp: 78, keep: 0.15, slim: 0.3 }, // dark slate gorge
  { amp: 55, keep: 0.3, slim: 0.6 },  // rust brown
  { amp: 38, keep: 0.95, slim: 0.55 }, // green valley (trees stay)
  { amp: 50, keep: 0.45, slim: 0.5 }, // pale limestone
];

const CELL = 64;
const key = (i: number, j: number): number => (i + 1024) * 4096 + (j + 1024);
type Grid = Map<number, number[]>;
const add = (g: Grid, x0: number, z0: number, x1: number, z1: number, r: number, id: number): void => {
  for (let i = Math.floor((Math.min(x0, x1) - r) / CELL); i <= Math.floor((Math.max(x0, x1) + r) / CELL); i++) {
    for (let j = Math.floor((Math.min(z0, z1) - r) / CELL); j <= Math.floor((Math.max(z0, z1) + r) / CELL); j++) {
      let l = g.get(key(i, j));
      if (!l) g.set(key(i, j), (l = []));
      l.push(id);
    }
  }
};
const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export interface MountainRoadSource { readonly xs: ArrayLike<number>; readonly zs: ArrayLike<number>; readonly halfWidth: number }

export class MountainRoads {
  private stretch: Grid = new Map();
  private segs: number[] = []; // x0, z0, x1, z1, style
  private road: Grid = new Map();
  private rsegs: number[] = []; // x0, z0, x1, z1, half
  private free = new Map<number, number>();
  private floor = new Map<number, number>();
  private best = { d: Infinity, side: 1, style: 0 };

  constructor(private noise: Noise2D, roads: readonly MountainRoadSource[], private blocked: (x: number, z: number) => boolean, private ground: (x: number, z: number) => number) {
    for (const row of MOUNTAIN_STRETCHES) {
      for (let k = 1; k + 3 < row.length; k += 2) {
        const id = this.segs.length;
        this.segs.push(row[k], row[k + 1], row[k + 2], row[k + 3], row[0]);
        add(this.stretch, row[k], row[k + 1], row[k + 2], row[k + 3], MOUNTAIN.reach, id);
      }
    }
    for (const r of roads) {
      for (let k = 1; k < r.xs.length; k++) {
        const id = this.rsegs.length;
        this.rsegs.push(r.xs[k - 1], r.zs[k - 1], r.xs[k], r.zs[k], r.halfWidth);
        add(this.road, r.xs[k - 1], r.zs[k - 1], r.xs[k], r.zs[k], 90, id);
      }
    }
  }

  private dist(s: number[], o: number, x: number, z: number): number {
    const ax = s[o], az = s[o + 1], dx = s[o + 2] - ax, dz = s[o + 3] - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t);
  }

  /** Nearest hilly stretch: distance, which side of the road, style. null = not near one. */
  near(x: number, z: number): { d: number; side: number; style: number } | null {
    const l = MOUNTAIN.enabled ? this.stretch.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) : undefined;
    if (!l) return null;
    const b = this.best, s = this.segs;
    b.d = MOUNTAIN.reach;
    for (const o of l) {
      const d = this.dist(s, o, x, z);
      if (d >= b.d) continue;
      b.d = d;
      b.side = (s[o + 2] - s[o]) * (z - s[o + 1]) - (s[o + 3] - s[o + 1]) * (x - s[o]) > 0 ? 1 : -1;
      b.style = s[o + 4];
    }
    return b.d < MOUNTAIN.reach ? b : null;
  }

  /** Distance to the edge of the nearest road of the whole network (capped at 90 m). */
  private roadGap(x: number, z: number): number {
    let g = 90;
    for (const o of this.road.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) g = Math.min(g, this.dist(this.rsegs, o, x, z) - this.rsegs[o + 4]);
    return g;
  }

  /** 0..1 free land, from a cached 48 m grid (bilinear), so the hills fade smoothly round buildings, rail, farms, power lines and water. */
  /** 0..1: how much hilly, free land is here (0 on flat land and around anything built). */
  hillAt(x: number, z: number): number { return this.freeAt(x, z); }

  private freeAt(x: number, z: number): number {
    const S = 48, i = Math.floor(x / S), j = Math.floor(z / S), fx = x / S - i, fz = z / S - j;
    const node = (a: number, b: number): number => {
      const k = key(a, b);
      let v = this.free.get(k);
      if (v === undefined) {
        v = 1;
        let lo = Infinity, hi = -Infinity;
        // the node's surroundings (not the road strip itself: roadGap handles roads precisely)
        for (const [ox, oz] of [[0, 0], [40, 0], [-40, 0], [0, 40], [0, -40], [30, 30], [-30, -30], [30, -30], [-30, 30]]) {
          const px = a * S + ox, pz = b * S + oz, gh = this.ground(px, pz);
          lo = Math.min(lo, gh); hi = Math.max(hi, gh);
          if (v > 0 && this.roadGap(px, pz) > 30 && this.blocked(px, pz)) v = 0;
        }
        // NO NEW HILLS: only where the land is already hilly (flat land has no relief, so nothing is added there)
        v *= smooth(9, 26, hi - lo);
        this.free.set(k, v);
        this.floor.set(k, lo);
      }
      return v;
    };
    return (node(i, j) * (1 - fx) + node(i + 1, j) * fx) * (1 - fz) + (node(i, j + 1) * (1 - fx) + node(i + 1, j + 1) * fx) * fz;
  }

  private floorAt(x: number, z: number): number {
    const S = 48, i = Math.floor(x / S), j = Math.floor(z / S), fx = x / S - i, fz = z / S - j;
    this.freeAt(x, z); // fills the cache
    const f = (a: number, b: number): number => this.floor.get(key(a, b)) ?? 0;
    return (f(i, j) * (1 - fx) + f(i + 1, j) * fx) * (1 - fz) + (f(i, j + 1) * (1 - fx) + f(i + 1, j + 1) * fx) * fz;
  }

  /** Extra ground height (m) at (x, z); h0 = the ground height already there. Only existing hills get taller. */
  raise(x: number, z: number, h0: number): number {
    const n = this.near(x, z);
    if (!n) return 0;
    const { d, side, style } = n;
    const gap = this.roadGap(x, z);
    if (gap <= MOUNTAIN.clear) return 0;
    const up = smooth(3, 14, h0 - this.floorAt(x, z)); // how far up an existing hill we are
    if (up <= 0) return 0;
    const N = this.noise;
    // one side is a tall cliff, the other lower; which side changes slowly along the road; some parts open out into a wide view
    const lean = N.fbm(x * 0.0021 + 41, z * 0.0021 - 13, 2) * 3;
    const sideK = 0.3 + 0.7 * smooth(-0.35, 0.35, side * lean);
    const open = 0.45 + 0.55 * smooth(-0.3, 0.2, N.fbm(x * 0.0035 - 7, z * 0.0035 + 23, 2));
    const crag = N.ridged(x * 0.011 + 3, z * 0.011 - 8, 4);
    const rib = N.ridged(x * 0.034 - 2, z * 0.034 + 5, 3);
    const band = smooth(MOUNTAIN.clear, MOUNTAIN.clear + MOUNTAIN.rise, gap) * (1 - smooth(MOUNTAIN.full, MOUNTAIN.reach, d));
    if (band <= 0) return 0;
    return MOUNTAIN_STYLES[style].amp * band * sideK * open * (0.45 + 0.8 * crag + 0.18 * rib) * this.freeAt(x, z) * up;
  }
}
