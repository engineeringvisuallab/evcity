// Geotechnical site G1a: finds the best level spot for the site pad inside 'eng-geotech' (headless, NO src/ change).
//   npx tsx scripts/geotech-find-pad.ts
//   optional: PAD_W=240 PAD_D=170 BLEND=110 npx tsx scripts/geotech-find-pad.ts
// Prints the 8 best pad centres (lowest relief / slope, no main road on the pad), the roads that cross the area edge (gate candidates), and the fence gap.
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { ENGINEERING_BY_ID } from '../src/city/EngineeringZones';
import { RoadHash, buildFenceLayout } from '../src/city/EngineeringFence';

const PAD_W = Number(process.env.PAD_W ?? 240); // local x (east-west), m
const PAD_D = Number(process.env.PAD_D ?? 170); // local z (north-south), m
const BLEND = Number(process.env.BLEND ?? 110); // grading skirt (m): eng-geotech is a steep hill, it needs a long one
const STEP = 20;

const a = ENGINEERING_BY_ID.get('eng-geotech')!;
const g = new TerrainGenerator(Config.world.seed);
const sc = g.makeSample();
const s2 = g.makeSample();
const hx = PAD_W / 2, hz = PAD_D / 2;

console.log(`eng-geotech x ${a.x0}..${a.x1}  z ${a.z0}..${a.z1}  pad ${PAD_W} x ${PAD_D}  skirt ${BLEND}`);

// main road points that lie in or near the area
const pts: { x: number; z: number; name: string }[] = [];
for (const r of g.roads.roads) for (let i = 0; i < r.xs.length; i++) {
  if (r.xs[i] > a.x0 - 200 && r.xs[i] < a.x1 + 200 && r.zs[i] > a.z0 - 200 && r.zs[i] < a.z1 + 200) pts.push({ x: r.xs[i], z: r.zs[i], name: r.name });
}
console.log(`main road points within 200 m of the area: ${pts.length}`);

type Cand = { x: number; z: number; relief: number; slope: number; wet: number; road: number; score: number };
const cands: Cand[] = [];
for (let cz = a.z0 + hz + BLEND; cz <= a.z1 - hz - BLEND; cz += STEP) {
  for (let cx = a.x0 + hx + BLEND; cx <= a.x1 - hx - BLEND; cx += STEP) {
    let lo = 1e9, hi = -1e9, sl = 0, n = 0, wet = 0;
    for (let z = cz - hz; z <= cz + hz; z += 10) {
      for (let x = cx - hx; x <= cx + hx; x += 10) {
        g.sampleNatural(x, z, sc);
        g.sampleNatural(x + 5, z, s2);
        const h1 = s2.h;
        g.sampleNatural(x, z + 5, s2);
        sl += Math.hypot(h1 - sc.h, s2.h - sc.h) / 5;
        lo = Math.min(lo, sc.h);
        hi = Math.max(hi, sc.h);
        if (!Number.isNaN(sc.water) && sc.h <= sc.water + 0.5) wet++;
        n++;
      }
    }
    let road = 1e9;
    for (const p of pts) {
      const dx = Math.max(Math.abs(p.x - cx) - hx, 0), dz = Math.max(Math.abs(p.z - cz) - hz, 0);
      road = Math.min(road, Math.hypot(dx, dz));
    }
    const relief = hi - lo, slope = sl / n;
    // a main road on the pad or its skirt is the worst case (the skirt would cut the road)
    const score = relief + 40 * slope + (road < BLEND + 12 ? 1000 : 0) + (wet / n > 0.02 ? 1000 : 0);
    cands.push({ x: cx, z: cz, relief, slope, wet: wet / n, road, score });
  }
}
cands.sort((p, q) => p.score - q.score);
console.log(`\n${cands.length} candidate centres tested. Best 8 (relief = high - low ground over the pad, m):`);
console.log('   x       z     relief  slope   water%  road gap (m)');
for (const c of cands.slice(0, 8)) {
  console.log(`${String(Math.round(c.x)).padStart(6)} ${String(Math.round(c.z)).padStart(7)}  ${c.relief.toFixed(1).padStart(6)}  ${c.slope.toFixed(3).padStart(6)}  ${(c.wet * 100).toFixed(0).padStart(5)}  ${c.road > 1e8 ? 'none near' : Math.round(c.road)}`);
}

// where a main road crosses the area edge: the gate goes there
console.log('\nroads crossing the area edge (gate candidates):');
let found = 0;
for (const r of g.roads.roads) {
  for (let i = 1; i < r.xs.length; i++) {
    const inA = (k: number) => r.xs[k] >= a.x0 && r.xs[k] <= a.x1 && r.zs[k] >= a.z0 && r.zs[k] <= a.z1;
    if (inA(i) !== inA(i - 1)) {
      const x = r.xs[i], z = r.zs[i];
      const side = Math.abs(x - a.x0) < Math.abs(x - a.x1) && Math.min(Math.abs(x - a.x0), Math.abs(x - a.x1)) < Math.min(Math.abs(z - a.z0), Math.abs(z - a.z1)) ? 'W' : Math.min(Math.abs(x - a.x1), Math.abs(x - a.x0)) < Math.min(Math.abs(z - a.z0), Math.abs(z - a.z1)) ? 'E' : Math.abs(z - a.z0) < Math.abs(z - a.z1) ? 'N' : 'S';
      console.log(`  ${r.name}: near x ${Math.round(x)}, z ${Math.round(z)}  (edge ${side})`);
      found++;
    }
  }
}
if (found === 0) console.log('  none: the fence is closed all round, so this step also needs an ENGINEERING_GATES entry (like eng-mining)');

const lay = buildFenceLayout(a, new RoadHash(g.roads.roads));
console.log(`\nfence gap now: ${Math.round(lay.gapLength)} m of ${Math.round(lay.perimeter)} m`);
