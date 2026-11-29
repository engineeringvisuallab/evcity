import * as THREE from 'three';
import type { Mats } from '../../core/materials';
import { AnimSet, every } from '../../core/anim';
import { box, cyl, cylH } from '../../core/prims';
import { BAY, DRIVE } from './access';

/**
 * GAS-6b: LIFE on the site - two vehicles and eight people, all drawn as simple moving meshes (no physics, no collision: the player walks and drives through them).
 * Left-hand traffic (as everywhere in EVCity): north-bound = west lane (x -2.5), south-bound = east lane (x +2.5); on the cross road east-bound = north lane (z 70.5), west-bound = south lane (z 75.5).
 *   TANKER  : comes from the collector road, up the access drive and the main road, turns into the loading bay (stops, 14 s), loops, goes back out and is away for a while.
 *   PICKUP  : same way in, turns onto the cross road, stops at the processing zone (10 s), comes back out.
 *   WORKERS : walk back and forth on fixed clear routes (rig, well field, processing, compressors, cooler, storage, office); the guard stands at the gatehouse.
 */
export type Pt = [number, number];
export interface Route { pts: Pt[]; stops: { at: Pt; wait: number }[]; }

export const LANE = { north: -2.5, south: 2.5, east: 70.5, west: 75.5 };
const FAR = DRIVE.zEnd + 8; // where the vehicles come from / go to (beyond the end of the drive: out of sight, hidden in the "away" time)

export const TANKER_ROUTE: Route = {
  pts: [[LANE.north, FAR], [LANE.north, BAY.laneIn], [BAY.x0 + 2, BAY.laneIn], [BAY.stopX, BAY.laneIn], [BAY.x1 - 3, BAY.laneIn], [BAY.x1 - 3, BAY.laneOut], [BAY.x0 + 3, BAY.laneOut], [LANE.south, BAY.laneOut], [LANE.south, FAR]],
  stops: [{ at: [BAY.stopX, BAY.laneIn], wait: 14 }],
};
export const PICKUP_ROUTE: Route = {
  pts: [[LANE.north, FAR], [LANE.north, LANE.east], [100, LANE.east], [106, LANE.east], [106, LANE.west], [8, LANE.west], [LANE.south, LANE.west], [LANE.south, FAR]],
  stops: [{ at: [100, LANE.east], wait: 10 }],
};
/** People: out-and-back routes in clear corridors, pausing at the ends. */
export const WORKER_ROUTES: readonly Route[] = [
  { pts: [[-59.5, 6], [-59.5, 30]], stops: [{ at: [-59.5, 6], wait: 5 }, { at: [-59.5, 30], wait: 5 }] }, // rig crew: along the east edge of the rig pad
  { pts: [[-59.5, 30], [-59.5, 6]], stops: [{ at: [-59.5, 30], wait: 6 }, { at: [-59.5, 6], wait: 4 }] }, // second rig hand, the other way round
  { pts: [[-80, -115], [-80, -65], [-80, -15]], stops: [{ at: [-80, -115], wait: 8 }, { at: [-80, -65], wait: 8 }, { at: [-80, -15], wait: 8 }] }, // well-field inspector (between the pad columns)
  { pts: [[30, 38], [80, 38], [132, 38]], stops: [{ at: [30, 38], wait: 6 }, { at: [80, 38], wait: 8 }, { at: [132, 38], wait: 6 }] }, // processing operator (south of the equipment)
  { pts: [[112, -16], [138, -16]], stops: [{ at: [112, -16], wait: 5 }, { at: [138, -16], wait: 5 }] }, // air cooler round
  { pts: [[74, -132], [74, -84]], stops: [{ at: [74, -132], wait: 6 }, { at: [74, -84], wait: 6 }] }, // tank farm walk (east of the dike)
  { pts: [[28, 106], [-83.5, 106], [-83.5, 120]], stops: [{ at: [28, 106], wait: 10 }, { at: [-83.5, 120], wait: 20 }] }, // from the car park to the office door
];
export const GUARD = { x: -9, z: 152 };

/** Round the corners of a polyline with quadratic curves of radius r (clamped to half of the shorter side). */
export function roundPath(pts: Pt[], r: number): Pt[] {
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, az] = pts[i - 1], [px, pz] = pts[i], [bx, bz] = pts[i + 1];
    const la = Math.hypot(px - ax, pz - az), lb = Math.hypot(bx - px, bz - pz);
    const rr = Math.min(r, la / 2, lb / 2);
    const p0: Pt = [px + ((ax - px) / la) * rr, pz + ((az - pz) / la) * rr], p1: Pt = [px + ((bx - px) / lb) * rr, pz + ((bz - pz) / lb) * rr];
    out.push(p0);
    for (const t of [0.25, 0.5, 0.75]) out.push([(1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * px + t * t * p1[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * pz + t * t * p1[1]]);
    out.push(p1);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** A route made into a timeline: travel at `speed`, wait at the stops, then be away for `away` seconds (hidden). */
export class Mover {
  readonly path: Pt[];
  readonly cum: number[] = [0];
  readonly length: number;
  private readonly segs: { t0: number; t1: number; d0: number; d1: number }[] = [];
  readonly cycle: number;
  constructor(route: Route, readonly speed: number, away: number, corner: number, private readonly offset = 0) {
    this.path = corner > 0 ? roundPath(route.pts, corner) : route.pts;
    for (let i = 1; i < this.path.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(this.path[i][0] - this.path[i - 1][0], this.path[i][1] - this.path[i - 1][1]));
    this.length = this.cum[this.cum.length - 1];
    const stops = route.stops.map((s) => {
      let best = 0, bd = 1e9;
      this.path.forEach((p, i) => { const d = Math.hypot(p[0] - s.at[0], p[1] - s.at[1]); if (d < bd) { bd = d; best = i; } });
      return { d: this.cum[best], wait: s.wait };
    }).sort((a, b) => a.d - b.d);
    let t = 0, d = 0;
    for (const s of stops) {
      const t1 = t + (s.d - d) / speed;
      this.segs.push({ t0: t, t1, d0: d, d1: s.d });
      this.segs.push({ t0: t1, t1: t1 + s.wait, d0: s.d, d1: s.d });
      t = t1 + s.wait; d = s.d;
    }
    const tEnd = t + (this.length - d) / speed;
    this.segs.push({ t0: t, t1: tEnd, d0: d, d1: this.length });
    this.cycle = tEnd + away;
  }
  /** Distance along the path at time t, or -1 while away. */
  distanceAt(t: number): number {
    const tt = (((t + this.offset) % this.cycle) + this.cycle) % this.cycle;
    for (const s of this.segs) if (tt >= s.t0 && tt < s.t1) return s.t1 === s.t0 ? s.d0 : s.d0 + ((s.d1 - s.d0) * (tt - s.t0)) / (s.t1 - s.t0);
    return -1;
  }
  moving(t: number): boolean {
    const tt = (((t + this.offset) % this.cycle) + this.cycle) % this.cycle;
    for (const s of this.segs) if (tt >= s.t0 && tt < s.t1) return s.d1 !== s.d0;
    return false;
  }
  pointAt(d: number): { x: number; z: number; dx: number; dz: number } {
    const dd = Math.max(0, Math.min(this.length, d));
    let i = 1;
    while (i < this.cum.length - 1 && this.cum[i] < dd) i++;
    const [ax, az] = this.path[i - 1], [bx, bz] = this.path[i];
    const L = this.cum[i] - this.cum[i - 1] || 1, u = (dd - this.cum[i - 1]) / L;
    return { x: ax + (bx - ax) * u, z: az + (bz - az) * u, dx: (bx - ax) / L, dz: (bz - az) / L };
  }
}

function wheels(g: THREE.Object3D, m: Mats, r: number, xs: number[], z: number, y: number): void {
  for (const x of xs) for (const s of [-1, 1]) cylH(g, r, 0.45, m.motor, x, y, s * z, 'z', 12);
}
/** Condensate tanker, ~10 m long, front towards +x. */
export function buildTanker(m: Mats): THREE.Group {
  const g = new THREE.Group();
  box(g, 9.8, 0.5, 2.3, m.concreteDark, 0, 0.6, 0);
  box(g, 2.3, 2.1, 2.4, m.red, 3.9, 0.9, 0);
  box(g, 0.1, 0.9, 2.1, m.glass, 5.07, 1.9, 0);
  cylH(g, 1.15, 6.4, m.white, -1.1, 2.15, 0, 'x', 20);
  cyl(g, 0.4, 0.3, m.steel, -1.1, 3.25, 0, 10);
  box(g, 0.2, 0.9, 2.4, m.yellow, -4.9, 0.6, 0);
  wheels(g, m, 0.55, [3.6, -0.9, -2.5, -4.1], 1.15, 0.55);
  return g;
}
export function buildPickup(m: Mats): THREE.Group {
  const g = new THREE.Group();
  box(g, 5.0, 0.8, 1.9, m.white, 0, 0.45, 0);
  box(g, 2.0, 0.8, 1.7, m.white, 0.7, 1.25, 0);
  box(g, 0.1, 0.55, 1.5, m.glass, 1.7, 1.35, 0);
  box(g, 2.0, 0.35, 1.7, m.yellow, -1.5, 1.25, 0);
  wheels(g, m, 0.4, [1.6, -1.6], 0.95, 0.4);
  return g;
}

interface Walker { root: THREE.Group; legL: THREE.Group; legR: THREE.Group; armL: THREE.Group; armR: THREE.Group }
export function buildWorker(skin: THREE.Material, trousers: THREE.Material, vest: THREE.Material, hat: THREE.Material): Walker {
  const root = new THREE.Group();
  const limb = (parent: THREE.Object3D, x: number, y: number, w: number, h: number, mat: THREE.Material): THREE.Group => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, 0);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat); b.position.y = -h / 2;
    pivot.add(b); parent.add(pivot); return pivot;
  };
  const legL = limb(root, -0.13, 0.85, 0.2, 0.85, trousers), legR = limb(root, 0.13, 0.85, 0.2, 0.85, trousers);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.65, 0.28), vest); torso.position.y = 1.175; root.add(torso);
  const armL = limb(root, -0.32, 1.46, 0.12, 0.6, vest), armR = limb(root, 0.32, 1.46, 0.12, 0.6, vest);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), skin); head.position.y = 1.62; root.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), hat); cap.position.y = 1.66; root.add(cap);
  root.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = false; } });
  return { root, legL, legR, armL, armR };
}

export function buildActivity(g: THREE.Object3D, m: Mats, anim: AnimSet, groundY: (lx: number, lz: number) => number): void {
  const place = (obj: THREE.Object3D, mv: Mover, t: number, lenAhead: number): void => {
    const d = mv.distanceAt(t);
    if (d < 0) { obj.visible = false; return; }
    obj.visible = true;
    const p = mv.pointAt(d), q = mv.pointAt(Math.min(mv.length, d + lenAhead)), r = mv.pointAt(Math.max(0, d - lenAhead));
    const ground = (x: number, z: number): number => (z > 166 ? groundY(x, z) : 0);
    const y = ground(p.x, p.z);
    obj.position.set(p.x, y, p.z);
    const yaw = Math.atan2(-(q.z - r.z), q.x - r.x);
    obj.rotation.order = 'YZX';
    obj.rotation.y = yaw;
    obj.rotation.z = Math.atan2(ground(q.x, q.z) - ground(r.x, r.z), Math.hypot(q.x - r.x, q.z - r.z) || 1);
  };
  const tanker = buildTanker(m), pickup = buildPickup(m);
  g.add(tanker, pickup);
  tanker.visible = pickup.visible = false;
  const tm = new Mover(TANKER_ROUTE, 6, 40, 5, 0), pm = new Mover(PICKUP_ROUTE, 6, 55, 4, 31);
  every(anim, (t) => { place(tanker, tm, t, 3); place(pickup, pm, t, 2.5); });

  const skin = new THREE.MeshStandardMaterial({ color: 0xc68a5a, roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a3b55, roughness: 0.9 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.8 });
  const lime = new THREE.MeshStandardMaterial({ color: 0xc8e21a, roughness: 0.8 });
  const hatW = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 });
  const hatY = new THREE.MeshStandardMaterial({ color: 0xffd21a, roughness: 0.6 });
  anim.disposables.push(skin, dark, orange, lime, hatW, hatY);
  const walkers: { w: Walker; mv: Mover }[] = WORKER_ROUTES.map((r, i) => {
    const out = r.pts, back = r.pts.slice(0, -1).reverse();
    const w = buildWorker(skin, dark, i % 2 ? lime : orange, i % 3 ? hatW : hatY);
    g.add(w.root);
    return { w, mv: new Mover({ pts: [...out, ...back], stops: r.stops }, 1.3, 0, 0, i * 7) };
  });
  every(anim, (t) => {
    for (const { w, mv } of walkers) {
      const d = mv.distanceAt(t);
      const p = mv.pointAt(d < 0 ? 0 : d);
      w.root.position.set(p.x, 0, p.z);
      const moving = mv.moving(t);
      if (moving) w.root.rotation.y = Math.atan2(p.dx, p.dz); // face the walking direction (the model looks to +z)
      const sw = moving ? Math.sin(d * 2.4) * 0.6 : 0;
      w.legL.rotation.x = sw; w.legR.rotation.x = -sw; w.armL.rotation.x = -sw * 0.8; w.armR.rotation.x = sw * 0.8;
      w.root.position.y = moving ? 0.03 * Math.abs(Math.sin(d * 2.4)) : 0;
    }
  });
  const guard = buildWorker(skin, dark, lime, hatW);
  guard.root.position.set(GUARD.x, 0, GUARD.z);
  guard.root.rotation.y = Math.PI * 0.5; // looks at the road
  g.add(guard.root);
  every(anim, (t) => { guard.armR.rotation.z = -0.15 - 0.1 * Math.sin(t * 0.8); });
}
