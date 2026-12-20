// RIVER PLAN scan (data only): heights around the old airport + main river path. npx tsx scripts/river-plan-scan.ts
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
const g = new TerrainGenerator(Config.world.seed);
const S = g.makeSample();
const H = (x: number, z: number) => { g.sample(x, z, S); return S.h; };
// heights grid (step 250) x 500..5000, z -5000..-2500
console.log('HEIGHT GRID (rows z, cols x) step 250');
const xs: number[] = []; for (let x = 0; x <= 5000; x += 250) xs.push(x);
console.log('x:   ' + xs.map((x) => String(x).padStart(5)).join(''));
for (let z = -5000; z <= -2000; z += 250) console.log(String(z).padStart(5) + ' ' + xs.map((x) => String(Math.round(H(x, z))).padStart(5)).join(''));
const segs = g.rivers.segments;
console.log('segments', segs.length, 'waterfalls', g.rivers.stats.waterfalls);
// segments within the airport window
const near = segs.filter((s) => s.ax > 1200 && s.ax < 4800 && s.az < -2500);
console.log('segments in NE window', near.length);
for (const s of near.filter((_, i) => i % 3 === 0).slice(0, 60)) console.log(`(${s.ax.toFixed(0)},${s.az.toFixed(0)})->(${s.bx.toFixed(0)},${s.bz.toFixed(0)}) ws ${s.wsA.toFixed(1)}->${s.wsB.toFixed(1)} hw ${s.hwA.toFixed(1)}->${s.hwB.toFixed(1)} steps ${s.steps}`);
const wf = segs.filter((s) => s.steps > 0).map((s) => `(${s.ax.toFixed(0)},${s.az.toFixed(0)}) steps ${s.steps}`);
console.log('waterfall segs', wf.length, wf.slice(0, 40).join(' | '));
process.exit(0);
