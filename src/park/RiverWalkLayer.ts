// RIVER WALK meshes: deck on pillars, stone promenade, blue cycle strip, grass strip, railing with stone posts and lifebuoys, view balconies, benches, lamps.
import * as THREE from 'three';
import { Soup, addBench, addLamp } from './CentralParkLayer';
import { WALK, isBalcony, walkAt, walkBanks, type WalkPt } from './RiverWalk';
import type { RingSolid } from '../roads/ring/RingStructureLayer';
import type { RoadNetwork } from '../roads/RoadNetwork';

const SHOW = 800, PIECE = 24; // samples per mesh
const col = (h: number): THREE.Color => new THREE.Color(h);
const STONE = col(0xcbc5b6), STONE2 = col(0xbdb6a6), BIKE = col(0x3f6f9e), GRASS = col(0x4f7a33), CONC = col(0x9d9a92), IRON = col(0x2d3035), BUOY = col(0xe8641e);

export class RiverWalkLayer {
  readonly solids: RingSolid[] = [];
  /** samples left open because a road or high ground is there */
  skipped = 0;
  private readonly group = new THREE.Group();
  private readonly mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  private readonly glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly pieces: { x: number; z: number; o: THREE.Group }[] = [];

  constructor(root: THREE.Object3D, private groundAt: (x: number, z: number) => number, roads: RoadNetwork) {
    this.group.name = 'river-walk';
    const blocked = (p: WalkPt): boolean => {
      // ground higher than the deck
      if (groundAt(...walkAt(p, 0)) > p.y - 0.1 || groundAt(...walkAt(p, WALK.land)) > p.y + 0.4) return true;
      // a road at about walkway level
      return [WALK.water, -5, 0, WALK.land].some((d) => {
        const [x, z] = walkAt(p, d);
        return roads.roads.some((r) => { for (let i = 0; i < r.xs.length; i++) if (Math.abs(r.xs[i] - x) < 20 && Math.abs(r.zs[i] - z) < 20 && Math.hypot(r.xs[i] - x, r.zs[i] - z) < r.halfWidth + 3 && Math.abs(r.ys[i] - p.y) < 5) return true; return false; });
      });
    };
    for (const b of walkBanks()) {
      const open = b.map(blocked);
      this.skipped += open.filter(Boolean).length;
      for (let a = 0; a < b.length - 1; a += PIECE) this.piece(b, open, a, Math.min(b.length - 1, a + PIECE));
    }
    root.add(this.group);
  }

  private piece(b: WalkPt[], open: boolean[], a: number, z1: number): void {
    const s = new Soup(), glow = new Soup(), cp: number[] = [], ci: number[] = [];
    const quad = (t: Soup | null, q: [number, number, number][], c: THREE.Color): void => {
      if (t) { const id = q.map((v) => t.vert(v[0], v[1], v[2], c)); t.quad(id[0], id[1], id[2], id[3]); }
      else { const n = cp.length / 3; for (const v of q) cp.push(...v); ci.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    };
    const at = (p: WalkPt, d: number, y: number): [number, number, number] => { const [x, z] = walkAt(p, d); return [x, y, z]; };
    const strip = (p: WalkPt, q: WalkPt, d0: number, d1: number, up: number, c: THREE.Color): void => quad(s, [at(p, d0, p.y + up), at(q, d0, q.y + up), at(q, d1, q.y + up), at(p, d1, p.y + up)], c);
    const flat = (p: WalkPt, q: WalkPt, d0: number, d1: number): void => quad(null, [at(p, d0, p.y), at(q, d0, q.y), at(q, d1, q.y), at(p, d1, p.y)], CONC);
    const fascia = (p: WalkPt, q: WalkPt, d: number): void => quad(s, [at(p, d, p.y - 0.45), at(q, d, q.y - 0.45), at(q, d, q.y), at(p, d, p.y)], CONC);
    const rail = (u: [number, number, number], v: [number, number, number]): void => {
      const Y = (u[1] + v[1]) / 2;
      const len = Math.hypot(v[0] - u[0], v[2] - u[2]), yaw = Math.atan2(v[0] - u[0], v[2] - u[2]), mx = (u[0] + v[0]) / 2, mz = (u[2] + v[2]) / 2;
      s.box(mx, Y + 1.1, mz, 0.05, 0.05, len / 2, yaw, IRON);
      s.box(mx, Y + 0.25, mz, 0.03, 0.03, len / 2, yaw, IRON);
      for (let k = 1, n = Math.max(1, Math.round(len / 0.5)); k < n; k++) s.box(u[0] + ((v[0] - u[0]) * k) / n, Y + 0.67, u[2] + ((v[2] - u[2]) * k) / n, 0.02, 0.43, 0.02, yaw, IRON);
      s.box(u[0], Y + 0.6, u[2], 0.14, 0.6, 0.14, yaw, STONE); // stone post
      quad(null, [u, v, [v[0], Y + 1.15, v[2]], [u[0], Y + 1.15, u[2]]], IRON);
    };
    const pillar = (p: WalkPt, d: number): void => {
      const [x, z] = walkAt(p, d), top = p.y - 0.45, foot = Math.min(top, this.groundAt(x, z)) - 1;
      s.box(x, (top + foot) / 2, z, 0.3, (top - foot) / 2, 0.3, Math.atan2(p.nx, p.nz), CONC);
    };
    for (let i = a; i < z1; i++) {
      if (open[i] || open[i + 1]) continue;
      const p = b[i], q = b[i + 1], W = WALK.water, L = WALK.land;
      strip(p, q, W, -4, 0, i % 2 ? STONE : STONE2);
      strip(p, q, -4, -1.8, 0, BIKE);
      strip(p, q, -1.8, -1.5, 0.12, CONC); // kerb
      strip(p, q, -1.5, L, 0.06, GRASS);
      flat(p, q, W, L);
      fascia(p, q, W);
      // land side: green verge up to the road edge; without a road, a short ramp to the ground
      if (p.e > L && q.e > L) {
        quad(s, [at(p, L, p.y + 0.02), at(q, L, q.y + 0.02), at(q, q.e, q.y + 0.02), at(p, p.e, p.y + 0.02)], GRASS);
        quad(null, [at(p, L, p.y), at(q, L, q.y), at(q, q.e, q.y), at(p, p.e, p.y)], CONC);
        if (i % 3 === 0 && this.groundAt(...walkAt(p, p.e - 1)) < p.y - 1) pillar(p, p.e - 1);
      } else {
        const d2 = L + 2.5, g = (w: WalkPt): number => Math.min(w.y + 0.4, this.groundAt(...walkAt(w, d2)) + 0.05);
        const ramp: [number, number, number][] = [at(p, L, p.y), at(q, L, q.y), at(q, d2, g(q)), at(p, d2, g(p))];
        if (Math.min(g(p) - p.y, g(q) - q.y) > -2) { quad(s, ramp, STONE2); quad(null, ramp, CONC); } else rail(at(p, L, p.y), at(q, L, q.y));
      }
      if (i % 3 === 0) { pillar(p, W + 0.6); pillar(p, -3); }
      if (isBalcony(i)) {
        const out = W - 3.5;
        strip(p, q, out, W, 0, STONE);
        flat(p, q, out, W);
        fascia(p, q, out);
        rail(at(p, out, p.y), at(q, out, q.y));
        if (!isBalcony(i - 1)) { rail(at(p, W, p.y), at(p, out, p.y)); pillar(p, out + 0.5); }
        if (!isBalcony(i + 1)) { rail(at(q, out, q.y), at(q, W, q.y)); pillar(q, out + 0.5); }
      } else {
        rail(at(p, W, p.y), at(q, W, q.y));
        if (i % WALK.buoyEvery === 6) { // lifebuoy hung on the rail
          const [x, z] = walkAt(p, W + 0.12), tx = -p.nz, tz = p.nx, yaw = Math.atan2(tx, tz);
          for (let k = 0; k < 10; k++) { const an = (k / 10) * Math.PI * 2, u = Math.cos(an) * 0.32; s.box(x + tx * u, p.y + 0.7 + Math.sin(an) * 0.32, z + tz * u, 0.06, 0.07, 0.09, yaw, BUOY); }
        }
      }
      if (i % WALK.lampEvery === 2) { const [x, z] = walkAt(p, -1.65); addLamp(s, glow, x, p.y, z); }
      if (i % WALK.benchEvery === 0) { const [x, z] = walkAt(p, -4.6); addBench(s, x, p.y, z, p.nx, p.nz); } // faces the river
    }
    if (!s.p.length) return;
    const o = new THREE.Group();
    const deck = new THREE.Mesh(s.geometry(), this.mat);
    deck.receiveShadow = true;
    o.add(deck);
    if (glow.p.length) o.add(new THREE.Mesh(glow.geometry(), this.glowMat));
    const m = b[(a + z1) >> 1];
    this.pieces.push({ x: m.x, z: m.z, o });
    this.group.add(o);
    this.solids.push({ cx: m.x, cz: m.z, radius: (z1 - a) * WALK.step * 0.5 + 16, positions: new Float32Array(cp), indices: new Uint32Array(ci) });
  }

  /** Called every frame with the camera's ABSOLUTE position. */
  update(x: number, z: number): void {
    for (const p of this.pieces) p.o.visible = Math.hypot(x - p.x, z - p.z) < SHOW;
  }

  dispose(): void {
    this.group.parent?.remove(this.group);
    this.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); });
    this.mat.dispose();
    this.glowMat.dispose();
  }
}
