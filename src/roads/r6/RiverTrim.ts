// RIVER ROADS T2 (user 21 Dec 2026: "purono road er upore pora ongsho thik koro"): R6-RVW1 replaces the western ~1 km of R2-19, which lay on / beside it.
// R2-19 now starts on the east end of R6-RVW1 (smooth S curve, level matched); the 5 side roads that ended on the old piece stop where they cross R6-RVW1.
import { trimLineAtPoint } from '../junction/J300Switch';
import { SOUTH_RIVER, southRiverDist } from '../../terrain/UserRiver';
import type { CorridorPiece } from '../crr/CorridorRoadData';

/** where each side road crosses R6-RVW1 */
const END_AT: Record<string, readonly [number, number]> = { 'R2-18': [599, -64], 'SH-23+24': [743, -201], 'SH-21+22': [982, -323], 'L-31': [1390, -329], 'C-5': [1577, -320] };
/** R6-RVW1 east end (x, z, level) and its heading there; R2-19 is met again at x = JOIN_X */
const RV = { x: 1586.9, z: -320, y: 31.94, tx: 0.999, tz: 0.04 }, JOIN_X = 1690;

type Line = { name: string; pts: number[][]; ys: number[]; s?: number[]; structs?: number[][] };

export function riverTrim<T extends Line>(d: T): T {
  if (d.name === 'R2-19') {
    const k = d.pts.findIndex((p) => p[0] >= JOIN_X && p[1] < -250);
    if (k < 1) return d;
    const p1 = d.pts[k], y1 = d.ys[k], L = Math.hypot(p1[0] - RV.x, p1[1] - RV.z), n = Math.round(L / 10), head: number[][] = [], hy: number[] = [];
    for (let i = 0; i < n; i++) {
      const t = i / n, t2 = t * t, t3 = t2 * t, a = 2 * t3 - 3 * t2 + 1, b = (t3 - 2 * t2 + t) * L, c = -2 * t3 + 3 * t2, e = (t3 - t2) * L;
      head.push([a * RV.x + b * RV.tx + c * p1[0] + e, a * RV.z + b * RV.tz + c * p1[1]]);
      hy.push(RV.y + (y1 - RV.y) * t);
    }
    const pts = [...head, ...d.pts.slice(k)], s = [0];
    for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const shift = d.s ? s[n] - d.s[k] : 0;
    return { ...d, pts, ys: [...hy, ...d.ys.slice(k)], s, structs: d.structs?.map((q) => [q[0] + shift, q[1] + shift, ...q.slice(2)]) };
  }
  const at = END_AT[d.name];
  if (!at) return d;
  const t = trimLineAtPoint(d.pts, d.ys, at[0], at[1]);
  if (!t) return d;
  const structs = d.structs?.filter((q) => q[1] <= t.keptLength + 0.5);
  return { ...d, pts: t.pts, ys: t.ys, s: d.s?.slice(0, t.pts.length), structs: structs?.length ? structs : undefined };
}

/** user 21 Dec 2026 (red X on the screenshot): the loop of R2-28 on the river side of R6-RVW1 is removed. The road is two pieces now, each ending on R6-RVW1. */
const LOOP: readonly (readonly [number, number])[] = [[228, 643], [323, 445]];

export function riverSplit<T extends Line>(d: T): T[] {
  if (d.name !== 'R2-28') return [riverTrim(d)];
  const west = trimLineAtPoint(d.pts, d.ys, LOOP[0][0], LOOP[0][1]);
  const back = trimLineAtPoint([...d.pts].reverse(), [...d.ys].reverse(), LOOP[1][0], LOOP[1][1]);
  if (!west || !back) return [d];
  const part = (pts: number[][], ys: number[]): T => {
    const s = [0];
    for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { ...d, pts, ys, s, structs: undefined };
  };
  return [part(west.pts, west.ys), part(back.pts.reverse(), back.ys.reverse())];
}

/** user 21 Dec 2026 (red line on the screenshot): CRR-E1-a goes on past its T on R2-28 and meets the river road R6-RVW1. */
const E1_JOIN = [352.3, 368] as const;

export function riverExtend(d: CorridorPiece): CorridorPiece {
  if (d.name !== 'CRR-E1-a') return d;
  const a = d.pts[d.pts.length - 1], n = 6, pts = d.pts.slice(), cap = d.cap ? d.cap.slice() : d.cap;
  for (let i = 1; i <= n; i++) {
    pts.push([a[0] + ((E1_JOIN[0] - a[0]) * i) / n, a[1] + ((E1_JOIN[1] - a[1]) * i) / n]);
    cap?.push(cap[cap.length - 1]);
  }
  return { ...d, pts, cap, nodes: [...d.nodes, { x: E1_JOIN[0], z: E1_JOIN[1], road: 'R6-RVW1', why: 'join to the river road' }] };
}

/** user 21 Dec 2026 (red line 1 on the screenshot): a new link from the north bend of R2-28 to CRR-N1-a, ~108 m. */
const A = [258, 184] as const, B = [179, 110] as const;
export const RIVER_LINK: CorridorPiece = {
  name: 'CRR-N1-link', line: 'north-1', kind: 'rail', cap: null,
  pts: Array.from({ length: 23 }, (_, i) => [A[0] + ((B[0] - A[0]) * i) / 22, A[1] + ((B[1] - A[1]) * i) / 22]),
  nodes: [{ x: A[0], z: A[1], road: 'R2-28', why: 'starts on the north bend of R2-28' }, { x: B[0], z: B[1], road: 'CRR-N1-a', why: 'ends on CRR-N1-a' }],
};

/** RS-2b (user 21 Dec 2026): the head of R6-3 stood in the southern river; the road now starts on the south bank (30 m from the water line). */
export function southTrim<T extends Line>(d: T): T {
  if (!SOUTH_RIVER.enabled || d.name !== 'R6-3') return d;
  const k = d.pts.findIndex((p) => southRiverDist(p[0], p[1]) > 30);
  if (k < 1) return d;
  const pts = d.pts.slice(k), s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { ...d, pts, ys: d.ys.slice(k), s };
}
