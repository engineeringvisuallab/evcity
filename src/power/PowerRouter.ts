// POWER LINES, STEP P1: the line router (pure maths, NO three.js, the world comes in through the PowerWorld interface so a headless check can use the real terrain or a made-up one).
// 1. A* over a 50 m grid. Cost of a cell: water x5 (a span may cross a river, a tower may not stand in it), a road / rail corridor x3.5 (cross it, do not run along its pavement), the strip
//    14..55 m beside a road x0.88 (real lines follow roads for access), no-go areas (site pads, mall, airport, city cores ...) x8, steep ground x1.3..6.
// 2. The cell path is straightened (a shortcut is taken when its cost is not higher: so a line is straight over open land and bends round what is costly).
// 3. Towers: a strain tower at every bend > 1 deg, suspension towers every `span` m between, each moved along the line to a valid spot (dry, off roads / rail, not in a no-go area, not too steep);
//    a span must not exceed spanMax; towers get taller where the cable would come nearer than CLEAR_MIN to the ground.
import { CLEAR_MIN, MAX_EXTRA, MAX_GRADE, ROAD_CLEAR, classOf, sagOf, terminalPoint, type Kv, type LineSpec, type EndId } from './PowerNetwork';

export interface GroundInfo { h: number; wet: boolean }
export interface PowerWorld {
  /** half size of the world (m): x, z run from -half to +half */
  half: number;
  ground(x: number, z: number): GroundInfo;
  /** distance (m) from (x, z) to the nearest road / rail EDGE (0 on the road); 999 when none is near */
  roadDist(x: number, z: number): number;
  /** no tower here: site pads, mall, airport, city cores, junctions ... */
  keepOut(x: number, z: number): boolean;
}
export type TowerType = 'terminal' | 'strain' | 'suspension' | 'tee';
export interface Tower { x: number; z: number; y: number; h: number; type: TowerType; yaw: number; line: string; tees?: string[] }
export interface Span { a: number; b: number; len: number; sag: number; clear: number; wetLen: number; /** where the cable is nearest to the ground */ at: { x: number; z: number } }
export interface PowerLine {
  id: string; from: EndId; to: EndId; kv: Kv; towers: Tower[]; spans: Span[]; length: number; straight: number;
  teeOf?: { line: string; tower: number }; failed?: string; warnings: string[];
}

interface Feat { wet: boolean; keep: boolean; rd: number; grade: number }
type P = { x: number; z: number };
const DIAG = Math.SQRT2;

export class PowerRouter {
  readonly cell: number;
  private N: number;
  private feat = new Map<number, Feat>();
  /** cells where a tower spot could not be found: the next try avoids them */
  private pen = new Map<number, number>();
  /** the towers of the lines planned so far: a new tower keeps 14 m away from them */
  private taken: { x: number; z: number }[] = [];
  /** cells within HALO_R m of a span of a line planned earlier: a new line is routed round them (x HALO_MUL), so two lines never run side by side (STEP P2b) */
  private halo = new Set<number>();
  /** the spans of the lines planned so far (plan view): a new tower keeps SPAN_GAP m away from them */
  private segs: { ax: number; az: number; bx: number; bz: number }[] = [];
  wetMul = 5;
  /** steepest ground a tower may stand on (grade): first MAX_GRADE, in a mountain valley (the dam) a second try with 0.9 (leg extensions) */
  maxGrade = MAX_GRADE;
  /** extra cost (m of line) for starting a new line at a tower of an existing line instead of at the grid substation */
  teePenalty = 250;
  constructor(private w: PowerWorld, cell = 50) { this.cell = cell; this.N = Math.ceil((2 * w.half) / cell); }

  private cellX = (i: number): number => -this.w.half + (i + 0.5) * this.cell;
  private cellOf = (x: number, z: number): number => {
    const ix = Math.max(0, Math.min(this.N - 1, Math.floor((x + this.w.half) / this.cell))), iz = Math.max(0, Math.min(this.N - 1, Math.floor((z + this.w.half) / this.cell)));
    return ix * this.N + iz;
  };
  private featOf(i: number): Feat {
    let f = this.feat.get(i);
    if (f) return f;
    const x = this.cellX(Math.floor(i / this.N)), z = this.cellX(i % this.N);
    let wet = false, keep = false, rd = 999;
    for (const [dx, dz] of [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]]) {
      const g = this.w.ground(x + dx, z + dz); if (g.wet) wet = true;
      if (this.w.keepOut(x + dx, z + dz)) keep = true;
      rd = Math.min(rd, this.w.roadDist(x + dx, z + dz));
    }
    const gx = (this.w.ground(x + 25, z).h - this.w.ground(x - 25, z).h) / 50, gz = (this.w.ground(x, z + 25).h - this.w.ground(x, z - 25).h) / 50;
    f = { wet, keep, rd, grade: Math.hypot(gx, gz) };
    this.feat.set(i, f);
    return f;
  }
  private cost(i: number): number {
    const f = this.featOf(i);
    let c = 1;
    if (f.wet) c *= this.wetMul;
    if (f.keep) c *= 8;
    if (f.rd < 10) c *= 3.5; else if (f.rd < 55) c *= 0.88;
    if (this.halo.has(i)) c *= HALO_MUL;
    if (f.grade > 0.35) c *= 6; else if (f.grade > 0.2) c *= 2.2; else if (f.grade > 0.12) c *= 1.3;
    return c * (this.pen.get(i) ?? 1);
  }
  /** cost of the straight line a -> b, sampled every 20 m (cells' cost x length) */
  private costAlong(a: P, b: P): number {
    const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(L / 20));
    let s = 0;
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; s += this.cost(this.cellOf(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)); }
    return (s * L) / n;
  }

  /** A* from any of the sources (each with a start cost) to the goal. Returns the cells goal -> source and which source it was. */
  private search(sources: (P & { g0: number })[], goal: P): { cells: number[]; src: number } | null {
    const total = this.N * this.N, g = new Float64Array(total).fill(Infinity), par = new Int32Array(total).fill(-1), srcOf = new Int16Array(total).fill(-1);
    const gi = this.cellOf(goal.x, goal.z), gx = Math.floor(gi / this.N), gz = gi % this.N;
    const hs: number[] = [], hi: number[] = []; // binary heap (f, index)
    const push = (f: number, i: number): void => { let k = hs.length; hs.push(f); hi.push(i); while (k > 0) { const p = (k - 1) >> 1; if (hs[p] <= hs[k]) break; [hs[p], hs[k]] = [hs[k], hs[p]]; [hi[p], hi[k]] = [hi[k], hi[p]]; k = p; } };
    const pop = (): number => {
      const top = hi[0], lf = hs.pop()!, li = hi.pop()!;
      if (hs.length) { hs[0] = lf; hi[0] = li; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < hs.length && hs[l] < hs[m]) m = l; if (r < hs.length && hs[r] < hs[m]) m = r; if (m === k) break; [hs[m], hs[k]] = [hs[k], hs[m]]; [hi[m], hi[k]] = [hi[k], hi[m]]; k = m; } }
      return top;
    };
    const heur = (i: number): number => Math.hypot(Math.floor(i / this.N) - gx, (i % this.N) - gz) * this.cell * 0.85;
    sources.forEach((s, k) => { const i = this.cellOf(s.x, s.z); if (s.g0 < g[i]) { g[i] = s.g0; srcOf[i] = k; push(s.g0 + heur(i), i); } });
    const done = new Uint8Array(total);
    while (hs.length) {
      const i = pop();
      if (done[i]) continue;
      done[i] = 1;
      if (i === gi) { const cells = [i]; let c = i; while (par[c] >= 0) { c = par[c]; cells.push(c); } return { cells, src: srcOf[c] }; }
      const ix = Math.floor(i / this.N), iz = i % this.N, ci = this.cost(i);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        if (!dx && !dz) continue;
        const jx = ix + dx, jz = iz + dz;
        if (jx < 0 || jz < 0 || jx >= this.N || jz >= this.N) continue;
        const j = jx * this.N + jz;
        if (done[j]) continue;
        const ng = g[i] + this.cell * (dx && dz ? DIAG : 1) * (ci + this.cost(j)) / 2;
        if (ng < g[j]) { g[j] = ng; par[j] = i; srcOf[j] = srcOf[i]; push(ng + heur(j), j); }
      }
    }
    return null;
  }

  /** Straighten a polyline: from an anchor jump to the farthest vertex whose straight line does not cost more than the path it replaces. */
  private straighten(pts: P[]): P[] {
    const seg: number[] = pts.slice(1).map((q, k) => this.costAlong(pts[k], q));
    const out: P[] = [pts[0]];
    let i = 0;
    while (i < pts.length - 1) {
      let take = i + 1, acc = 0;
      const pre: number[] = [0]; for (let k = i; k < Math.min(pts.length - 1, i + 60); k++) pre.push(pre[pre.length - 1] + seg[k]);
      for (let j = Math.min(pts.length - 1, i + 60); j > i + 1; j--) { acc = pre[j - i]; if (this.costAlong(pts[i], pts[j]) <= acc * 1.0) { take = j; break; } }
      out.push(pts[take]); i = take;
    }
    return out;
  }

  private validTower(x: number, z: number): boolean {
    if (this.w.ground(x, z).wet || this.w.keepOut(x, z) || this.w.roadDist(x, z) < ROAD_CLEAR) return false;
    for (const t of this.taken) if (Math.abs(t.x - x) < TOWER_GAP && Math.abs(t.z - z) < TOWER_GAP && Math.hypot(t.x - x, t.z - z) < TOWER_GAP) return false;
    for (const s of this.segs) { const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - s.ax - t * dx, z - s.az - t * dz) < SPAN_GAP) return false; }
    const gx = (this.w.ground(x + 6, z).h - this.w.ground(x - 6, z).h) / 12, gz = (this.w.ground(x, z + 6).h - this.w.ground(x, z - 6).h) / 12;
    return Math.hypot(gx, gz) <= this.maxGrade;
  }
  /** nearest valid tower spot to (x, z) within r m (rings of 5 m), or null */
  private nearestValid(x: number, z: number, r: number): P | null {
    for (let rr = 0; rr <= r; rr += 5) for (let k = 0; k < (rr ? 16 : 1); k++) { const a = (k / 16) * Math.PI * 2, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; if (this.validTower(px, pz)) return { x: px, z: pz }; }
    return null;
  }
  /** a tower spot at (x, z) moved ALONG the line direction (ux, uz) up to maxOff m to a valid place */
  private alongValid(x: number, z: number, ux: number, uz: number, maxOff: number): P | null {
    for (let o = 0; o <= maxOff; o += 5) for (const sg of o ? [1, -1] : [1]) { const px = x + ux * o * sg, pz = z + uz * o * sg; if (this.validTower(px, pz)) return { x: px, z: pz }; }
    return null;
  }

  private build(spec: LineSpec, poly: P[], first: TowerType, warnings: string[]): { towers: Tower[]; failed?: string; at?: P } {
    const cls = classOf(spec.kv), towers: Tower[] = [];
    const mk = (p: P, type: TowerType): Tower => ({ x: p.x, z: p.z, y: this.w.ground(p.x, p.z).h, h: cls.height, type, yaw: 0, line: spec.id });
    // anchors: the two ends + the bends > 1 deg (moved to a valid spot)
    const anchors: { p: P; type: TowerType }[] = [{ p: poly[0], type: first }];
    for (let i = 1; i < poly.length - 1; i++) {
      const a = poly[i - 1], b = poly[i], c = poly[i + 1];
      const a1 = Math.atan2(b.z - a.z, b.x - a.x), a2 = Math.atan2(c.z - b.z, c.x - b.x);
      let d = Math.abs(a2 - a1); if (d > Math.PI) d = 2 * Math.PI - d;
      if (d < (1 * Math.PI) / 180) continue;
      const v = this.nearestValid(b.x, b.z, 100);
      if (!v) return { towers, failed: `no valid strain tower spot near bend (${b.x.toFixed(0)}, ${b.z.toFixed(0)})`, at: b };
      anchors.push({ p: v, type: 'strain' });
    }
    anchors.push({ p: poly[poly.length - 1], type: 'terminal' });
    towers.push(mk(anchors[0].p, anchors[0].type));
    for (let k = 0; k + 1 < anchors.length; k++) {
      const A = anchors[k].p, B = anchors[k + 1].p, L = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / (L || 1), uz = (B.z - A.z) / (L || 1), n = Math.max(1, Math.ceil(L / cls.span));
      for (let j = 1; j < n; j++) {
        const q = this.alongValid(A.x + ux * (L * j) / n, A.z + uz * (L * j) / n, ux, uz, 80);
        if (!q) return { towers, failed: `no valid suspension tower spot on the way to (${B.x.toFixed(0)}, ${B.z.toFixed(0)})`, at: { x: A.x + ux * (L * j) / n, z: A.z + uz * (L * j) / n } };
        towers.push(mk(q, 'suspension'));
      }
      towers.push(mk(B, anchors[k + 1].type));
    }
    // spans must not be longer than spanMax: put one more tower in the middle of a long span
    for (let pass = 0; pass < 4; pass++) {
      let again = false;
      for (let i = 0; i + 1 < towers.length; i++) {
        const a = towers[i], b = towers[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z);
        if (L <= cls.spanMax) continue;
        const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, q = this.alongValid((a.x + b.x) / 2, (a.z + b.z) / 2, ux, uz, Math.min(120, L / 3));
        if (!q) { if (pass === 3) return { towers, failed: `span of ${L.toFixed(0)} m between (${a.x.toFixed(0)}, ${a.z.toFixed(0)}) and (${b.x.toFixed(0)}, ${b.z.toFixed(0)}) cannot be split (water / no-go all along it)`, at: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 } }; continue; }
        towers.splice(i + 1, 0, mk(q, 'suspension')); again = true; i++;
      }
      if (!again) break;
    }
    // directions: a strain tower looks along the bisector of the two lines, the others along the line
    towers.forEach((t, i) => {
      const a = towers[Math.max(0, i - 1)], b = towers[Math.min(towers.length - 1, i + 1)];
      const d1 = Math.atan2(t.z - a.z, t.x - a.x), d2 = Math.atan2(b.z - t.z, b.x - t.x);
      t.yaw = i === 0 ? d2 : i === towers.length - 1 ? d1 : Math.atan2(Math.sin(d1) + Math.sin(d2), Math.cos(d1) + Math.cos(d2));
    });
    void warnings;
    return { towers };
  }

  /** spans (length, sag, lowest clearance over the ground, length over water); towers are made taller where the clearance is below CLEAR_MIN */
  private spansOf(spec: LineSpec, towers: Tower[], warnings: string[]): Span[] {
    const cls = classOf(spec.kv);
    const measure = (): Span[] => {
      const out: Span[] = [];
      for (let i = 0; i + 1 < towers.length; i++) {
        const a = towers[i], b = towers[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z), sag = sagOf(len), n = Math.max(2, Math.ceil(len / 15));
        const ya = a.y + a.h - 3, yb = b.y + b.h - 3, px = -(b.z - a.z) / (len || 1), pz = (b.x - a.x) / (len || 1), arm = spec.kv === 230 ? 9 : spec.kv === 132 ? 4.5 : 2.2;
        let clear = Infinity, wetLen = 0, at = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
        for (let k = 0; k <= n; k++) {
          const t = k / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, g = this.w.ground(x, z);
          if (g.wet) wetLen += len / n;
          let gh = g.h; // the outer conductors hang up to `arm` m beside the line: on a hillside the ground there is higher
          for (const sd of [-1, 1]) gh = Math.max(gh, this.w.ground(x + px * arm * sd, z + pz * arm * sd).h);
          if (k * len / n < 12 || (n - k) * len / n < 12) continue; // right at a tower the cable is at the tower
          const c = ya + (yb - ya) * t - 4 * sag * t * (1 - t) - gh;
          if (c < clear) { clear = c; at = { x, z }; }
        }
        out.push({ a: i, b: i + 1, len, sag, clear: Number.isFinite(clear) ? clear : 99, wetLen, at });
      }
      return out;
    };
    let spans = measure();
    for (let pass = 0; pass < 3; pass++) {
      let raised = false;
      for (const s of spans) if (s.clear < CLEAR_MIN) for (const t of [towers[s.a], towers[s.b]]) { const nh = Math.min(cls.height + MAX_EXTRA, t.h + (CLEAR_MIN - s.clear) + 1); if (nh > t.h + 1e-6) { t.h = nh; raised = true; } }
      if (!raised) break;
      spans = measure();
    }
    for (const s of spans) if (s.clear < CLEAR_MIN - 0.01) warnings.push(`span ${s.a}-${s.b}: cable only ${s.clear.toFixed(1)} m above the ground`);
    return spans;
  }

  /** Plan one line. `sources` = where it may start (the grid terminal, or a tower of an existing 132 kV line). */
  plan(spec: LineSpec, sources: (P & { g0: number; tee?: { line: string; tower: number } })[], goal: P): PowerLine {
    const warnings: string[] = [];
    const base: PowerLine = { id: spec.id, from: spec.from, to: spec.to, kv: spec.kv, towers: [], spans: [], length: 0, straight: 0, warnings };
    let last = 'no route found', fallback: PowerLine | null = null;
    this.pen.clear();
    for (const gr of [MAX_GRADE, 0.9]) for (const wm of [5, 12, 30]) { // if a tower cannot stand anywhere along a route, avoid that place (x40) and try again; then make water more expensive; then allow steeper ground
      this.maxGrade = gr; this.wetMul = wm;
      for (let attempt = 0; attempt < 6; attempt++) {
        const r = this.search(sources, goal);
        if (!r) break;
        const src = sources[r.src], cells = r.cells.slice().reverse();
        let pts: P[] = [{ x: src.x, z: src.z }, ...cells.slice(1, -1).map((c) => ({ x: this.cellX(Math.floor(c / this.N)), z: this.cellX(c % this.N) })), { x: goal.x, z: goal.z }];
        pts = pts.filter((p, i) => i === 0 || i === pts.length - 1 || (Math.hypot(p.x - pts[0].x, p.z - pts[0].z) > 30 && Math.hypot(p.x - goal.x, p.z - goal.z) > 30));
        pts = this.straighten(pts);
        const ws: string[] = [];
        const b = this.build(spec, pts, src.tee ? 'tee' : 'terminal', ws);
        if (b.failed) {
          last = b.failed;
          if (!b.at) break;
          const c0 = this.cellOf(b.at.x, b.at.z), cx0 = Math.floor(c0 / this.N), cz0 = c0 % this.N;
          for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const ix = cx0 + dx, iz = cz0 + dz; if (ix >= 0 && iz >= 0 && ix < this.N && iz < this.N) this.pen.set(ix * this.N + iz, (this.pen.get(ix * this.N + iz) ?? 1) * 40); }
          continue;
        }
        const res: PowerLine = { ...base, warnings: [...ws], towers: b.towers, teeOf: src.tee };
        res.spans = this.spansOf(spec, res.towers, res.warnings);
        for (let k = 0; k < 12; k++) { // a ridge between two towers: put a tower on / near the point where the cable is nearest to the ground
          const bad = res.spans.find((q) => q.clear < CLEAR_MIN - 0.01 && q.len > 100);
          if (!bad) break;
          const A = res.towers[bad.a], B = res.towers[bad.b], q = this.alongValid(bad.at.x, bad.at.z, (B.x - A.x) / bad.len, (B.z - A.z) / bad.len, Math.min(150, bad.len * 0.45));
          if (!q) break;
          res.towers.splice(bad.b, 0, { x: q.x, z: q.z, y: this.w.ground(q.x, q.z).h, h: classOf(spec.kv).height, type: 'suspension', yaw: A.yaw, line: spec.id });
          res.warnings.length = 0;
          res.spans = this.spansOf(spec, res.towers, res.warnings);
        }
        res.length = res.spans.reduce((q, x) => q + x.len, 0);
        res.straight = Math.hypot(goal.x - src.x, goal.z - src.z);
        if (res.spans.every((q) => q.clear >= CLEAR_MIN - 0.01)) return res;
        const deficit = (l: PowerLine): number => l.spans.reduce((q, x) => q + Math.max(0, CLEAR_MIN - x.clear), 0);
        if (!fallback || deficit(res) < deficit(fallback)) fallback = res; // usable, but a cable is too low somewhere: try the next setting, keep this as the last resort
        break;
      }
    }
    if (fallback) return fallback;
    base.failed = last;
    return base;
  }

  /** mark the cells round every span of a planned line (sampled every 20 m) */
  private markHalo(L: PowerLine): void {
    for (let k = 0; k + 1 < L.towers.length; k++) this.segs.push({ ax: L.towers[k].x, az: L.towers[k].z, bx: L.towers[k + 1].x, bz: L.towers[k + 1].z });
    const r = Math.ceil(HALO_R / this.cell);
    for (let k = 0; k + 1 < L.towers.length; k++) {
      const a = L.towers[k], b = L.towers[k + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 20));
      for (let q = 0; q <= n; q++) {
        const x = a.x + (b.x - a.x) * q / n, z = a.z + (b.z - a.z) * q / n, c = this.cellOf(x, z), cx = Math.floor(c / this.N), cz = c % this.N;
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
          const ix = cx + dx, iz = cz + dz; if (ix < 0 || iz < 0 || ix >= this.N || iz >= this.N) continue;
          if (Math.hypot(this.cellX(ix) - x, this.cellX(iz) - z) <= HALO_R) this.halo.add(ix * this.N + iz);
        }
      }
    }
  }

  /** Plan the whole network (lines are planned in the order of `specs`). */
  planAll(specs: LineSpec[]): PowerLine[] {
    const lines: PowerLine[] = [];
    for (const s of specs) {
      const fromP = terminalPoint(s.from, ...(centreOf(s.to))), goal = terminalPoint(s.to, ...centreOf(s.from));
      const sources: (P & { g0: number; tee?: { line: string; tower: number } })[] = [{ x: fromP.x, z: fromP.z, g0: 0 }];
      if (s.kv === 132 && !s.noTee) for (const L of lines) if (!L.failed && L.kv === 132) L.towers.forEach((t, i) => { if (t.type === 'suspension' || t.type === 'strain') sources.push({ x: t.x, z: t.z, g0: this.teePenalty, tee: { line: L.id, tower: i } }); });
      const line = this.plan(s, sources, goal);
      if (!line.failed) for (const t of line.towers) this.taken.push({ x: t.x, z: t.z });
      if (!line.failed) this.markHalo(line);
      if (!line.failed && line.teeOf) { const host = lines.find((l) => l.id === line.teeOf!.line)!, t = host.towers[line.teeOf.tower]; t.type = 'tee'; (t.tees ??= []).push(line.id); }
      lines.push(line);
    }
    return lines;
  }
}

import { placementOf } from './PowerNetwork';
/** STEP P2b: a new line keeps its distance from the lines planned before it. Towers of two lines >= TOWER_GAP m apart; the corridor round a line (HALO_R m each side) costs x HALO_MUL. */
const TOWER_GAP = 40, HALO_R = 75, HALO_MUL = 6, SPAN_GAP = 45;
function centreOf(id: EndId): [number, number] { const p = placementOf(id); return [p.x, p.z]; }
