// STEP 5+7 (EV upgrade): ROAD TUNNELS of the sea links (RoadNetwork.tunnels). One wide single tube (4 lanes + walkways), horseshoe section:
// vertical walls to `wallH`, an elliptic vault to `crown`. Pure geometry (no three.js), shared by
//   RingStructureLayer  - the lining + portals that are DRAWN, and the triangle soup the cars / people collide with (RingStructurePhysics),
//   TunnelHoles         - the hole in the drawn terrain and in the terrain collider (so the hill does not close the mouth).
import type { RoadNetwork } from '../RoadNetwork';
import type { RoadSpec } from '../RoadTypes';
import type { HoleBox } from '../../rail/RailTunnel';
import type { MeshData, Rgb } from '../ring/RingBridgeGeometry';
import { BAY, bayExtra, planTunnelBays, type TunnelBay } from './TunnelBays';

export const RT = {
  /** Walkway beyond the paved edge (m). */
  walk: 1.4,
  wallH: 5.2,
  crown: 8.6,
  lining: 0.8,
  /** Points per mesh / collider piece. */
  piece: 20,
  arcN: 10,
  portalWing: 10,
  portalTop: 7,
} as const;

const C = {
  wall: [0.2, 0.2, 0.19] as Rgb,
  band: [0.6, 0.3, 0.03] as Rgb, // narrow safety stripe at the wall foot
  walk: [0.16, 0.16, 0.15] as Rgb,
  portal: [0.6, 0.59, 0.56] as Rgb, // outside (sun lit)
  lamp: [0.95, 0.88, 0.7] as Rgb,
  frame: [0.03, 0.03, 0.035] as Rgb,
  sign: [0.1, 0.45, 0.2] as Rgb,
  bayFuel: [0.11, 0.075, 0.03] as Rgb,
  bayCharge: [0.025, 0.06, 0.11] as Rgb,
  pump: [0.55, 0.03, 0.02] as Rgb,
  charger: [0.02, 0.18, 0.6] as Rgb,
};

const halfIn = (r: RoadSpec): number => r.halfWidth + RT.walk;

/** Inner section (u, v): right floor corner, over the vault, left floor corner. wp / wm = half widths of the two sides (a lay-by is wider). */
function section(wp: number, wm: number): [number, number][] {
  const c = (wp - wm) / 2, h = (wp + wm) / 2;
  const out: [number, number][] = [[wp, 0], [wp, RT.wallH]];
  for (let i = 1; i < RT.arcN; i++) {
    const a = (Math.PI * i) / RT.arcN;
    out.push([c + h * Math.cos(a), RT.wallH + (RT.crown - RT.wallH) * Math.sin(a)]);
  }
  out.push([-wm, RT.wallH], [-wm, 0]);
  return out;
}

/** Inner half widths of both sides at road point k. */
export function tunnelWidths(bays: readonly TunnelBay[], r: RoadSpec, roadId: number, k: number): [number, number] {
  return [halfIn(r) + bayExtra(bays, roadId, k, 1), halfIn(r) + bayExtra(bays, roadId, k, -1)];
}

/** Hole boxes of every road tunnel (terrain mesh + terrain collider). */
export function roadTunnelHoles(roads: RoadNetwork): HoleBox[] {
  const out: HoleBox[] = [];
  const bays = planTunnelBays(roads);
  for (const t of roads.tunnels) {
    const r = roads.roads[t.roadId];
    for (let k = t.i0; k < t.i1; k++) {
      const ax = r.xs[k], az = r.zs[k], bx = r.xs[k + 1], bz = r.zs[k + 1];
      const dl = Math.hypot(bx - ax, bz - az) || 1;
      const A = tunnelWidths(bays, r, t.roadId, k), B = tunnelWidths(bays, r, t.roadId, k + 1);
      const wp = Math.max(A[0], B[0]), wm = Math.max(A[1], B[1]), c = (wp - wm) / 2;
      out.push({
        x: (ax + bx) / 2 + r.nx[k] * c, z: (az + bz) / 2 + r.nz[k] * c, dx: (bx - ax) / dl, dz: (bz - az) / dl, hl: dl / 2 + 0.2,
        hw: (wp + wm) / 2 + RT.lining + 0.4,
        yLo: Math.min(r.ys[k], r.ys[k + 1]) - 2.5,
        yHi: Math.max(r.ys[k], r.ys[k + 1]) + RT.crown + RT.lining + 0.5,
      });
    }
  }
  return out;
}

/** `indices` = inside (unlit, its own light), `exterior` = shell and portals (sun lit). */
export type TunnelMesh = MeshData & { exterior: number[] };

/** The lining of every road tunnel, in pieces of RT.piece points (render triangles + a collision-only floor). */
export function roadTunnelMeshes(roads: RoadNetwork): TunnelMesh[] {
  const out: TunnelMesh[] = [];
  const bays = planTunnelBays(roads);
  for (const t of roads.tunnels) {
    const r = roads.roads[t.roadId];
    for (let a = t.i0; a < t.i1; a += RT.piece) {
      const b = Math.min(t.i1, a + RT.piece);
      const d: TunnelMesh = { exterior: [], positions: [], colors: [], indices: [], collider: { positions: [], indices: [] } };
      const vert = (x: number, y: number, z: number, c: Rgb): number => { const n = d.positions.length / 3; d.positions.push(x, y, z); d.colors.push(c[0], c[1], c[2]); return n; };
      const quad = (p: number, q: number, s: number, u: number, to: number[] = d.indices): void => { to.push(p, q, s, p, s, u); };
      const at = (k: number, u: number, v: number): [number, number, number] => [r.xs[k] + r.nx[k] * u, r.ys[k] + v, r.zs[k] + r.nz[k] * u];
      const W = (k: number): [number, number] => tunnelWidths(bays, r, t.roadId, k);
      /** A strip along the road: (u0, v0) -> (u1, v1), from point a to b. */
      const strip = (from: number, to: number, f: (k: number) => [number, number, number, number], c: Rgb): void => {
        let prev: [number, number] | null = null;
        for (let k = from; k <= to; k++) {
          const [u0, v0, u1, v1] = f(k);
          const cur: [number, number] = [vert(...at(k, u0, v0), c), vert(...at(k, u1, v1), c)];
          if (prev) quad(prev[0], cur[0], cur[1], prev[1]);
          prev = cur;
        }
      };
      // inner surface
      const rings: number[][] = [];
      for (let k = a; k <= b; k++) rings.push(section(...W(k)).map(([u, v]) => vert(...at(k, u, v), C.wall)));
      for (let k = 0; k + 1 < rings.length; k++) for (let q = 0; q + 1 < rings[k].length; q++) quad(rings[k][q], rings[k + 1][q], rings[k + 1][q + 1], rings[k][q + 1]);
      // outer shell (concrete): seen where the cover is thin and the terrain is opened over the tube
      const orings: number[][] = [];
      for (let k = a; k <= b; k++) {
        const [wp, wm] = W(k);
        orings.push(section(wp + RT.lining, wm + RT.lining).map(([u, v]) => vert(...at(k, u, v === 0 ? -0.6 : v + RT.lining), C.portal)));
      }
      for (let k = 0; k + 1 < orings.length; k++) for (let q = 0; q + 1 < orings[k].length; q++) quad(orings[k][q], orings[k][q + 1], orings[k + 1][q + 1], orings[k + 1][q], d.exterior);
      for (const sd of [1, -1] as const) {
        const w = (k: number): number => W(k)[sd === 1 ? 0 : 1];
        strip(a, b, (k) => [sd * (w(k) - 0.03), 0.3, sd * (w(k) - 0.03), 0.7], C.band);
        strip(a, b, (k) => [sd * (w(k) - RT.walk), 0.25, sd * w(k), 0.25], C.walk);
        strip(a, b, (k) => [sd * (w(k) - RT.walk), 0, sd * (w(k) - RT.walk), 0.25], C.walk);
        // paved lay-by between the road and its walkway
        const bay = bays.find((x) => x.roadId === t.roadId && x.side === sd);
        if (bay) {
          const paved = (k: number): number => Math.max(r.halfWidth, w(k) - RT.walk);
          strip(a, b, (k) => [sd * r.halfWidth, 0.05, sd * paved(k), 0.05], bay.kind === 'fuel' ? C.bayFuel : C.bayCharge);
        }
      }
      // wall lights: a dark frame with a bright panel, one per road segment on both walls
      for (let k = a; k < b; k++) {
        for (const sd of [1, -1] as const) {
          const i = sd === 1 ? 0 : 1, w0 = W(k)[i], w1 = W(k + 1)[i];
          const panel = (f0: number, f1: number, y0: number, y1: number, inset: number, c: Rgb): void => {
            const p = (f: number, y: number): number => {
              const A = at(k, sd * (w0 - inset), y), B = at(k + 1, sd * (w1 - inset), y);
              return vert(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f, c);
            };
            quad(p(f0, y0), p(f1, y0), p(f1, y1), p(f0, y1));
          };
          panel(0.3, 0.7, 2.9, 3.5, 0.06, C.frame);
          panel(0.33, 0.67, 3.0, 3.4, 0.12, C.lamp);
        }
      }
      // fuel pumps / chargers on the lay-by, near the wall (they are solid)
      for (const bay of bays) {
        if (bay.roadId !== t.roadId) continue;
        const u = bay.side * (halfIn(r) + BAY.extra - RT.walk - 1.3);
        for (const off of [-2, 0, 2]) {
          const k = bay.k + off;
          if (k < a || k >= b) continue;
          const fuel = bay.kind === 'fuel';
          const col = fuel ? C.pump : C.charger;
          const hx = fuel ? 0.35 : 0.22, h = fuel ? 1.7 : 1.5, hz = fuel ? 0.55 : 0.3;
          const dx = r.xs[k + 1] - r.xs[k], dz = r.zs[k + 1] - r.zs[k], l = Math.hypot(dx, dz) || 1;
          const box = (su: number, along: number, y: number): [number, number, number] => { const p = at(k, u + su, y); return [p[0] + (dx / l) * along, p[1], p[2] + (dz / l) * along]; };
          const face = (pts: [number, number, number][], shade: number): void => {
            const c: Rgb = [col[0] * shade, col[1] * shade, col[2] * shade];
            const v = pts.map((p) => vert(p[0], p[1], p[2], c));
            quad(v[0], v[1], v[2], v[3]);
          };
          for (const s of [-1, 1]) {
            face([box(s * hx, -hz, 0), box(s * hx, hz, 0), box(s * hx, hz, h), box(s * hx, -hz, h)], 1);
            face([box(-hx, s * hz, 0), box(hx, s * hz, 0), box(hx, s * hz, h), box(-hx, s * hz, h)], 0.65);
          }
          face([box(-hx, -hz, h), box(hx, -hz, h), box(hx, hz, h), box(-hx, hz, h)], 1.4);
        }
      }
      // portals: head wall round the mouth (both open ends). Own vertices and ONE face only (two faces on the same spot flickered).
      for (const k of [a === t.i0 ? t.i0 : -1, b === t.i1 ? t.i1 : -1]) {
        if (k < 0) continue;
        const [wp, wm] = W(k);
        const Wo = wp + RT.lining + RT.portalWing, top = RT.crown + RT.lining + RT.portalTop;
        const ring = section(wp, wm).map(([u, v]) => vert(...at(k, u, v), C.portal));
        const outer: [number, number][] = [[Wo, -1.5], [Wo, top]];
        for (let i = 1; i < RT.arcN; i++) outer.push([Wo * Math.cos((Math.PI * i) / RT.arcN), top]);
        outer.push([-Wo, top], [-Wo, -1.5]);
        const oring = outer.map(([u, v]) => vert(...at(k, u, v), C.portal));
        for (let q = 0; q + 1 < ring.length; q++) quad(ring[q], ring[q + 1], oring[q + 1], oring[q], d.exterior);
        // green name board, 25 cm in front of the head wall
        const j = k === t.i0 ? k + 1 : k - 1;
        const tx = (r.xs[k] - r.xs[j]), tz = (r.zs[k] - r.zs[j]), tl = Math.hypot(tx, tz) || 1;

        const sg = (u: number, v: number): number => { const p = at(k, u, v); return vert(p[0] + (tx / tl) * 0.25, p[1], p[2] + (tz / tl) * 0.25, C.sign); };
        quad(sg(-4, RT.crown + 1.0), sg(4, RT.crown + 1.0), sg(4, RT.crown + 2.6), sg(-4, RT.crown + 2.6), d.exterior);
      }
      // collision: the floor (top 5 mm under the road surface) over the full inside width
      const col = d.collider!;
      for (let k = a; k <= b; k++) {
        const n0 = col.positions.length / 3;
        const [wp, wm] = W(k);
        col.positions.push(...at(k, -wm, -0.005), ...at(k, wp, -0.005));
        if (k > a) col.indices.push(n0 - 2, n0 + 1, n0 - 1, n0 - 2, n0, n0 + 1);
      }
      out.push(d);
    }
  }
  return out;
}

/** Soft light (additive, drawn only): on the asphalt, and a spot on the wall round every wall light. */
export function roadTunnelLightPools(roads: RoadNetwork): { positions: number[]; colors: number[]; indices: number[] }[] {
  const bays = planTunnelBays(roads);
  return roads.tunnels.map((t) => {
    const r = roads.roads[t.roadId];
    const d = { positions: [] as number[], colors: [] as number[], indices: [] as number[] };
    const vert = (x: number, y: number, z: number, b: number): number => { const n = d.positions.length / 3; d.positions.push(x, y, z); d.colors.push(b, b * 0.93, b * 0.72); return n; };
    const cross = [-1, -0.55, 0, 0.55, 1];
    let prev = -1; // first vertex of the previous road cross-section (wall spots are added in between, so it is not simply first - 5)
    for (let k = t.i0; k <= t.i1; k++) {
      const first = d.positions.length / 3;
      for (const c of cross) vert(r.xs[k] + r.nx[k] * c * r.halfWidth, r.ys[k] + 0.07, r.zs[k] + r.nz[k] * c * r.halfWidth, 0.028 + 0.015 * Math.abs(c));
      if (prev >= 0) for (let c = 0; c + 1 < cross.length; c++) d.indices.push(prev + c, first + c, first + c + 1, prev + c, first + c + 1, prev + c + 1);
      prev = first;
      if (k === t.i1) continue;
      for (const sd of [1, -1] as const) {
        const i = sd === 1 ? 0 : 1;
        const u0 = sd * (tunnelWidths(bays, r, t.roadId, k)[i] - 0.09), u1 = sd * (tunnelWidths(bays, r, t.roadId, k + 1)[i] - 0.09);
        const at = (f: number, y: number, b: number): number => {
          const ax = r.xs[k] + r.nx[k] * u0, az = r.zs[k] + r.nz[k] * u0;
          const bx = r.xs[k + 1] + r.nx[k + 1] * u1, bz = r.zs[k + 1] + r.nz[k + 1] * u1;
          return vert(ax + (bx - ax) * f, r.ys[k] + (r.ys[k + 1] - r.ys[k]) * f + y, az + (bz - az) * f, b);
        };
        const centre = at(0.5, 3.2, 0.1);
        const rim = Array.from({ length: 10 }, (_, q) => at(0.5 + 0.34 * Math.cos((q * Math.PI) / 5), 3.2 + 1.0 * Math.sin((q * Math.PI) / 5), 0));
        for (let q = 0; q < 10; q++) d.indices.push(centre, rim[q], rim[(q + 1) % 10]);
      }
    }
    return d;
  });
}
