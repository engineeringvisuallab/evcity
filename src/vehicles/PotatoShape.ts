// EVCity Potato CAR: the body shape (pure geometry, no game code). Ported 1:1 from the standalone showroom model potatoCarModel.ts.
// Coordinates here are the ORIGINAL model's: x = along the car (+x = nose), y = up from the ground (0 = ground), z = across.
// VehicleModel.potato() turns this into the game's frame (nose = +Z, ground = chassis-local gy) when it builds the vehicle.
import * as THREE from 'three';

export const POTATO_LENGTH = 5.56;
export const POTATO_HL = POTATO_LENGTH / 2; // 2.78
export const POTATO_WHEEL_X = [1.78, -1.72] as const;
export const POTATO_WR = 0.405;
export const POTATO_WHEEL_Z = 0.805;
const ARCH_R = 0.495;

type Keys = [number, number][];

function spline(k: Keys) {
  const n = k.length;
  const m = k.map((_, i) => {
    const a = k[Math.max(0, i - 1)];
    const b = k[Math.min(n - 1, i + 1)];
    return (b[1] - a[1]) / (b[0] - a[0] || 1);
  });
  return (x: number) => {
    if (x <= k[0][0]) return k[0][1];
    if (x >= k[n - 1][0]) return k[n - 1][1];
    let i = 0;
    while (x > k[i + 1][0]) i++;
    const [x0, y0] = k[i];
    const [x1, y1] = k[i + 1];
    const h = x1 - x0;
    const t = (x - x0) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * y0 +
      (t3 - 2 * t2 + t) * h * m[i] +
      (-2 * t3 + 3 * t2) * y1 +
      (t3 - t2) * h * m[i + 1]
    );
  };
}

// Original Potato CAR Sovereign Monolith Profiles
const topB = spline([
  [-2.78, 0.86],
  [-2.55, 0.99],
  [-2.05, 1.07],
  [-1.25, 1.04],
  [-0.1, 0.96],
  [0.95, 0.98],
  [1.55, 0.93],
  [2.25, 0.81],
  [2.65, 0.65],
  [2.78, 0.50],
]);

const botB = spline([
  [-2.78, 0.34],
  [-2.38, 0.24],
  [-1.5, 0.19],
  [1.5, 0.19],
  [2.4, 0.22],
  [2.78, 0.25],
]);

const halfW = spline([
  [-2.78, 0.72],
  [-2.35, 0.93],
  [-1.72, 1.05],
  [-0.95, 1.01],
  [0.0, 0.97],
  [1.15, 0.99],
  [1.78, 1.02],
  [2.4, 0.92],
  [2.78, 0.72],
]);

export const roofC = spline([
  [-2.22, 1.01],
  [-1.75, 1.21],
  [-1.15, 1.37],
  [-0.45, 1.44],
  [0.25, 1.41],
  [0.72, 1.24],
  [1.16, 0.95],
]);

const sp = (v: number, p: number) => Math.sign(v) * Math.pow(Math.abs(v), p);
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

export function bodyPt(x: number, c: number, s: number): [number, number] {
  const R = 0.22;
  const e = Math.abs(x) - (POTATO_HL - R);
  const k = e > 0 ? Math.max(0.06, Math.sqrt(Math.max(0, 1 - (e / R) ** 2))) : 1;

  const top = topB(x);
  const bot = botB(x);
  const hh = ((top - bot) / 2) * Math.pow(k, 0.32);
  const yc = (top + bot) / 2;

  let y = yc + hh * sp(s, 0.56);
  let z = halfW(x) * k * sp(c, 0.48);

  // Twin aerodynamic bonnet power-domes
  if (s > 0.65 && x > 1.02 && x < 2.58) {
    const hoodSpan = Math.sin(((x - 1.02) / 1.56) * Math.PI);
    const domeL = Math.exp(-(((Math.abs(z) - 0.34) / 0.14) ** 2));
    y += 0.025 * hoodSpan * domeL * smoothstep(0.65, 0.92, s);
  }

  // Muscular shoulder crease along beltline
  z *= 1 + 0.022 * Math.exp(-(((y - 0.86) / 0.065) ** 2));

  // Sculpted door flank undercut aero channel between axles
  const flankMask = smoothstep(-1.35, -0.85, x) * (1 - smoothstep(0.95, 1.4, x));
  const undercut = Math.exp(-(((y - 0.43) / 0.1) ** 2));
  z *= 1 - 0.068 * flankMask * undercut;

  // Muscular haunch flares centered over front & rear axles
  for (const wx of POTATO_WHEEL_X) {
    const dx = x - wx;
    const flare = Math.exp(-((dx / 0.42) ** 2)) * smoothstep(0.32, 0.68, y);
    z += Math.sign(c) * 0.042 * flare * Math.pow(Math.abs(c), 0.7);
  }

  // Wheel arch cutouts (smoothly blended onto outer side flanks only)
  const sideMask = smoothstep(0.28, 0.55, Math.abs(c));
  for (const wx of POTATO_WHEEL_X) {
    const dx = x - wx;
    if (Math.abs(dx) < ARCH_R) {
      const archY = POTATO_WR + Math.sqrt(Math.max(0, ARCH_R * ARCH_R - dx * dx));
      const targetY = THREE.MathUtils.lerp(y, Math.max(y, archY), sideMask);
      y = Math.max(y, targetY);
    }
  }

  return [y, z];
}

export function stations(n: number, a: number, b: number) {
  return Array.from(
    { length: n },
    (_, i) => (a + b) / 2 - ((b - a) / 2) * Math.cos((Math.PI * i) / (n - 1)),
  );
}

type Pt = (x: number, c: number, s: number) => [number, number];
type Grp = (x: number, c: number, s: number) => number;

export function loft(
  xs: number[],
  N: number,
  pt: Pt,
  grp: Grp,
  groups: number,
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uvs: number[] = [];
  const xMin = xs[0];
  const xSpan = xs[xs.length - 1] - xMin || 1;

  for (const x of xs) {
    for (let j = 0; j < N; j++) {
      const t = (j / N) * Math.PI * 2;
      const [y, z] = pt(x, Math.cos(t), Math.sin(t));
      pos.push(x, y, z);
      uvs.push((x - xMin) / xSpan, j / N);
    }
  }

  const idx: number[][] = Array.from({ length: groups }, () => []);
  const R = xs.length;
  for (let i = 0; i < R - 1; i++) {
    for (let j = 0; j < N; j++) {
      const j2 = (j + 1) % N;
      const a = i * N + j;
      const b = (i + 1) * N + j;
      const c = (i + 1) * N + j2;
      const d = i * N + j2;
      const tm = ((j + 0.5) / N) * Math.PI * 2;
      const xm = (xs[i] + xs[i + 1]) / 2;
      idx[grp(xm, Math.cos(tm), Math.sin(tm))].push(a, b, d, b, c, d);
    }
  }

  // End caps
  for (const [ring, front] of [
    [R - 1, true],
    [0, false],
  ] as [number, boolean][]) {
    let cy = 0;
    let cz = 0;
    for (let j = 0; j < N; j++) {
      cy += pos[(ring * N + j) * 3 + 1];
      cz += pos[(ring * N + j) * 3 + 2];
    }
    const ci = pos.length / 3;
    pos.push(xs[ring], cy / N, cz / N);
    uvs.push(front ? 1 : 0, 0.5);
    for (let j = 0; j < N; j++) {
      const p = ring * N + j;
      const q = ring * N + ((j + 1) % N);
      idx[0].push(...(front ? [ci, q, p] : [ci, p, q]));
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const all: number[] = [];
  idx.forEach((a, m) => {
    g.addGroup(all.length, a.length, m);
    all.push(...a);
  });
  g.setIndex(all);
  g.computeVertexNormals();
  return g;
}

export function buildCanopyGeometry(): THREE.BufferGeometry {
  const pt: Pt = (x, c, s) => {
    const top = roofC(x);
    const bot = 0.90;
    const kr = Math.min(1, Math.max(0, (top - 0.95) / 0.49));
    // Taper smoothly at rear boat-tail fastback
    const rearTaper = x < -1.1 ? 1 - 0.28 * smoothstep(-1.1, -2.22, x) : 1;
    const hw = (0.72 + 0.13 * (1 - kr) ** 2) * rearTaper;
    const yc = (top + bot) / 2;
    const hh = Math.max(0.03, (top - bot) / 2);
    return [yc + hh * sp(s, 0.56), hw * sp(c, 0.54)];
  };

  // group 0: electrochromic panoramic glass, group 1: painted dorsal roof frame rails
  const grp: Grp = (x, c, s) => {
    if (s > 0.72 && Math.abs(c) > 0.52 && x > -1.85 && x < 0.72) return 1;
    if (x < -1.96 && s > 0.5) return 1;
    return 0;
  };

  return loft(stations(130, -2.22, 1.16), 60, pt, grp, 2);
}

export function buildFlyingButtress(side: 1 | -1, material: THREE.Material): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.45, 1.33, side * 0.62),
    new THREE.Vector3(-0.35, 1.40, side * 0.65),
    new THREE.Vector3(-1.15, 1.30, side * 0.71),
    new THREE.Vector3(-1.78, 1.14, side * 0.76),
    new THREE.Vector3(-2.22, 1.02, side * 0.72),
  ]);

  const shape = new THREE.Shape();
  shape.moveTo(-0.022, -0.048);
  shape.quadraticCurveTo(0.028, -0.038, 0.028, 0.0);
  shape.quadraticCurveTo(0.028, 0.038, -0.022, 0.048);
  shape.quadraticCurveTo(-0.04, 0.0, -0.022, -0.048);

  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 44,
    extrudePath: curve,
    bevelEnabled: false,
  });
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

