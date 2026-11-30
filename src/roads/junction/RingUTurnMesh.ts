// RING U-TURN, STEP 5 (2026-11-29): the lane-drop U-turn units of the 8-lane ring M8 as ONE flat decal mesh (vertex colours), absolute world coordinates. PURE maths: no three.js, no Config, no game import except RingUTurnGeometry.
// The ring itself is NOT changed: the ring road mesh, its shader markings and its flush concrete median stay as they are. The decals lie 0.03 m over the road surface (the road ribbon follows the terrain height field, so heightAt + lift is the surface).
// WHAT IT DRAWS per unit: (1) the two MEDIAN OPENINGS as asphalt patches (they cover the flush concrete median, so cars can cross), (2) a SOLID white line on the lane 1 | lane 2 boundary over the decel and accel pockets (lane 1 = turn lane only),
// (3) a DASHED white line over the 91 m approach before each decel pocket, (4) a diagonal white line over each 182.5 m merge taper (lane 1 ends), NOT drawn (honest): arrows, lane text, signs, a line along the U-turn path.
// NOT here: AI cars turning, collision (decals are flat), signs, lamps, removal of the shader's yellow median edge line (it still runs through the opening and the merge taper), terrain, the ring ribbon.
import { RU_L1_IN, RU_L1_OUT, RU_LDECEL, RU_LACCEL, RU_TAPP, RU_TMERGE, RU_XC, ringUTurnUnit } from './RingUTurnGeometry';
import type { V2 } from './RingUTurnGeometry';

export interface RingLike { xs: ArrayLike<number>; ys: ArrayLike<number>; zs: ArrayLike<number>; cum: ArrayLike<number>; nx: ArrayLike<number>; nz: ArrayLike<number>; length: number }
export interface RingUTurnMeshData { positions: number[]; colors: number[]; indices: number[]; stats: { units: number; tris: number; verts: number; opening: number; solid: number; dashed: number; taper: number } }

export const RU_LIFT = 0.03;
const ASPHALT: [number, number, number] = [0.13, 0.13, 0.14];
const WHITE: [number, number, number] = [0.9, 0.9, 0.88];
const LINE_W = 0.15, DASH_ON = 3, DASH_OFF = 9;

function frame(r: RingLike, s: number): { x: number; z: number; nx: number; nz: number } {
  const L = r.length, ss = ((s % L) + L) % L; let lo = 0, hi = r.cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.cum[m] <= ss) lo = m; else hi = m; }
  const h = Math.min(lo + 1, r.cum.length - 1), span = r.cum[h] - r.cum[lo] || 1, t = (ss - r.cum[lo]) / span;
  const nl = Math.hypot(r.nx[lo], r.nz[lo]) || 1;
  return { x: r.xs[lo] + (r.xs[h] - r.xs[lo]) * t, z: r.zs[lo] + (r.zs[h] - r.zs[lo]) * t, nx: r.nx[lo] / nl, nz: r.nz[lo] / nl };
}

/** ear clip of a simple polygon (the openings are small and simple) */
function triangulate(p: V2[]): Array<[number, number, number]> {
  const n = p.length; const idx = p.map((_, i) => i); const out: Array<[number, number, number]> = [];
  let a2 = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a2 += p[i][0] * p[j][1] - p[j][0] * p[i][1]; }
  const sgn = a2 >= 0 ? 1 : -1;
  const cr = (a: V2, b: V2, c: V2): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inside = (pt: V2, a: V2, b: V2, c: V2): boolean => cr(a, b, pt) * sgn >= -1e-12 && cr(b, c, pt) * sgn >= -1e-12 && cr(c, a, pt) * sgn >= -1e-12;
  let guard = 0;
  while (idx.length > 3 && guard++ < 10000) {
    let cut = false;
    for (let k = 0; k < idx.length; k++) {
      const i0 = idx[(k + idx.length - 1) % idx.length], i1 = idx[k], i2 = idx[(k + 1) % idx.length];
      const a = p[i0], b = p[i1], c = p[i2];
      if (cr(a, b, c) * sgn <= 1e-12) continue;
      let ok = true; for (const j of idx) { if (j === i0 || j === i1 || j === i2) continue; if (inside(p[j], a, b, c)) { ok = false; break; } }
      if (!ok) continue;
      out.push([i0, i1, i2]); idx.splice(k, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}

export function buildRingUTurnMesh(ring: RingLike, stations: readonly number[], heightAt: (x: number, z: number) => number, lift: number = RU_LIFT): RingUTurnMeshData {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const st = { units: 0, tris: 0, verts: 0, opening: 0, solid: 0, dashed: 0, taper: 0 };
  const u = ringUTurnUnit();
  const vert = (x: number, z: number, c: [number, number, number]): number => { positions.push(x, heightAt(x, z) + lift, z); colors.push(c[0], c[1], c[2]); return st.verts++; };
  const tri = (a: number, b: number, c: number): void => {
    // face up: flip when the normal points down
    const ax = positions[a * 3], az = positions[a * 3 + 2], bx = positions[b * 3], bz = positions[b * 3 + 2], cx = positions[c * 3], cz = positions[c * 3 + 2];
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    if (ny >= 0) indices.push(a, b, c); else indices.push(a, c, b);
    st.tris++;
  };
  for (const S0 of stations) {
    st.units++;
    const W = (s: number, v: number): V2 => { const f = frame(ring, S0 + s); return [f.x + f.nx * v, f.z + f.nz * v]; };
    // (1) the two median openings: ear clip of the gap polygon, every long edge is subdivided first so the patch follows the road height
    for (const g of u.gaps) {
      const dense: V2[] = []; for (let i = 0; i < g.length; i++) { const a = g[i], b = g[(i + 1) % g.length]; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 0; k < n; k++) dense.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
      const w = dense.map((p) => W(p[0], p[1])); const base = st.verts; for (const p of w) vert(p[0], p[1], ASPHALT);
      for (const t of triangulate(dense)) { tri(base + t[0], base + t[1], base + t[2]); st.opening++; }
    }
    // quads between two consecutive stations: a (s0), b (s1)
    const quad = (sa: number, sb: number, va: number, vb: number): void => {
      const fa = frame(ring, S0 + sa), fb = frame(ring, S0 + sb); const h = LINE_W / 2;
      const p0 = vert(fa.x + fa.nx * (va - h), fa.z + fa.nz * (va - h), WHITE), p1 = vert(fa.x + fa.nx * (va + h), fa.z + fa.nz * (va + h), WHITE);
      const p2 = vert(fb.x + fb.nx * (vb + h), fb.z + fb.nz * (vb + h), WHITE), p3 = vert(fb.x + fb.nx * (vb - h), fb.z + fb.nz * (vb - h), WHITE);
      tri(p0, p1, p2); tri(p0, p2, p3);
    };
    const line = (sa: number, sb: number, va: number, vb: number, kind: 'solid' | 'dashed' | 'taper'): void => {
      const n = Math.max(1, Math.ceil(Math.abs(sb - sa) / 5));
      for (let k = 0; k < n; k++) { const s0 = sa + ((sb - sa) * k) / n, s1 = sa + ((sb - sa) * (k + 1)) / n; quad(s0, s1, va + ((vb - va) * k) / n, va + ((vb - va) * (k + 1)) / n); st[kind]++; }
    };
    const dashed = (sa: number, sb: number, v: number): void => { // sa -> sb along s (either direction), DASH_ON on / DASH_OFF off
      const dir = sb >= sa ? 1 : -1, len = Math.abs(sb - sa);
      for (let d = 0; d < len; d += DASH_ON + DASH_OFF) { const e = Math.min(len, d + DASH_ON); line(sa + dir * d, sa + dir * e, v, v, 'dashed'); }
    };
    for (const l of u.lanes) {
      const side = l.carriageway === 'A' ? 1 : -1, dir = l.turn === 'left' ? -1 : 1, c = l.turn === 'left' ? -RU_XC : RU_XC;
      const vb = side * RU_L1_OUT; // lane 1 | lane 2 boundary
      if (l.kind === 'decel') {
        line(c, c + dir * RU_LDECEL, vb, vb, 'solid'); // exclusive pocket: solid line
        dashed(c + dir * RU_LDECEL, c + dir * (RU_LDECEL + RU_TAPP), vb); // approach: dashed (lane-use change zone)
      } else {
        line(c, c + dir * RU_LACCEL, vb, vb, 'solid'); // exclusive acceleration lane
        line(c + dir * RU_LACCEL, c + dir * (RU_LACCEL + RU_TMERGE), side * RU_L1_IN, vb, 'taper'); // merge taper: the lane edge moves from the median side to the lane 1 | 2 boundary, lane 1 ends
      }
    }
  }
  return { positions, colors, indices, stats: st };
}
