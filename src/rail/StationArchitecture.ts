// STEP 4 (EV upgrade): REAL station architecture from the Bogura station kit (protokit/Stations): every passenger / mixed platform pair gets a
// proper train-shed roof (glass barrel vault on white steel ribs, undulating wave roof, or red butterfly roofs), and a ground-level station gets a
// colonial red-brick booking hall with arched windows and a clock tower behind its platform where the ground is free.
// Pictures only (the walkable parts, platforms + stairs + the foot overbridge, are StationAccess boxes with colliders). The roofs stand above the
// foot overbridge (deck roof at level + 10.6 m) and their columns stand at the back of the platform (where the old canopy posts stood).
// Built once, ABSOLUTE world coordinates, merged per material (ProtoBuilder): ~7 stations x 2-5 platform pairs.
import * as THREE from 'three';
import type { RailNetwork, RailStation } from './RailNetwork';
import { RAIL_DESIGN as D } from './RailPlan';
import { ACCESS, FOB, fobRange, stationAccesses } from './StationAccess';
import { ProtoBuilder, v3, type ProfilePt, type V3 } from '../protokit/ProtoKit';
import { building } from '../protokit/Stations';

export type RoofStyle = 'vault' | 'wave' | 'butterfly';

/** Roof style per station id (default: vault). */
export const STATION_ROOF: Record<string, RoofStyle> = {
  central: 'vault',
  'south-interchange': 'wave',
  port: 'butterfly',
  'east-works': 'butterfly',
  airport: 'vault',
  'nw-town': 'wave',
  'sw-newtown': 'vault',
};

export const ARCH = {
  /** Roof eave height above RailStation.level (clears the FOB roof at FOB.deckTop + 3.0). */
  eave: FOB.deckTop + 3.6,
  /** Column line: lateral from the track centre line (back of the platform, = old canopy posts). */
  colLat: D.trackSpacing / 2 + 1.7 + 4.1,
  /** Roof length each side of the platform middle. */
  half: 62,
  colStep: 15,
} as const;

interface Frame { x: number; z: number; tx: number; tz: number; wx: number; wz: number }

export function buildStationArchitecture(rail: RailNetwork, groundAt: (x: number, z: number) => number): THREE.Group {
  const b = new ProtoBuilder();
  const accesses = stationAccesses(rail, groundAt);
  const [f0, f1] = fobRange();
  for (const st of rail.stations) {
    if (st.kind === 'freight') continue;
    const style = STATION_ROOF[st.id] ?? 'vault';
    st.arrivals.forEach((ar, ai) => {
      const e = rail.edges.find((q) => q.id === ar.edgeId);
      if (!e) return;
      const sgn = ar.end === 'a' ? 1 : -1;
      const s0 = ar.end === 'a' ? 0 : e.length;
      const mid = s0 + sgn * (12 + D.platform / 2);
      const pm = rail.pointAt(e, mid);
      // the roof follows the line (q along the tangent at the middle = along the edge, both point the same way)
      const fr = (q: number): Frame => { const p = rail.pointAt(e, Math.max(0, Math.min(e.length, mid + q))); return { x: p.x, z: p.z, tx: p.dx, tz: p.dz, wx: -p.dz, wz: p.dx }; };
      const P = (q: number, lat: number, h: number): V3 => { const f = fr(q); return v3(f.x + f.wx * lat, st.level + h, f.z + f.wz * lat); };
      const path: V3[] = [];
      for (let q = -ARCH.half; q <= ARCH.half + 0.01; q += 4) path.push(P(q, 0, 0));
      const T = ACCESS.platformTop;
      const C = ARCH.colLat, E = ARCH.eave;
      const colQs: number[] = [];
      for (let q = -D.platform / 2 + 20; q <= D.platform / 2 - 20 + 0.01; q += ARCH.colStep) if (!(q > f0 - 1.5 && q < f1 + 1.5)) colQs.push(q);
      // sweep profile: u is +left of travel (= -lat for our w = (-dz, dx)); absolute heights
      const prof = (pts: [number, number][]): ProfilePt[] => pts.map(([lat, h]) => [-lat, st.level + h, true]);
      if (style === 'vault') {
        const rise = 6.5, half = C + 0.3, n = 18;
        const arc = (t = 0): [number, number][] => { const o: [number, number][] = []; for (let i = 0; i <= n; i++) { const a = Math.PI * (i / n); o.push([-Math.cos(a) * half, E + rise * Math.sin(a) + t]); } return o; };
        b.sweep('glass', path, prof([...arc(0.08), ...arc(0).reverse()]), true);
        for (let q = -ARCH.half; q <= ARCH.half + 0.01; q += 7.5) {
          const f = fr(q);
          const pts = arc(0).map(([lat, h]) => v3(f.x + f.wx * lat, st.level + h - 0.25, f.z + f.wz * lat));
          b.polyBeam('steelWhite', pts, 0.3, 0.5);
        }
        for (const sd of [-1, 1]) {
          b.polyBeam('steelWhite', path.map((_, i) => P(-ARCH.half + i * 4, sd * half, E - 0.4)), 0.5, 0.8); // eave girder
          for (const q of colQs) { const a = P(q, sd * C, T), c = P(q, sd * C, E - 0.8); b.column('steelWhite', a.x, a.z, a.y, c.y, 0.28, 12); b.beam('steelWhite', c, P(q, sd * half, E - 0.4), 0.3, 0.4); }
        }
      } else if (style === 'wave') {
        const W = C + 2.2;
        const wave = (i: number): number => E + 1.2 + 1.3 * Math.sin((i / (path.length - 1)) * Math.PI * 4);
        b.sweep('steelWhite', path, (i) => { const y = wave(i); return prof([[-W, y - 1.0], [W, y + 1.0], [W, y + 1.45], [-W, y - 0.55]]); });
        for (const q of colQs) for (const sd of [-1, 1]) {
          const i = Math.round((q + ARCH.half) / 4);
          const y = wave(i) + (sd * C / W) * 1.0 - 0.1;
          const base = P(q, sd * C, T), knee = P(q, sd * C, E - 2.5);
          b.column('steelWhite', base.x, base.z, base.y, knee.y, 0.3, 12);
          for (const dq of [-2.5, 2.5]) for (const dl of [-1.6, 1.6]) b.beam('steelWhite', knee, P(q + dq, sd * C + dl, y - st.level), 0.22, 0.22); // tree branches
        }
      } else {
        // butterfly: one V roof per platform, valley gutter over the column line
        for (const sd of [-1, 1]) {
          const cl = sd * (C - 1.2);
          const q0 = -ARCH.half, nQ = path.length;
          const pth: V3[] = []; for (let i = 0; i < nQ; i++) pth.push(P(q0 + i * 4, cl, 0));
          for (const s2 of [-1, 1]) b.sweep('roofRed', pth, prof([[0, E], [s2 * 4.2, E + 1.3], [s2 * 4.2, E + 1.5], [0, E + 0.25]]), true);
          b.polyBeam('steelDark', pth.map((p) => v3(p.x, st.level + E - 0.1, p.z)), 0.4, 0.35);
          for (const q of colQs) { const a = P(q, cl, T), c = P(q, cl, E - 0.1); b.column('steelDark', a.x, a.z, a.y, c.y, 0.25, 10); for (const s2 of [-1, 1]) b.beam('steelDark', P(q, cl, E - 0.4), P(q, cl + s2 * 3.8, E + 1.0), 0.22, 0.22); }
        }
      }
      // booking hall behind a GROUND platform (red brick, arched windows, clock tower) where the ground is free
      if (!st.elevated && ai === 0) bookingHall(b, rail, st, groundAt, P, accesses.filter((a) => a.station === st.id && a.arrival === ai), pm);
    });
  }
  const g = b.build('station-architecture');
  g.name = 'station-architecture';
  return g;
}

function bookingHall(
  b: ProtoBuilder, rail: RailNetwork, st: RailStation, groundAt: (x: number, z: number) => number,
  P: (q: number, lat: number, h: number) => V3, acc: { side: number; top: { x: number; z: number } }[], pm: { x: number; z: number; dx: number; dz: number },
): void {
  const T = ACCESS.platformTop;
  const back = D.trackSpacing / 2 + 1.7 + 4.5;
  const Wd = 12, Ln = 28;
  const near = (x: number, z: number, r: number): boolean => {
    for (const e of rail.edges) for (let i = 0; i + 1 < e.xs.length; i++) {
      const ax = e.xs[i], az = e.zs[i];
      if (Math.abs(x - ax) > r + 60 || Math.abs(z - az) > r + 60) continue;
      const bx = e.xs[i + 1] - ax, bz = e.zs[i + 1] - az, l2 = bx * bx + bz * bz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / l2));
      if (Math.hypot(x - ax - bx * t, z - az - bz * t) < r) return true;
    }
    return false;
  };
  for (const sd of [1, -1]) {
    const accQ = acc.filter((a) => a.side === sd).map((a) => (a.top.x - pm.x) * pm.dx + (a.top.z - pm.z) * pm.dz);
    for (const qc of [-30, 30, -48, 48]) {
      if (accQ.some((q) => Math.abs(q - qc) < Ln / 2 + 5)) continue;
      const lat0 = back + 1.5, lat1 = lat0 + Wd;
      const pts: V3[] = [];
      for (const q of [qc - Ln / 2, qc, qc + Ln / 2]) for (const l of [lat0, (lat0 + lat1) / 2, lat1]) pts.push(P(q, sd * l, 0));
      if (pts.some((p) => rail.roadBlockedAt(p.x, p.z))) continue;
      if (pts.some((p) => { const lat = Math.abs((p.x - pm.x) * -pm.dz + (p.z - pm.z) * pm.dx); return lat > back && near(p.x, p.z, 7); })) continue;
      const gs = pts.map((p) => groundAt(p.x, p.z));
      const floor = st.level + T;
      if (Math.max(...gs) > floor + 0.5 || Math.min(...gs) < floor - 4) continue;
      // build in a local frame (x along, z away from the track) and drop it into place
      const c = P(qc, sd * (lat0 + lat1) / 2, T);
      const lb = new ProtoBuilder();
      const low = Math.min(...gs) - 0.6;
      lb.box('concreteWarm', 0, (low - floor) / 2, 0, Ln + 1, floor - low, Wd + 1); // plinth down to the ground
      building(lb, 0, 0, Ln, Wd, 6.5, 'brick', 'roofRed', 'window', true);
      lb.box('brick', 0, 5, -Wd / 2 - 1.5, 8, 10, 3); // porch to the platform
      lb.box('cream', 0, 7.2, -Wd / 2 - 3.05, 7, 1.0, 0.12);
      lb.box('brick', -Ln / 2 + 3, 8, 0, 5, 16, 5); // clock tower
      lb.box('roofRed', -Ln / 2 + 3, 16.8, 0, 6, 1.6, 6);
      for (const [x, z, ry] of [[-Ln / 2 + 3, -2.55, 0], [-Ln / 2 + 3, 2.55, 0]] as const) {
        const g = new THREE.CylinderGeometry(1.4, 1.4, 0.15, 24); g.rotateX(Math.PI / 2); g.rotateY(ry); g.translate(x, 13, z); lb.add('cream', g);
      }
      const grp = lb.build('booking-hall');
      const ang = Math.atan2(-(pm.dz), pm.dx); // local +x along the line
      grp.rotation.y = ang;
      // local +z must point away from the track (the porch on local -z faces the platform): mirror when it does not
      const lz = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(0, ang, 0));
      const away = new THREE.Vector3(-pm.dz * sd, 0, pm.dx * sd);
      grp.scale.z = lz.dot(away) > 0 ? 1 : -1;
      grp.position.set(c.x, floor, c.z);
      grp.updateMatrixWorld(true);
      grp.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { const gg = m.geometry.clone(); gg.applyMatrix4(m.matrixWorld); if (grp.scale.z < 0) flip(gg); b.add(m.name as never, gg); m.geometry.dispose(); } });
      return;
    }
  }
}

/** Mirrored geometry: turn the triangles back so the faces point outwards. */
function flip(g: THREE.BufferGeometry): void {
  const ix = g.index;
  if (!ix) return;
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, a); }
  g.computeVertexNormals();
}
