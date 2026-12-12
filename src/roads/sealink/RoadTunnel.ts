// STEP 5+7 (EV upgrade): ROAD TUNNELS of the sea links (RoadNetwork.tunnels). One wide single tube (4 lanes + walkways), horseshoe section:
// vertical walls to `wallH`, an elliptic vault to `crown`. Pure geometry (no three.js), shared by
//   RingStructureLayer  - the lining + portals that are DRAWN, and the triangle soup the cars / people collide with (RingStructurePhysics),
//   TunnelHoles         - the hole in the drawn terrain and in the terrain collider (so the hill does not close the mouth).
import type { RoadNetwork } from '../RoadNetwork';
import type { RoadSpec } from '../RoadTypes';
import type { HoleBox } from '../../rail/RailTunnel';
import type { MeshData, Rgb } from '../ring/RingBridgeGeometry';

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
  lampEvery: 3,
} as const;

const C = {
  wall: [0.78, 0.77, 0.73] as Rgb,
  band: [0.86, 0.6, 0.12] as Rgb, // orange-white safety band at the wall foot
  walk: [0.55, 0.55, 0.53] as Rgb,
  portal: [0.6, 0.59, 0.56] as Rgb,
  lamp: [1.0, 0.95, 0.75] as Rgb,
  sign: [0.1, 0.45, 0.2] as Rgb,
};

const halfIn = (r: RoadSpec): number => r.halfWidth + RT.walk;

/** Inner section (u, v) from the right floor corner over the vault to the left floor corner. */
function section(W: number): [number, number][] {
  const out: [number, number][] = [[W, 0], [W, RT.wallH]];
  for (let i = 1; i < RT.arcN; i++) {
    const a = (Math.PI * i) / RT.arcN;
    out.push([W * Math.cos(a), RT.wallH + (RT.crown - RT.wallH) * Math.sin(a)]);
  }
  out.push([-W, RT.wallH], [-W, 0]);
  return out;
}

/** Hole boxes of every road tunnel (terrain mesh + terrain collider). */
export function roadTunnelHoles(roads: RoadNetwork): HoleBox[] {
  const out: HoleBox[] = [];
  for (const t of roads.tunnels) {
    const r = roads.roads[t.roadId];
    const W = halfIn(r) + RT.lining;
    for (let k = t.i0; k < t.i1; k++) {
      const ax = r.xs[k], az = r.zs[k], bx = r.xs[k + 1], bz = r.zs[k + 1];
      const dl = Math.hypot(bx - ax, bz - az) || 1;
      out.push({
        x: (ax + bx) / 2, z: (az + bz) / 2, dx: (bx - ax) / dl, dz: (bz - az) / dl, hl: dl / 2 + 0.2,
        hw: W + 0.4,
        yLo: Math.min(r.ys[k], r.ys[k + 1]) - 2.5,
        yHi: Math.max(r.ys[k], r.ys[k + 1]) + RT.crown + RT.lining + 0.5,
      });
    }
  }
  return out;
}

/** The lining of every road tunnel, in pieces of RT.piece points (render triangles + a collision-only floor). */
export type TunnelMesh = MeshData & { glow: number[] };

export function roadTunnelMeshes(roads: RoadNetwork): TunnelMesh[] {
  const out: TunnelMesh[] = [];
  for (const t of roads.tunnels) {
    const r = roads.roads[t.roadId];
    const W = halfIn(r);
    const sec = section(W);
    for (let a = t.i0; a < t.i1; a += RT.piece) {
      const b = Math.min(t.i1, a + RT.piece);
      const d: TunnelMesh = { glow: [], positions: [], colors: [], indices: [], collider: { positions: [], indices: [] } };
      const vert = (x: number, y: number, z: number, c: Rgb, glow = 0): number => { const n = d.positions.length / 3; d.glow.push(glow); d.positions.push(x, y, z); d.colors.push(c[0], c[1], c[2]); return n; };
      const quad = (p: number, q: number, s: number, u: number): void => { d.indices.push(p, q, s, p, s, u); };
      const at = (k: number, u: number, v: number): [number, number, number] => [r.xs[k] + r.nx[k] * u, r.ys[k] + v, r.zs[k] + r.nz[k] * u];
      // inner surface (seen from inside): one ring per road point
      const rings: number[][] = [];
      for (let k = a; k <= b; k++) rings.push(sec.map(([u, v], q) => vert(...at(k, u, v), q === 0 || q === sec.length - 1 ? C.band : C.wall, (k - t.i0) % RT.lampEvery === 0 ? 0.62 : 0.4)));
      for (let k = 0; k + 1 < rings.length; k++) for (let q = 0; q + 1 < sec.length; q++) quad(rings[k][q], rings[k + 1][q], rings[k + 1][q + 1], rings[k][q + 1]);
      // outer shell (concrete): seen where the cover is thin and the terrain is opened over the tube (cut & cover look)
      const outerSec = sec.map(([u, v]): [number, number] => [u * ((W + RT.lining) / W), v === 0 ? -0.6 : v + RT.lining]);
      const orings: number[][] = [];
      for (let k = a; k <= b; k++) orings.push(outerSec.map(([u, v]) => vert(...at(k, u, v), C.portal)));
      for (let k = 0; k + 1 < orings.length; k++) for (let q = 0; q + 1 < outerSec.length; q++) quad(orings[k][q], orings[k][q + 1], orings[k + 1][q + 1], orings[k + 1][q]);
      // walkways (raised 0.25 m) on both sides
      for (const sd of [-1, 1]) {
        const wr: number[][] = [];
        for (let k = a; k <= b; k++) wr.push([vert(...at(k, sd * r.halfWidth, 0.25), C.walk, 0.4), vert(...at(k, sd * W, 0.25), C.walk, 0.4), vert(...at(k, sd * r.halfWidth, 0.0), C.walk, 0.4)]);
        for (let k = 0; k + 1 < wr.length; k++) { quad(wr[k][0], wr[k + 1][0], wr[k + 1][1], wr[k][1]); quad(wr[k][2], wr[k + 1][2], wr[k + 1][0], wr[k][0]); }
      }
      // lamps: a light strip at the vault springing, every RT.lampEvery points, both sides
      for (let k = a; k <= b; k += RT.lampEvery) {
        if (k + 1 > r.xs.length - 1) break;
        for (const sd of [-1, 1]) {
          const p0 = at(k, sd * (W - 0.05), RT.wallH + 0.2), p1 = at(k + 1, sd * (W - 0.05), RT.wallH + 0.2);
          const m = [(p0[0] + p1[0]) / 2, p0[1], (p0[2] + p1[2]) / 2];
          const dx = (p1[0] - p0[0]) * 0.3, dz = (p1[2] - p0[2]) * 0.3;
          const v0 = vert(m[0] - dx, m[1], m[2] - dz, C.lamp, 2.2), v1 = vert(m[0] + dx, m[1], m[2] + dz, C.lamp, 2.2), v2 = vert(m[0] + dx, m[1] + 0.35, m[2] + dz, C.lamp, 2.2), v3 = vert(m[0] - dx, m[1] + 0.35, m[2] - dz, C.lamp, 2.2);
          quad(v0, v1, v2, v3); quad(v3, v2, v1, v0);
        }
      }
      // portals: head wall round the mouth (both open ends of the tunnel)
      for (const k of [a === t.i0 ? t.i0 : -1, b === t.i1 ? t.i1 : -1]) {
        if (k < 0) continue;
        const Wo = W + RT.lining + RT.portalWing, top = RT.crown + RT.lining + RT.portalTop;
        const ring = sec.map(([u, v]) => vert(...at(k, u * 1.0, v), C.portal));
        const outer: [number, number][] = [[W + RT.lining + RT.portalWing, -1.5], [Wo, top]];
        for (let i = 1; i < RT.arcN; i++) outer.push([Wo * Math.cos((Math.PI * i) / RT.arcN), top]);
        outer.push([-Wo, top], [-Wo, -1.5]);
        const oring = outer.map(([u, v]) => vert(...at(k, u, v), C.portal));
        for (let q = 0; q + 1 < sec.length; q++) { quad(ring[q], ring[q + 1], oring[q + 1], oring[q]); quad(oring[q], oring[q + 1], ring[q + 1], ring[q]); }
        // green name board over the mouth
        const s0 = at(k, -4, RT.crown + 1.0), s1 = at(k, 4, RT.crown + 1.0);
        const b0 = vert(s0[0], s0[1], s0[2], C.sign), b1 = vert(s1[0], s1[1], s1[2], C.sign), b2 = vert(s1[0], s1[1] + 1.6, s1[2], C.sign), b3 = vert(s0[0], s0[1] + 1.6, s0[2], C.sign);
        quad(b0, b1, b2, b3); quad(b3, b2, b1, b0);
      }
      // collision: the floor (top 5 mm under the road surface) over the full inside width
      const col = d.collider!;
      for (let k = a; k <= b; k++) {
        const n0 = col.positions.length / 3;
        col.positions.push(...at(k, -W, -0.005), ...at(k, W, -0.005));
        if (k > a) col.indices.push(n0 - 2, n0 + 1, n0 - 1, n0 - 2, n0, n0 + 1);
      }
      out.push(d);
    }
  }
  return out;
}

/** Soft lamp light on the asphalt: an additive sheet just above the road, brighter under each lamp. Drawn only, no collision. */
export function roadTunnelLightPools(roads: RoadNetwork): { positions: number[]; colors: number[]; indices: number[] }[] {
  return roads.tunnels.map((t) => {
    const r = roads.roads[t.roadId];
    const d = { positions: [] as number[], colors: [] as number[], indices: [] as number[] };
    const cross = [-1, -0.55, 0, 0.55, 1];
    for (let k = t.i0; k <= t.i1; k++) {
      const lamp = (k - t.i0) % RT.lampEvery === 0 ? 1 : 0.45;
      for (const c of cross) {
        const u = c * r.halfWidth, b = lamp * (0.09 + 0.07 * Math.abs(c));
        d.positions.push(r.xs[k] + r.nx[k] * u, r.ys[k] + 0.07, r.zs[k] + r.nz[k] * u);
        d.colors.push(b, b * 0.93, b * 0.72);
      }
      if (k === t.i0) continue;
      const n = d.positions.length / 3 - cross.length;
      for (let c = 0; c + 1 < cross.length; c++) d.indices.push(n - 5 + c, n + c, n + c + 1, n - 5 + c, n + c + 1, n - 5 + c + 1);
    }
    return d;
  });
}
