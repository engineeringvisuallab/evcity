// 2026-12-12 TUNNEL FIX: GROUND PATCH round the road tunnels. The terrain hole removes WHOLE 3.9 m triangles, so it also took away ground outside the tube
// (sky showed through, people fell in). Every removed triangle is rebuilt here in small pieces, except the pieces inside the tube / the open mouth.
import { Config } from '../../core/Config';
import { chunkOriginX, chunkOriginZ } from '../../world/WorldGrid';
import { TunnelHoles, triangleInHole } from '../../rail/RailTunnel';
import type { TerrainGenerator } from '../../terrain/TerrainGenerator';
import type { MeshData } from '../ring/RingBridgeGeometry';
import { RT, roadTunnelHoles, tunnelWidths } from './RoadTunnel';
import { planTunnelBays } from './TunnelBays';

/** Pieces per triangle edge (3.9 m / 5 = 0.8 m). */
const SUB = 5;
/** Size of one patch mesh (m), so that the near-player collider switch works. */
const TILE = 128;

export function roadTunnelGround(gen: TerrainGenerator): MeshData[] {
  const roads = gen.roads;
  const boxes = roadTunnelHoles(roads);
  if (boxes.length === 0) return [];
  const holes = new TunnelHoles(gen.rail, boxes); // rail boxes too: a triangle cut for a railway tunnel stays cut
  const railOnly = new TunnelHoles(gen.rail);
  const step = Config.world.chunkSize / Config.lod.vertsPerSide[0];
  const x0 = chunkOriginX(0), z0 = chunkOriginZ(0);
  const sc = gen.makeSample();
  const heights = new Map<string, number>();
  const h = (i: number, j: number): number => {
    const key = `${i},${j}`;
    let v = heights.get(key);
    if (v === undefined) { gen.sample(x0 + i * step, z0 + j * step, sc); heights.set(key, (v = sc.h)); }
    return v;
  };

  // one entry per road segment of the tunnels, in the same order as `boxes`
  const segs: { x: number; z: number; dx: number; dz: number; hl: number; ya: number; yb: number; W: number }[] = [];
  const bays = planTunnelBays(roads);
  for (const t of roads.tunnels) {
    const r = roads.roads[t.roadId];
    for (let k = t.i0; k < t.i1; k++) {
      const dx = r.xs[k + 1] - r.xs[k], dz = r.zs[k + 1] - r.zs[k];
      const l = Math.hypot(dx, dz) || 1;
      const A = tunnelWidths(bays, r, t.roadId, k), B = tunnelWidths(bays, r, t.roadId, k + 1);
      const wp = Math.max(A[0], B[0]), wm = Math.max(A[1], B[1]), c = (wp - wm) / 2;
      segs.push({ x: r.xs[k] + dx / 2 + r.nx[k] * c, z: r.zs[k] + dz / 2 + r.nz[k] * c, dx: dx / l, dz: dz / l, hl: l / 2, ya: r.ys[k], yb: r.ys[k + 1], W: (wp + wm) / 2 });
    }
  }
  const segCells = new Map<string, number[]>();
  segs.forEach((s, id) => {
    const reach = s.hl + s.W + 12;
    for (let cz = Math.floor((s.z - reach) / 64); cz <= Math.floor((s.z + reach) / 64); cz++) {
      for (let cx = Math.floor((s.x - reach) / 64); cx <= Math.floor((s.x + reach) / 64); cx++) {
        const key = `${cx},${cz}`;
        const l = segCells.get(key);
        if (l) l.push(id); else segCells.set(key, [id]);
      }
    }
  });
  const blocked = (x: number, y: number, z: number): boolean => {
    for (const id of segCells.get(`${Math.floor(x / 64)},${Math.floor(z / 64)}`) ?? []) {
      const s = segs[id];
      const rx = x - s.x, rz = z - s.z;
      const u = rx * s.dx + rz * s.dz;
      const w = Math.abs(-rx * s.dz + rz * s.dx);
      const road = s.ya + (s.yb - s.ya) * Math.min(1, Math.max(0, (u + s.hl) / (2 * s.hl)));
      if (Math.abs(u) <= s.hl + 0.2 && w < s.W + RT.lining * 0.6 && y > road - 2.5 && y < road + RT.crown + RT.lining) return true;
      if (Math.abs(u) <= s.hl + 8 && w < s.W && y > road + 0.6 && y < road + RT.crown) return true; // open mouth: nothing across the road
    }
    return false;
  };

  const tiles = new Map<string, MeshData>();
  const done = new Set<string>();
  const patch = (a: number[], b: number[], c: number[]): void => {
    const near = holes.near(Math.min(a[0], b[0], c[0]), Math.min(a[2], b[2], c[2]), Math.max(a[0], b[0], c[0]), Math.max(a[2], b[2], c[2]));
    if (!triangleInHole(near, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2])) return; // the terrain still has this triangle
    const rail = railOnly.near(Math.min(a[0], b[0], c[0]), Math.min(a[2], b[2], c[2]), Math.max(a[0], b[0], c[0]), Math.max(a[2], b[2], c[2]));
    if (triangleInHole(rail, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2])) return;
    const key = `${Math.floor(a[0] / TILE)},${Math.floor(a[2] / TILE)}`;
    let d = tiles.get(key);
    if (!d) tiles.set(key, (d = { positions: [], colors: [], indices: [] }));
    const rise = Math.max(a[1], b[1], c[1]) - Math.min(a[1], b[1], c[1]);
    const col = rise > step * 0.8 ? [0.2, 0.18, 0.15] : [0.15, 0.13, 0.06]; // rock on steep faces, else earth
    const at = (p: number, q: number): number[] => [0, 1, 2].map((n) => a[n] + ((b[n] - a[n]) * p) / SUB + ((c[n] - a[n]) * q) / SUB);
    const tri = (p: number[], q: number[], s: number[]): void => {
      if (blocked((p[0] + q[0] + s[0]) / 3, (p[1] + q[1] + s[1]) / 3, (p[2] + q[2] + s[2]) / 3)) return;
      const n = d!.positions.length / 3;
      d!.positions.push(...p, ...q, ...s);
      for (let v = 0; v < 3; v++) d!.colors.push(col[0], col[1], col[2]);
      d!.indices.push(n, n + 1, n + 2);
    };
    for (let p = 0; p < SUB; p++) {
      for (let q = 0; p + q < SUB; q++) {
        tri(at(p, q), at(p, q + 1), at(p + 1, q));
        if (p + q < SUB - 1) tri(at(p + 1, q), at(p, q + 1), at(p + 1, q + 1));
      }
    }
  };
  for (const box of boxes) {
    const reach = Math.hypot(box.hl, box.hw);
    for (let j = Math.floor((box.z - reach - z0) / step); j <= Math.floor((box.z + reach - z0) / step); j++) {
      for (let i = Math.floor((box.x - reach - x0) / step); i <= Math.floor((box.x + reach - x0) / step); i++) {
        const key = `${i},${j}`;
        if (done.has(key)) continue;
        done.add(key);
        const x = x0 + i * step, z = z0 + j * step;
        const a = [x, h(i, j), z], b = [x, h(i, j + 1), z + step], c = [x + step, h(i + 1, j), z], e = [x + step, h(i + 1, j + 1), z + step];
        patch(a, b, c);
        patch(c, b, e);
      }
    }
  }
  return [...tiles.values()].filter((d) => d.indices.length > 0);
}
