// Where the fishing bridge stands (world metres). No imports: the tree placement workers use it too.
export const SITE = { x: -3067, z0: 2776, cross: 3040, tip: 3095, west: 110, east: 90, half: 4, seaDeck: 3 };
export const inFishingZone = (x: number, z: number, pad = 5): boolean => Math.abs(x - SITE.x) < SITE.half + pad && z > SITE.z0 - pad && z < SITE.tip + pad;
