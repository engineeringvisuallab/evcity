import { Config } from '../core/Config';

const smoothstep = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * SEA ALL (HANDOFF_SEA_ALL_BN.md, step S5-1): 5 km of new sea on every side of the map (x -10000..10000, z -10000..20000).
 * A pure function of (x, z): chunks, LODs, colliders and workers all see the same ground.
 *
 * The CORE = the old land square + the south sea rectangle (Config.world.southSea). The core is NEVER changed (weight 0).
 * Outside it the old ground (mountain rim, old south-sea floor) slopes down to the flat sea floor over `blend` metres.
 * baseHeightAt() is not touched, so the river network (planned on it) is exactly the old one.
 */
export function seaAllActive(): boolean {
  return Config.world.seaAll.enabled && Config.world.southSea.enabled;
}

/** Distance (m) from (x, z) to the core (0 inside it). */
export function seaAllDistance(x: number, z: number): number {
  const H = Config.world.size / 2;
  const S = Config.world.southSea;
  const dSq = (x0: number, x1: number, z0: number, z1: number): number => {
    const dx = x < x0 ? x0 - x : x > x1 ? x - x1 : 0;
    const dz = z < z0 ? z0 - z : z > z1 ? z - z1 : 0;
    return dx * dx + dz * dz;
  };
  return Math.sqrt(Math.min(dSq(-H, H, -H, H), dSq(S.x0, S.x1, S.z0, S.z1)));
}

/** 0 inside the core, 1 `blend` metres (or more) outside it. */
export function seaAllWeight(x: number, z: number): number {
  const d = seaAllDistance(x, z);
  if (d <= 0) return 0;
  return smoothstep(0, Config.world.seaAll.blend, d);
}

/** Ground height with the new sea: `h` is the old ground here (returned unchanged inside the core). */
export function seaAllHeight(x: number, z: number, h: number): number {
  const w = seaAllWeight(x, z);
  if (w <= 0) return h;
  return h + (Config.world.seaAll.flatFloor - h) * w;
}
