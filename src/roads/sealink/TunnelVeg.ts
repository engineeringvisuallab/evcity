// 2026-12-12: NOTHING GROWS WHERE A ROAD TUNNEL IS OPEN TO THE SKY OR THE COVER IS THIN.
// The terrain is cut open over a road tunnel wherever the hill surface is inside the tube's height range (roadTunnelHoles), so a tree or a grass tuft that
// stood on the old ground height ended up inside the tunnel mouth / in the cut. A tree / grass spot is refused when it is near a tunnel box (along the tunnel
// and across it, `reach` m beyond the portal wings) AND its ground is not much higher than the tunnel roof. Deep under a high hill the cover is thick, so the
// hill keeps its forest. Pure maths (the chunk worker calls it), no three.js.
import type { TerrainGenerator } from '../../terrain/TerrainGenerator';
import type { TerrainSample } from '../../terrain/Lakes';
import type { HoleBox } from '../../rail/RailTunnel';
import { roadTunnelHoles } from './RoadTunnel';

const CELL = 64;
/** Metres beyond the tunnel box (head wall wings, cut slopes) where nothing is planted. */
const REACH = 10;
/** Planting is refused up to this many metres of ground above the tunnel roof (thin cover). */
const COVER = 4;

interface Index { boxes: HoleBox[]; cells: Map<number, number[]>; sample: TerrainSample }

const cache = new WeakMap<object, Index | null>();
const ckey = (cx: number, cz: number): number => cx * 100003 + cz;

function indexOf(gen: TerrainGenerator): Index | null {
  const hit = cache.get(gen);
  if (hit !== undefined) return hit;
  const boxes = gen.roads.tunnels.length > 0 ? roadTunnelHoles(gen.roads) : [];
  if (boxes.length === 0) { cache.set(gen, null); return null; }
  const cells = new Map<number, number[]>();
  boxes.forEach((b, id) => {
    const r = Math.hypot(b.hl, b.hw) + REACH + 1;
    for (let cz = Math.floor((b.z - r) / CELL); cz <= Math.floor((b.z + r) / CELL); cz++) {
      for (let cx = Math.floor((b.x - r) / CELL); cx <= Math.floor((b.x + r) / CELL); cx++) {
        const k = ckey(cx, cz);
        const l = cells.get(k);
        if (l) l.push(id); else cells.set(k, [id]);
      }
    }
  });
  const idx: Index = { boxes, cells, sample: gen.makeSample() };
  cache.set(gen, idx);
  return idx;
}

/** True when a tree / grass tuft / shrub at world (x, z) must not be planted because of a road tunnel (open cut, portal, thin cover). */
export function tunnelNoPlant(gen: TerrainGenerator, x: number, z: number): boolean {
  const idx = indexOf(gen);
  if (!idx) return false;
  const list = idx.cells.get(ckey(Math.floor(x / CELL), Math.floor(z / CELL)));
  if (!list) return false;
  let ground = NaN;
  for (const id of list) {
    const b = idx.boxes[id];
    const rx = x - b.x, rz = z - b.z;
    const u = rx * b.dx + rz * b.dz;
    const w = -rx * b.dz + rz * b.dx;
    if (Math.abs(u) > b.hl + REACH || Math.abs(w) > b.hw + REACH) continue;
    if (Number.isNaN(ground)) { gen.sample(x, z, idx.sample); ground = idx.sample.h; }
    if (ground >= b.yLo && ground <= b.yHi + COVER) return true;
  }
  return false;
}
