// RIVER WALK layout (user 21 Dec 2026: "real river side jeno lage"): promenade on pillars along both banks of the user river. Pure data, no three.js.
// d = metres from the bank line (userRiverDist): negative towards the water, positive towards the land. The water itself starts about 7 m inside the line.
import { USER_RIVER_POLY, userRiverDist } from '../terrain/UserRiver';
import { TreeKind } from '../vegetation/TreeTypes';
import type { ParkTree } from './CentralPark';

export const WALK = { y: 17.0, water: -10, land: 2, step: 4, balconyEvery: 30, lampEvery: 6, benchEvery: 5, buoyEvery: 12 }; // *Every = in samples of `step` m
export interface WalkPt { x: number; z: number; nx: number; nz: number; s: number; y: number; e: number } // y = deck level, e = land edge (d) of the walkway // n = unit normal towards the land

function bank(line: readonly (readonly [number, number])[]): WalkPt[] {
  const cum = [0];
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const L = cum[cum.length - 1], n = Math.round(L / WALK.step);
  let p: number[][] = [];
  for (let k = 0, j = 0; k <= n; k++) {
    const d = (L * k) / n;
    while (j < line.length - 2 && cum[j + 1] < d) j++;
    const t = (d - cum[j]) / (cum[j + 1] - cum[j]);
    p.push([line[j][0] + (line[j + 1][0] - line[j][0]) * t, line[j][1] + (line[j + 1][1] - line[j][1]) * t]);
  }
  for (let it = 0; it < 40; it++) p = p.map((q, i) => (i === 0 || i === p.length - 1 ? q : [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4]));
  return p.map((q, i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    if (userRiverDist(q[0] + nx * 8, q[1] + nz * 8) < userRiverDist(q[0] - nx * 8, q[1] - nz * 8)) { nx = -nx; nz = -nz; }
    return { x: q[0], z: q[1], nx, nz, s: i * (L / n), y: WALK.y, e: WALK.land };
  });
}

let banks: WalkPt[][] | null = null;
/** the two banks (the two end caps of the outline are left open) */
export const walkBanks = (): WalkPt[][] => (banks ??= [bank(USER_RIVER_POLY.slice(0, 11)), bank(USER_RIVER_POLY.slice(11))]);
export const walkAt = (p: WalkPt, d: number): [number, number] => [p.x + p.nx * d, p.z + p.nz * d];
interface BankRoad { name: string; halfWidth: number; xs: ArrayLike<number>; zs: ArrayLike<number>; ys: ArrayLike<number> }

/** (user 21 Dec 2026: "road j level a ase, walkway sei level a hobe") the walkway takes the level of the bank road beside it and reaches to its edge. The roads are not changed. */
export function setWalkLevels(roads: readonly BankRoad[]): void {
  const bankRoads = roads.filter((r) => r.name.startsWith('R6-RV'));
  for (const b of walkBanks()) {
    const found: number[] = [];
    b.forEach((p, i) => {
      let best = 60;
      for (const r of bankRoads) for (let k = 1; k < r.xs.length; k++) {
        const ax = r.xs[k - 1], az = r.zs[k - 1], ex = r.xs[k] - ax, ez = r.zs[k] - az;
        const t = Math.max(0, Math.min(1, ((p.x - ax) * ex + (p.z - az) * ez) / (ex * ex + ez * ez || 1)));
        const dx = ax + ex * t - p.x, dz = az + ez * t - p.z, d = Math.hypot(dx, dz);
        if (d >= best || dx * p.nx + dz * p.nz <= 0) continue; // nearest road on the land side
        best = d;
        p.y = Math.max(16, r.ys[k - 1] + (r.ys[k] - r.ys[k - 1]) * t);
        p.e = Math.max(WALK.land, d - r.halfWidth - 0.3);
        found[i] = p.y;
      }
    });
    // where there is no road: run evenly from one road level to the next
    const idx = found.map((v, i) => (v === undefined ? -1 : i)).filter((i) => i >= 0);
    if (!idx.length) continue;
    b.forEach((p, i) => {
      if (found[i] !== undefined) return;
      const hi = idx.find((k) => k > i), lo = [...idx].reverse().find((k) => k < i);
      p.y = lo === undefined ? found[hi!] : hi === undefined ? found[lo] : found[lo] + ((found[hi] - found[lo]) * (i - lo)) / (hi - lo);
    });
    for (let i = 1; i < b.length; i++) b[i].y = Math.max(b[i - 1].y - 0.24, Math.min(b[i - 1].y + 0.24, b[i].y)); // at most 6 %
  }
  trees = null;
}
export const isBalcony = (i: number): boolean => i % WALK.balconyEvery >= 14 && i % WALK.balconyEvery < 16;
/** random vegetation stays off this strip */
export const inRiverWalk = (x: number, z: number): boolean => { const d = userRiverDist(x, z); return d > -12 && d < 30; };

let trees: ParkTree[] | null = null;
/** coconut palms in a row behind the walkway, shade / flowering trees further up the bank */
export function riverWalkTrees(): ParkTree[] {
  if (trees) return trees;
  const out: ParkTree[] = [];
  for (const b of walkBanks()) b.forEach((p, i) => {
    const h = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const road = p.e > WALK.land; // beside a road the trees stand on the walkway, at its level
    const add = (d: number, kind: number, scale: number): void => { const [x, z] = walkAt(p, d); out.push({ x, z, kind, scale, yaw: h * Math.PI * 2, tint: 0.92 + h * 0.12, y: road ? p.y : undefined }); };
    if (i % 3 === 1) add(road ? 0.6 : 5.5, TreeKind.coconut, 0.8 + h * 0.25);
    if (i % 7 === 3 && (!road || p.e > 9)) add(road ? p.e - 3 : 11 + h * 2, i % 14 === 3 ? TreeKind.krishnachura : TreeKind.koroi, i % 14 === 3 ? 1.0 : 0.5);
  });
  return (trees = out);
}
