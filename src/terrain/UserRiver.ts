// 21 Dec 2026 (user): the river is as wide as the YELLOW LINE of the user's screenshot, whatever stands there (docs/river_roads_trace.json).
export const USER_RIVER_LEVEL = 14.9;
export const USER_RIVER_POLY: readonly (readonly [number, number])[] = [[1585, -280], [1003, -307], [883, -252], [703, -133], [548, 58], [480, 205], [404, 329], [318, 581], [104, 930], [6, 1160], [-57, 1419], [209, 1402], [290, 1085], [375, 925], [561, 634], [632, 470], [667, 298], [746, 129], [746, 73], [860, -15], [966, -83], [1112, -118]];

/** signed distance (m) to the bank line, negative inside the river */
export function userRiverDist(x: number, z: number): number {
  const P = USER_RIVER_POLY;
  if (x < -110 || x > 1640 || z < -360 || z > 1470) return Infinity;
  let inside = false, dmin = Infinity;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const ax = P[j][0], az = P[j][1], ex = P[i][0] - ax, ez = P[i][1] - az;
    if ((az > z) !== (P[i][1] > z) && x < (ex * (z - az)) / ez + ax) inside = !inside;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
    dmin = Math.min(dmin, Math.hypot(x - ax - ex * t, z - az - ez * t));
  }
  return inside ? -dmin : dmin;
}

/** buildings in the widened river (or within 20 m of its bank) are not built */
export const outOfUserRiver = (b: { x: number; z: number }): boolean => userRiverDist(b.x, b.z) > 20;
