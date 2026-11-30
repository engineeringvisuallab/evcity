// SEA ALL step S5-1 (HANDOFF_SEA_ALL_BN.md): 20 km x 30 km map, new sea on every side (headless, numbers only).
// Run: npx tsx scripts/sea-all-test.ts
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { insidePlayable, isChunkInRange, playableOvershoot, PLAY_BOX } from '../src/world/WorldGrid';
import { seaAllDistance, seabedHeight } from '../src/terrain/SeaAll';
import type { Noise2D } from '../src/terrain/Noise';

let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const SA = Config.world.seaAll;
SA.islands = false; // S5-3 islands are checked in scripts/sea-all-islands-test.ts; this test is about the bare sea floor
const SS = Config.world.southSea;
const gen = new TerrainGenerator(Config.world.seed);
const o = gen.makeSample();
const noise = (gen as unknown as { noise: Noise2D }).noise;
type S = { h: number; water: number; fx: number; fz: number };
const full = (x: number, z: number): S => { gen.sample(x, z, o); return { h: o.h, water: o.water, fx: o.fx, fz: o.fz }; };
const same = (a: S, b: S): boolean => a.h === b.h && (a.water === b.water || (Number.isNaN(a.water) && Number.isNaN(b.water))) && a.fx === b.fx && a.fz === b.fz;

// 1 bounds / chunk grid
ok(SA.enabled && SA.x1 - SA.x0 === 20_000 && SA.z1 - SA.z0 === 30_000, `map 20 km x 30 km (x ${SA.x0}..${SA.x1}, z ${SA.z0}..${SA.z1})`);
ok(PLAY_BOX.x0 === -10_000 && PLAY_BOX.x1 === 10_000 && PLAY_BOX.z0 === -10_000 && PLAY_BOX.z1 === 20_000, 'play box -10000..10000 x -10000..20000');
ok(insidePlayable(-9900, -9900) && insidePlayable(9900, 19900) && insidePlayable(9900, -9900) && insidePlayable(-9900, 19900) && insidePlayable(0, 0) && !insidePlayable(10100, 0) && !insidePlayable(0, -10100) && !insidePlayable(0, 20100) && !insidePlayable(-10100, 5000), 'insidePlayable: all four sides + corners');
const po = playableOvershoot(10100, 0, 0);
ok(Math.abs(po.x - 100) < 1e-9 && po.z === 0, `overshoot at the east edge = ${po.x} m`);
ok(isChunkInRange(-10, -10) && isChunkInRange(29, 49) && isChunkInRange(-10, 49) && isChunkInRange(29, -10) && isChunkInRange(0, 0) && !isChunkInRange(-13, 0) && !isChunkInRange(0, 52) && !isChunkInRange(32, 0), 'chunk range covers the whole map (+ margin rings)');
let n = 0;
for (let cz = -20; cz < 70; cz++) for (let cx = -20; cx < 50; cx++) if (isChunkInRange(cx, cz)) n++;
ok(n === (40 + 4) * (60 + 4), `chunk count ${n} (= 44 x 64 with the margin rings)`);

// 2 old square + old south sea identical with the switch off / on (full sample(): rivers, roads, pads, bridges)
let s = 4242;
const rnd = (): number => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const pts: [number, number][] = [];
for (let i = 0; i < 4000; i++) pts.push([(rnd() * 2 - 1) * 5000, -5000 + rnd() * 10000]); // old square
for (let i = 0; i < 2000; i++) pts.push([SS.x0 + rnd() * (SS.x1 - SS.x0), SS.z0 + rnd() * (SS.z1 - SS.z0)]); // old south sea
for (let i = 0; i < 500; i++) pts.push([(rnd() * 2 - 1) * 5000, -5000 + rnd() * 4]); // the very edges
for (let i = 0; i < 500; i++) pts.push([5000 - rnd() * 4, (rnd() * 2 - 1) * 5000]);
for (let i = 0; i < 500; i++) pts.push([-5000 + rnd() * 4, (rnd() * 2 - 1) * 5000]);
const on = pts.map(([x, z]) => full(x, z));
const baseOn = pts.map(([x, z]) => gen.baseHeightAt(x, z));
SA.enabled = false;
const off = pts.map(([x, z]) => full(x, z));
const baseOff = pts.map(([x, z]) => gen.baseHeightAt(x, z));
SA.enabled = true;
let bad = 0, maxd = 0;
for (let i = 0; i < pts.length; i++) { if (!same(on[i], off[i])) bad++; maxd = Math.max(maxd, Math.abs(on[i].h - off[i].h), Math.abs(baseOn[i] - baseOff[i])); }
ok(bad === 0 && maxd === 0, `old square + old south sea: ${pts.length} random points, full sample() identical with the new sea on / off (different: ${bad}, max h diff ${maxd})`);

// 3 outside: the rim slopes down, then flat deep sea
const far: [number, number][] = [];
for (let i = 0; i < 1500; i++) {
  const side = i % 4;
  const t = rnd(), u = SA.blend + rnd() * 4000;
  if (side === 0) far.push([SA.x0 + t * 20000, -5000 - u]); // north (u>blend beyond the core)
  else if (side === 1) far.push([5000 + u, -5000 + t * 25000]); // east
  else if (side === 2) far.push([-5000 - u, -5000 + t * 25000]); // west
  else far.push([SS.x0 + t * 10000, SS.z1 + u]); // south
}
let farBad = 0, farFlat = 0;
for (const [x, z] of far) {
  if (!insidePlayable(x, z)) continue;
  const r = full(x, z);
  if (seaAllDistance(x, z) >= SA.blend && (r.h !== seabedHeight(noise, x, z) || r.water !== 0 || r.h > -1)) farBad++;
}
ok(farBad === 0, `${far.length} points 700 m+ outside the old map: floor = seabedHeight(x, z) (always <= -1 m), sea water level 0 (bad ${farBad})`);
SA.seabed = false;
for (const [x, z] of far) { if (!insidePlayable(x, z)) continue; if (seaAllDistance(x, z) >= SA.blend && full(x, z).h !== SA.flatFloor) farFlat++; }
SA.seabed = true;
ok(farFlat === 0, `seabed = false: the flat ${SA.flatFloor} m floor of S5-1 (bad ${farFlat})`);

// 3b seabed: not one slope, shallow + deep + ridges / trenches (grid 100 m over the whole map outside the core)
{
  const band = [0, 0, 0, 0, 0, 0];
  let cnt = 0, mn = 0, mx = -1e9, sx = 0, sz = 0, sh = 0, sxx = 0, szz = 0, shh = 0, sxh = 0, szh = 0, steep = 0;
  for (let x = SA.x0; x <= SA.x1; x += 100) {
    for (let z = SA.z0; z <= SA.z1; z += 100) {
      if (seaAllDistance(x, z) < SA.blend) continue;
      const h = seabedHeight(noise, x, z), d = -h;
      cnt++; mn = Math.min(mn, h); mx = Math.max(mx, h);
      band[d < 5 ? 0 : d < 15 ? 1 : d < 30 ? 2 : d < 60 ? 3 : d < 100 ? 4 : 5]++;
      sx += x; sz += z; sh += h; sxx += x * x; szz += z * z; shh += h * h; sxh += x * h; szh += z * h;
      if (Math.abs(seabedHeight(noise, x + 20, z) - h) / 20 > 0.6) steep++;
    }
  }
  const cor = (a: number, b: number, aa: number, bb: number, ab: number): number => (ab / cnt - (a / cnt) * (b / cnt)) / Math.sqrt((aa / cnt - (a / cnt) ** 2) * (bb / cnt - (b / cnt) ** 2));
  const pc = band.map((v) => (100 * v / cnt).toFixed(1));
  console.log(`INFO seabed share (depth <5 / <15 / <30 / <60 / <100 / >=100 m): ${pc.join(' / ')} %, floor ${mn.toFixed(0)}..${mx.toFixed(1)} m, steep (>31 deg) ${steep} of ${cnt}`);
  ok(mx <= -1 && mn >= -140 && mn <= -125, `seabed range ${mn.toFixed(0)}..${mx.toFixed(1)} m (always <= -1, deepest about -140)`);
  ok(band[0] / cnt >= 0.01 && band[1] / cnt >= 0.05 && (band[4] + band[5]) / cnt >= 0.15 && band[3] / cnt >= 0.1, 'all bands exist: shallow 1-5 m, shelf, mid, deep 60-140 m');
  ok(Math.abs(cor(sx, sh, sxx, shh, sxh)) < 0.3 && Math.abs(cor(sz, sh, szz, shh, szh)) < 0.3, `no single slope: depth vs x ${cor(sx, sh, sxx, shh, sxh).toFixed(2)}, vs z ${cor(sz, sh, szz, shh, szh).toFixed(2)} (|r| < 0.3)`);
  ok(steep / cnt < 0.001, 'seabed has no cliffs (almost no slope over 31 deg)');
}

// 4 slope: walk outwards from the old edge at many places (switch on and off): the new layer must not make a cliff steeper than the old ground itself
let maxSlope = 0, maxJump = 0, maxOldJump = 0, riverOut = 0, landOut = 0;
const walks: [number, number, number, number][] = [];
for (let i = 0; i < 60; i++) { const t = -4800 + i * 160; walks.push([t, -5000, 0, -1], [5000, t, 1, 0], [-5000, t, -1, 0]); }
for (let i = 0; i < 20; i++) { const t = -4800 + i * 480; walks.push([t, 15000, 0, 1]); }
const walk = (x0: number, z0: number, dx: number, dz: number, count: boolean): number => {
  let prev = full(x0, z0).h, worst = 0;
  for (let d = 5; d <= SA.blend + 100; d += 5) {
    const r = full(x0 + dx * d, z0 + dz * d);
    worst = Math.max(worst, Math.abs(r.h - prev));
    if (count) {
      maxSlope = Math.max(maxSlope, Math.abs(r.h - prev) / 5);
      if (Number.isFinite(r.water) && r.water !== 0) riverOut++;
      if (d >= SA.blend && r.h > 0) landOut++;
    }
    prev = r.h;
  }
  return worst;
};
for (const [x0, z0, dx, dz] of walks) maxJump = Math.max(maxJump, walk(x0, z0, dx, dz, true));
SA.enabled = false;
for (const [x0, z0, dx, dz] of walks) maxOldJump = Math.max(maxOldJump, walk(x0, z0, dx, dz, false));
SA.enabled = true;
ok(maxJump <= maxOldJump + 0.5, `no new cliff: steepest step ${maxJump.toFixed(2)} m per 5 m with the new sea (old ground alone: ${maxOldJump.toFixed(2)}); steepest slope ${(maxSlope * 100).toFixed(0)} % = ${(Math.atan(maxSlope) * 180 / Math.PI).toFixed(0)} deg`);
ok(landOut === 0, 'no land left 700 m outside the old map');
console.log(`INFO non-sea water samples in the slope strip: ${riverOut}`);

console.log(fails === 0 ? 'ALL PASS' : `${fails} FAIL`);
process.exit(fails === 0 ? 0 : 1);
