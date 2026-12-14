/**
 * পাহাড়ি রাস্তা (mountain valley road): extra copies of the EXISTING trees and rocks along a stretch of road R2-2 in the northern hills.
 * Only adds instances (appended after the normal ones): terrain, road, existing trees / rocks and their indices are not changed.
 * Switch off: PAHARI.enabled = false.
 */
import { Config } from '../core/Config';
import type { TerrainGenerator } from '../terrain/TerrainGenerator';
import { chunkOriginX, chunkOriginZ } from '../world/WorldGrid';
import { hash2D, mulberry32 } from './../world/Seed';
import { RockKind, TreeKind, TREE_STRIDE, type TreeChunkData } from './TreeTypes';

export const PAHARI = { enabled: true, road: 'R2-2', from: 0, to: 1200 };

interface Item { rock: boolean; kind: number; x: number; y: number; z: number; scale: number; yaw: number; tint: number }

export class PahariCorridor {
  private items: Item[] | null = null;
  constructor(private readonly gen: TerrainGenerator, private readonly seed: number) {}

  /** The whole corridor (made once, same result in every worker). */
  all(): Item[] {
    if (this.items) return this.items;
    const out: Item[] = (this.items = []);
    const road = PAHARI.enabled ? this.gen.roads.roads.find((r) => r.name === PAHARI.road) : undefined;
    if (!road) return out;
    const s = this.gen.makeSample();
    const mask = new Float32Array(2);
    const height = (x: number, z: number) => (this.gen.sample(x, z, s), s.h);
    /** Add one object if its whole footprint (radius `clear`) is off every road and out of water. */
    const add = (rock: boolean, kind: number, x: number, z: number, scale: number, clear: number, yaw: number, tint: number) => {
      for (let a = 0; a < 9; a++) {
        const d = a === 8 ? 0 : clear;
        this.gen.roads.vegMaskAt(x + Math.cos((a * Math.PI) / 4) * d, z + Math.sin((a * Math.PI) / 4) * d, 1, mask);
        if (mask[1] > 0.01) return;
      }
      const h = height(x, z);
      if (!Number.isNaN(s.water) && h < s.water + 1) return;
      out.push({ rock, kind, x, z, y: rock ? h - 0.35 * scale : h - 0.15, scale, yaw, tint });
    };
    const rng = mulberry32(hash2D(this.seed ^ 0x9a4a, 101, 1));
    const step = road.length / (road.xs.length - 1);
    const edge = road.halfWidth + road.shoulder;
    let next = PAHARI.from;
    let row = 0;
    for (let i = 0; i < road.xs.length && i * step <= PAHARI.to; i++) {
      if (i * step < next) continue;
      next += 6;
      row++;
      if (Math.abs(road.ys[i]! - road.hNat[i]!) > 8) continue; // high bridge / deep cut: leave it
      const x = road.xs[i]!, z = road.zs[i]!, nx = road.nx[i]!, nz = road.nz[i]!;
      const uphill = height(x + nx * 40, z + nz * 40) >= height(x - nx * 40, z - nz * 40) ? 1 : -1;
      for (const side of [1, -1]) {
        // poplar rows close to the road, with open gaps so the mountain shows through
        if ((row + (side > 0 ? 0 : 9)) % 22 < 15) {
          const d = side * (edge + 8 + rng() * 3);
          add(false, rng() < 0.75 ? TreeKind.debdaru : TreeKind.slender, x + nx * d, z + nz * d, 0.8 + rng() * 0.4, 1.5, rng() * 6.28, 0.8 + rng() * 0.3);
        }
      }
      // rocky cliff on the uphill side: three staggered tiers of big boulders and slabs
      if (row % 2 === 0) {
        for (let tier = 0; tier < 3; tier++) {
          const scale = 4 + tier * 1.5 + rng() * 3.5;
          const d = uphill * (edge + 9 + scale * 1.2 + tier * 9 + rng() * 4);
          add(true, rng() < 0.45 ? RockKind.slab : RockKind.round, x + nx * d, z + nz * d, scale, scale * 1.3, rng() * 6.28, 0.75 + rng() * 0.35);
        }
      }
    }
    return out;
  }

  /** Append the corridor objects that stand in chunk (cx, cz) to its tree / rock lists. */
  addTo(cx: number, cz: number, trees: TreeChunkData, rocks: TreeChunkData): void {
    const S = Config.world.chunkSize;
    const ox = chunkOriginX(cx), oz = chunkOriginZ(cz);
    const extra = new Map<string, number[]>();
    for (const it of this.all()) {
      if (it.x < ox || it.x >= ox + S || it.z < oz || it.z >= oz + S) continue;
      const key = `${it.rock ? 'r' : 't'}${it.kind}`;
      let l = extra.get(key);
      if (!l) extra.set(key, (l = []));
      l.push(it.x - ox, it.y, it.z - oz, it.scale, it.yaw, it.tint);
    }
    for (const [key, l] of extra) {
      const lists = key[0] === 'r' ? rocks : trees;
      const k = Number(key.slice(1));
      const old = lists[k]!;
      if (l.length % TREE_STRIDE !== 0) continue;
      const merged = new Float32Array(old.length + l.length);
      merged.set(old);
      merged.set(l, old.length);
      lists[k] = merged;
    }
  }
}
