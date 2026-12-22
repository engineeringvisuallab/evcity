// RS-3a: npx tsx scripts/rail-building-check.ts -> buildings closer than 6 m to the track of the changed lines
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { BUILDING_PLACEMENTS } from '../src/buildings/Placements';
import { FILL_PLACEMENTS } from '../src/buildings/PlacementsFill';
import { DRAWN_FILL_PLACEMENTS } from '../src/buildings/PlacementsResidential';
const g: any = new TerrainGenerator(Config.world.seed);
const hand = new Set<any>(BUILDING_PLACEMENTS);
const out: string[] = [];
for (const b of new Set<any>([...BUILDING_PLACEMENTS, ...FILL_PLACEMENTS, ...DRAWN_FILL_PLACEMENTS])) {
  const r = Math.hypot(b.W ?? 10, b.D ?? 10) / 2;
  let best = 1e9, which = '';
  for (const e of g.rail.edges.filter((q: any) => ['south-1', 'south-2', 'ring-south', 'north-1', 'ring-north', 'ring-northeast'].includes(q.id))) for (let i = 0; i + 1 < e.xs.length; i++) {
    const bx = e.xs[i + 1] - e.xs[i], bz = e.zs[i + 1] - e.zs[i];
    const t = Math.max(0, Math.min(1, ((b.x - e.xs[i]) * bx + (b.z - e.zs[i]) * bz) / (bx * bx + bz * bz || 1)));
    const d = Math.hypot(b.x - e.xs[i] - bx * t, b.z - e.zs[i] - bz * t) - r;
    if (d < best) { best = d; which = e.id; }
  }
  if (best < 6) out.push(`${hand.has(b) ? 'HAND' : 'fill'} ${b.id}|${b.x}|${b.z} ${best.toFixed(1)} m ${which}`);
}
console.log(out.join('\n')); console.log(out.length, 'near track');
