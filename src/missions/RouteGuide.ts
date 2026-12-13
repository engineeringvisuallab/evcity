// ROUTE GUIDE: the way by road from the player to the tracked mission pin, drawn on the minimap.
// Direction guidance only: one-way rules and turn restrictions are ignored.
export interface RouteRoad { xs: ArrayLike<number>; ys: ArrayLike<number>; zs: ArrayLike<number>; kind?: string }

const CELL = 16;

export class RouteGuide {
  private x: number[] = [];
  private y: number[] = [];
  private z: number[] = [];
  private adj: number[][] = [];
  private grid = new Map<string, number[]>();
  private path: [number, number, number?][] = [];
  private t = 0;
  private from = { x: 0, z: 0 };
  private to = { x: 1e9, z: 0 };

  constructor(roads: RouteRoad[]) {
    for (const r of roads) {
      let prev = -1;
      for (let i = 0; i < r.xs.length; i++) {
        const n = this.x.length;
        this.x.push(r.xs[i]); this.y.push(r.ys[i]); this.z.push(r.zs[i]); this.adj.push([]);
        if (prev >= 0) this.link(prev, n);
        prev = n;
      }
    }
    // join roads where their samples are close and at about the same level (junctions; not under bridges)
    for (let n = 0; n < this.x.length; n++) {
      const cx = Math.floor(this.x[n] / CELL), cz = Math.floor(this.z[n] / CELL);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        for (const m of this.grid.get(`${cx + i},${cz + j}`) ?? []) {
          if (Math.hypot(this.x[n] - this.x[m], this.z[n] - this.z[m]) <= CELL && Math.abs(this.y[n] - this.y[m]) < 2.5) this.link(n, m);
        }
      }
      const key = `${cx},${cz}`;
      const cell = this.grid.get(key);
      if (cell) cell.push(n); else this.grid.set(key, [n]);
    }
  }

  private link(a: number, b: number): void { this.adj[a].push(b); this.adj[b].push(a); }

  private nearest(x: number, z: number): number {
    let best = -1, bd = Infinity;
    for (let i = 0; i < this.x.length; i++) {
      const d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  /** World (x, z) points from the player to the target; recomputed at most once a second. */
  update(dt: number, px: number, pz: number, tx: number, tz: number): [number, number, number?][] {
    this.t -= dt;
    const moved = Math.hypot(px - this.from.x, pz - this.from.z) > 20 || Math.hypot(tx - this.to.x, tz - this.to.z) > 15;
    if (this.t <= 0 && moved) {
      this.t = 1;
      this.from = { x: px, z: pz }; this.to = { x: tx, z: tz };
      this.path = this.find(px, pz, tx, tz);
    }
    if (!this.path.length) return [];
    // drop the part already passed
    let k = 0, bd = Infinity;
    for (let i = 0; i < this.path.length - 1; i++) {
      const d = Math.hypot(this.path[i][0] - px, this.path[i][1] - pz);
      if (d < bd) { bd = d; k = i; }
    }
    return [[px, pz], ...this.path.slice(k + 1)];
  }

  find(px: number, pz: number, tx: number, tz: number): [number, number, number?][] {
    const start = this.nearest(px, pz);
    if (start < 0 || Math.hypot(tx - px, tz - pz) < 30) return [[px, pz], [tx, tz]];
    const cost = new Float64Array(this.x.length).fill(Infinity);
    const prev = new Int32Array(this.x.length).fill(-1);
    const heap: [number, number][] = [[0, start]];
    cost[start] = 0;
    // the reachable road point from which the rest (off road, straight) is cheapest
    let best = start, bs = Infinity;
    while (heap.length) {
      const [c, n] = heap[0];
      const last = heap.pop()!;
      if (heap.length) {
        let i = 0;
        for (;;) {
          let j = i * 2 + 1;
          if (j >= heap.length) break;
          if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++;
          if (heap[j][0] >= last[0]) break;
          heap[i] = heap[j]; i = j;
        }
        heap[i] = last;
      }
      if (c > cost[n]) continue;
      const score = c + 4 * Math.hypot(this.x[n] - tx, this.z[n] - tz);
      if (score < bs) { bs = score; best = n; }
      for (const m of this.adj[n]) {
        const nc = c + Math.hypot(this.x[n] - this.x[m], this.z[n] - this.z[m]);
        if (nc >= cost[m]) continue;
        cost[m] = nc; prev[m] = n;
        let i = heap.length;
        heap.push([nc, m]);
        while (i > 0) {
          const up = (i - 1) >> 1;
          if (heap[up][0] <= nc) break;
          heap[i] = heap[up]; i = up;
        }
        heap[i] = [nc, m];
      }
    }
    const out: [number, number, number?][] = [[tx, tz]];
    for (let n = best; n >= 0; n = prev[n]) out.push([this.x[n], this.z[n], this.y[n]]);
    out.push([px, pz]);
    return out.reverse();
  }
}
