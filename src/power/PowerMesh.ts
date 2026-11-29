// POWER LINES, STEP P2: the tower and cable geometry (three.js). Every tower shape is ONE merged BufferGeometry with vertex colours (steel / insulator ceramic), shared by all towers of the same
// kind + height (instanced by PowerManager). Built from struts (thin boxes) like a real lattice: 4 tapering legs, a horizontal ring + one diagonal on every face of every panel, cross-arms with a brace,
// insulator strings. No textures, no shadows (PERFORMANCE_RULES). Cables are flat cross-ribbons (4 triangles per piece), one mesh per span.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LAYOUT, baseHalf, type Vec } from './PowerCables';
import type { Kv } from './PowerNetwork';

const STEEL = new THREE.Color(0x8e99a4), INSUL = new THREE.Color(0xc9d8cc), CONC = new THREE.Color(0x9c978c); // CONC: the concrete / wood pole of the 11 kV line
const UP = new THREE.Vector3(0, 1, 0), tq = new THREE.Quaternion(), td = new THREE.Vector3();

function paint(g: THREE.BufferGeometry, col: THREE.Color): THREE.BufferGeometry {
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) { a[k * 3] = col.r; a[k * 3 + 1] = col.g; a[k * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
/** A thin box from point a to point b, t thick. */
function strut(ax: number, ay: number, az: number, bx: number, by: number, bz: number, t: number, col: THREE.Color): THREE.BufferGeometry {
  const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz) || 1e-6;
  const g = new THREE.BoxGeometry(t, len, t);
  td.set(dx / len, dy / len, dz / len);
  tq.setFromUnitVectors(UP, td);
  g.applyQuaternion(tq);
  g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  return paint(g, col);
}
/** Cross-arms, braces, insulator strings and the earth wire peak (the same on a lattice tower and a pole). */
function hardware(parts: THREE.BufferGeometry[], kv: Kv, h: number): void {
  const L = LAYOUT[kv];
  for (const c of L.cond) {
    if (kv === 11) { // pin insulators: the arm is BELOW the conductor, the insulator stands on it (the top conductor sits on the pole top: no arm)
      const armY = h + c.dy - L.ins;
      if (Math.abs(c.ax) > 0.01) parts.push(strut(0, armY, 0, c.ax, armY, 0, 0.12, STEEL), strut(c.ax * 0.2, armY - 0.9, 0, c.ax * 0.95, armY - 0.05, 0, 0.07, STEEL));
      parts.push(strut(c.ax, armY, 0, c.ax, armY + L.ins, 0, 0.1, INSUL));
      continue;
    }
    const armY = h + c.dy + L.ins;
    parts.push(strut(0, armY, 0, c.ax, armY, 0, 0.3, STEEL), strut(c.ax * 0.15, armY - 2.2, 0, c.ax, armY - 0.1, 0, 0.16, STEEL), strut(c.ax, armY, 0, c.ax, armY - L.ins, 0, 0.22, INSUL));
  }
  for (const e of L.earth) parts.push(strut(e.ax, h + e.dy - 1.5, 0, e.ax, h + e.dy, 0, 0.25, STEEL));
}
function finish(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(parts, false) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  return g;
}

/** A 4-leg steel lattice tower (origin = the centre of the base, y = 0 on the ground). `type` decides the base width (a strain tower is 30% wider). */
export function latticeGeometry(kv: Kv, type: string, h: number): THREE.BufferGeometry {
  const L = LAYOUT[kv], T = h + L.top, wb = baseHalf(kv, type, h), wt = Math.max(0.9, 0.022 * T), yw = T - (kv === 230 ? 9 : kv === 132 ? 8 : 5); // below yw the legs taper, above it the narrow top cage
  const half = (y: number): number => (y >= yw ? wt : wb + (wt - wb) * (y / yw));
  const nP = Math.max(5, Math.round(yw / 6)), ys: number[] = [];
  for (let k = 0; k <= nP; k++) ys.push((yw * k) / nP);
  ys.push(yw + (T - yw) / 2, T);
  const SX = [1, -1, -1, 1], SZ = [1, 1, -1, -1], tl = 0.22 + 0.004 * T, parts: THREE.BufferGeometry[] = [];
  const ring = (y: number): void => { const w = half(y); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; parts.push(strut(SX[i] * w, y, SZ[i] * w, SX[j] * w, y, SZ[j] * w, 0.14, STEEL)); } };
  ring(0);
  for (let k = 0; k + 1 < ys.length; k++) {
    const y0 = ys[k], y1 = ys[k + 1], w0 = half(y0), w1 = half(y1);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      parts.push(strut(SX[i] * w0, y0, SZ[i] * w0, SX[i] * w1, y1, SZ[i] * w1, tl, STEEL)); // leg piece
      if ((k + i) % 2 === 0) parts.push(strut(SX[i] * w0, y0, SZ[i] * w0, SX[j] * w1, y1, SZ[j] * w1, 0.12, STEEL)); // diagonal
      else parts.push(strut(SX[j] * w0, y0, SZ[j] * w0, SX[i] * w1, y1, SZ[i] * w1, 0.12, STEEL));
    }
    ring(y1);
  }
  hardware(parts, kv, h);
  return finish(parts);
}

/** A single tapered steel pole (132 / 33 kV, straight runs), or a slim concrete pole (11 kV; `twin` = a twin pole). */
export function poleGeometry(kv: Kv, h: number, twin = false): THREE.BufferGeometry {
  const T = h + LAYOUT[kv].top, thin = kv === 11, col = thin ? CONC : STEEL, parts: THREE.BufferGeometry[] = [];
  // an 11 kV bend / end / river pole is a TWIN pole: two poles TWIN_GAP m apart ALONG the line, tied by two cross-bars; the cross-arm hardware sits between them
  for (const z of twin ? [-TWIN_GAP / 2, TWIN_GAP / 2] : [0]) {
    const cyl = new THREE.CylinderGeometry(thin ? 0.13 : 0.24, thin ? 0.22 : 0.52, T, 10, 1, false);
    cyl.translate(0, T / 2, z);
    parts.push(paint(cyl, col));
  }
  if (twin) for (const y of [T - 0.5, h + LAYOUT[kv].cond[0].dy - LAYOUT[kv].ins]) parts.push(strut(0, y, -TWIN_GAP / 2, 0, y, TWIN_GAP / 2, 0.1, STEEL));
  hardware(parts, kv, h);
  return finish(parts);
}
/** distance (m) between the two poles of a twin pole (11 kV), centre to centre */
export const TWIN_GAP = 1.4;

/** Many cables (each a list of points, world metres) as flat cross-ribbons, vertices relative to (ox, oz) so the mesh can sit at that point. */
export function cableGeometry(cables: Vec[][], ox: number, oz: number, w = 0.05): THREE.BufferGeometry {
  let nv = 0, ni = 0;
  for (const c of cables) { nv += c.length * 4; ni += (c.length - 1) * 12; }
  const pos = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  let v = 0, ii = 0;
  for (const c of cables) {
    const base = v;
    for (let k = 0; k < c.length; k++) {
      const a = c[Math.max(0, k - 1)], b = c[Math.min(c.length - 1, k + 1)];
      let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const sx = -dz * w, sz = dx * w, p = c[k], put = (x: number, y: number, z: number): void => { pos[v * 3] = x - ox; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z - oz; v++; };
      put(p.x, p.y + w, p.z); put(p.x, p.y - w, p.z); put(p.x + sx, p.y, p.z + sz); put(p.x - sx, p.y, p.z - sz);
    }
    for (let k = 0; k + 1 < c.length; k++) {
      const a = base + k * 4, b = a + 4;
      idx.set([a, a + 1, b + 1, a, b + 1, b, a + 2, a + 3, b + 3, a + 2, b + 3, b + 2], ii); ii += 12;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
