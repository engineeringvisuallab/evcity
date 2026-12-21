// RIVER WALK layout (user 21 Dec 2026: "real river side jeno lage"): promenade on pillars along both banks of the user river. Pure data, no three.js.
// d = metres from the bank line (userRiverDist): negative towards the water, positive towards the land. The water itself starts about 7 m inside the line.
import { USER_RIVER_POLY, userRiverDist } from '../terrain/UserRiver';
import { TreeKind } from '../vegetation/TreeTypes';
import type { ParkTree } from './CentralPark';

export const WALK = { y: 17.0, water: -10, land: 2, step: 4, balconyEvery: 30, lampEvery: 6, benchEvery: 5, buoyEvery: 12 }; // *Every = in samples of `step` m
export interface WalkPt { x: number; z: number; nx: number; nz: number; s: number } // n = unit normal towards the land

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
    return { x: q[0], z: q[1], nx, nz, s: i * (L / n) };
  });
}

let banks: WalkPt[][] | null = null;
/** the two banks (the two end caps of the outline are left open) */
export const walkBanks = (): WalkPt[][] => (banks ??= [bank(USER_RIVER_POLY.slice(0, 11)), bank(USER_RIVER_POLY.slice(11))]);
export const walkAt = (p: WalkPt, d: number): [number, number] => [p.x + p.nx * d, p.z + p.nz * d];
export const isBalcony = (i: number): boolean => i % WALK.balconyEvery >= 14 && i % WALK.balconyEvery < 16;
/** random vegetation stays off this strip */
export const inRiverWalk = (x: number, z: number): boolean => { const d = userRiverDist(x, z); return d > -12 && d < 8; };

let trees: ParkTree[] | null = null;
/** coconut palms in a row behind the walkway, shade / flowering trees further up the bank */
export function riverWalkTrees(): ParkTree[] {
  if (trees) return trees;
  const out: ParkTree[] = [];
  for (const b of walkBanks()) b.forEach((p, i) => {
    const h = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const add = (d: number, kind: number, scale: number): void => { const [x, z] = walkAt(p, d); out.push({ x, z, kind, scale, yaw: h * Math.PI * 2, tint: 0.92 + h * 0.12 }); };
    if (i % 3 === 1) add(5.5, TreeKind.coconut, 0.8 + h * 0.25);
    if (i % 7 === 3) add(11 + h * 2, i % 14 === 3 ? TreeKind.krishnachura : TreeKind.koroi, i % 14 === 3 ? 1.0 : 0.5);
  });
  return (trees = out);
}
