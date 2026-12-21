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

// RS-1 (user 21 Dec 2026): the wide southern river mouth, between the two red lines (docs/river_south_trace.json: top line + bottom line reversed).
// The water is at USER_RIVER_LEVEL where it leaves the user river and falls smoothly to the sea (0) over `ramp` m.
export const SOUTH_RIVER = { enabled: true, ramp: 500 };
// RS-2a: the long high M8 bridge. crest = deck level (m above the sea) over the middle of the river at x, z; flat = half length of the flat top; grade = fall to both sides
export const M8_SOUTH = { x: -400, z: 2300, crest: 30, flat: 40, grade: 0.035, from: [-96, 2145], to: [-663, 2320] };
export const SOUTH_RIVER_POLY: readonly (readonly [number, number])[] = [[-841, 2805], [-732, 2578], [-593, 2321], [-449, 2062], [-314, 1807], [-169, 1580], [-68, 1385], [201, 1377], [160, 1500], [90, 1685], [25, 1815], [-74, 1974], [-200, 2204], [-324, 2422], [-446, 2666], [-557, 2918]];

/** signed distance (m) to the southern bank line, negative inside; Infinity far away */
export function southRiverDist(x: number, z: number): number {
  if (!SOUTH_RIVER.enabled || x < -920 || x > 280 || z < 1300 || z > 2995) return Infinity;
  const P = SOUTH_RIVER_POLY;
  let inside = false, dmin = Infinity;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const ax = P[j][0], az = P[j][1], ex = P[i][0] - ax, ez = P[i][1] - az;
    if ((az > z) !== (P[i][1] > z) && x < (ex * (z - az)) / ez + ax) inside = !inside;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
    dmin = Math.min(dmin, Math.hypot(x - ax - ex * t, z - az - ez * t));
  }
  return inside ? -dmin : dmin;
}

/** water level of the southern river: by the distance from the south end of the user river (the line (-57,1419)-(209,1402)) */
export function southRiverLevel(x: number, z: number): number {
  const ex = 266, ez = -17, t = Math.max(0, Math.min(1, ((x + 57) * ex + (z - 1419) * ez) / (ex * ex + ez * ez)));
  const u = Math.min(1, Math.hypot(x + 57 - ex * t, z - 1419 - ez * t) / SOUTH_RIVER.ramp);
  return USER_RIVER_LEVEL * (1 - u * u * (3 - 2 * u));
}
