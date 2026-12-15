/**
 * পাহাড়ি এলাকা (road R2-2, northern hills): nothing is added. Fewer of the existing trees here (none high up or on steep ground);
 * the ground colours are in TerrainMaterial (evcPahari uses the same capsule). Switch off: PAHARI.enabled = false.
 */
import type { TerrainGenerator } from '../terrain/TerrainGenerator';
import { chunkOriginX, chunkOriginZ } from '../world/WorldGrid';
import { MOUNTAIN, MOUNTAIN_STYLES } from '../terrain/MountainRoads';
import { TREE_STRIDE, type TreeChunkData } from './TreeTypes';

export const PAHARI = { enabled: true, ax: -1400, az: -4380, bx: -1800, bz: -3700, radius: 700, bareHeight: 170, bareSlope: 0.45, keep: 0.3, height: 0.9, width: 0.65 };
/** Added to the yaw of a slim tree: 32 full turns, so the rotation is unchanged; TreeChunkBuilder / TreePhysics read it as 'slim'. */
export const SLIM_YAW = 64 * Math.PI;

export function inPahari(x: number, z: number): boolean {
  const P = PAHARI;
  const dx = P.bx - P.ax, dz = P.bz - P.az;
  const t = Math.min(1, Math.max(0, ((x - P.ax) * dx + (z - P.az) * dz) / (dx * dx + dz * dz)));
  return P.enabled && Math.hypot(x - P.ax - dx * t, z - P.az - dz * t) < P.radius;
}

/** Remove trees from the lists of chunk (cx, cz). Same result every time (depends only on the tree position). */
export function thinTrees(gen: TerrainGenerator, cx: number, cz: number, trees: TreeChunkData): void {
  const ox = chunkOriginX(cx), oz = chunkOriginZ(cz);
  const s = gen.makeSample();
  const height = (x: number, z: number) => (gen.sample(x, z, s), s.h);
  for (let k = 0; k < trees.length; k++) {
    const l = trees[k]!;
    const out: number[] = [];
    for (let o = 0; o < l.length; o += TREE_STRIDE) {
      const x = ox + l[o]!, z = oz + l[o + 2]!;
      const r = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
      const m = gen.mountain?.near(x, z);
      const style = m && m.d < MOUNTAIN.full && gen.mountain!.hillAt(x, z) > 0.35 ? MOUNTAIN_STYLES[m.style]! : null; // only beside the hilly roads; every other forest stays as it is
      if (style) {
        if (r >= style.keep) continue;
        const h = height(x, z);
        if (Math.hypot(height(x + 3, z) - h, height(x, z + 3) - h) / 3 > 0.75) continue; // no trees on cliff faces
      }
      const start = out.length;
      for (let n = 0; n < TREE_STRIDE; n++) out.push(l[o + n]!);
      if (style && (r / style.keep) < style.slim) { out[start + 3]! *= 1.15; out[start + 4]! += SLIM_YAW; } // tall poplar look
    }
    if (out.length) trees[k] = new Float32Array(out);
  }
}
