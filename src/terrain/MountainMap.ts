import * as THREE from 'three';
import { MOUNTAIN, MOUNTAIN_STYLES } from './MountainRoads';
import { MOUNTAIN_STRETCHES } from './MountainData';

/** World texture for the terrain shader: R = mountain weight, G = style / 4. One texel is 32 m, centred on the world origin. */
export const MOUNTAIN_MAP = { size: 512, texel: 32 };

export function mountainTexture(): THREE.DataTexture {
  const { size, texel } = MOUNTAIN_MAP, half = (size * texel) / 2;
  const data = new Uint8Array(size * size * 4), best = new Float32Array(size * size).fill(Infinity);
  const R = MOUNTAIN.reach;
  for (const row of MOUNTAIN.enabled ? MOUNTAIN_STRETCHES : []) {
    const g = Math.round((row[0] / (MOUNTAIN_STYLES.length - 1)) * 255);
    for (let k = 1; k + 1 < row.length; k += 2) {
      const x = row[k], z = row[k + 1];
      for (let j = Math.floor((z - R + half) / texel); j <= Math.ceil((z + R + half) / texel); j++) {
        for (let i = Math.floor((x - R + half) / texel); i <= Math.ceil((x + R + half) / texel); i++) {
          if (i < 0 || j < 0 || i >= size || j >= size) continue;
          const n = j * size + i, d = Math.hypot((i + 0.5) * texel - half - x, (j + 0.5) * texel - half - z);
          if (d >= best[n]) continue;
          best[n] = d;
          data[n * 4] = Math.round(255 * Math.min(1, Math.max(0, (R - d) / (R - MOUNTAIN.full))));
          data[n * 4 + 1] = g;
        }
      }
    }
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
