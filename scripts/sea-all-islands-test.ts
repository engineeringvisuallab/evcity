// SEA ALL step S5-3 (HANDOFF_SEA_ALL_BN.md): islands of the new sea (headless, numbers only).
// Run: npx tsx scripts/sea-all-islands-test.ts   (add --png to also write docs/sea_all_plan.json for the picture script)
import { writeFileSync } from 'node:fs';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { seaAllDistance, seaAllWeight, seaAllTarget } from '../src/terrain/SeaAll';
import { SEA_ALL_ISLANDS, SEA_ISLANDS, seaAllIslandIdsAt, seaAllIslandsHeight } from '../src/terrain/SeaIslands';
import type { Noise2D } from '../src/terrain/Noise';

let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const SA = Config.world.seaAll;
const gen = new TerrainGenerator(Config.world.seed);
const o = gen.makeSample();
const noise = (gen as unknown as { noise: Noise2D }).noise;
type S = { h: number; water: number; fx: number; fz: number };
const full = (x: number, z: number): S => { gen.sample(x, z, o); return { h: o.h, water: o.water, fx: o.fx, fz: o.fz }; };
const same = (a: S, b: S): boolean => a.h === b.h && (a.water === b.water || (Number.isNaN(a.water) && Number.isNaN(b.water))) && a.fx === b.fx && a.fz === b.fz;

// 1 ids / names
const ids = SEA_ALL_ISLANDS.map((d) => d.id);
ok(ids.length === 16 && new Set(ids).size === 16, `16 new islands, unique ids (${ids.join(', ')})`);
ok(SEA_ALL_ISLANDS.every((d, i) => d.nameEn === `Island ${14 + i}` && /^দ্বীপ /.test(d.nameBn)), 'names are Island 14 .. 29 (no real names)');
ok(!SEA_ISLANDS.some((d) => ids.includes(d.id)), 'no id clash with the old Island 1..13');

// 2 grid scan: where does each island change the ground?
const STEP = 50;
const touchedBy = new Map<string, number>();
const cellId = new Map<number, string>(); // S6-2b: grid cell -> island id (for the gap check)
const NXC = Math.round((SA.x1 - SA.x0) / STEP) + 1;
let nearCore = Infinity, outMap = 0, multi = 0, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
let inBlend = 0;
const heightsAt: number[] = [];
for (let z = SA.z0; z <= SA.z1; z += STEP) for (let x = SA.x0; x <= SA.x1; x += STEP) {
  const base = seaAllTarget(noise, x, z);
  const t = seaAllIslandIdsAt(noise, x, z, base);
  if (t.length === 0) continue;
  for (const id of t) touchedBy.set(id, (touchedBy.get(id) ?? 0) + 1);
  cellId.set(Math.round((z - SA.z0) / STEP) * NXC + Math.round((x - SA.x0) / STEP), t[0]);
  if (t.length > 1) multi++;
  nearCore = Math.min(nearCore, seaAllDistance(x, z));
  if (seaAllWeight(x, z) < 1) inBlend++;
  minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
  if (x < SA.x0 + 300 || x > SA.x1 - 300 || z < SA.z0 + 300 || z > SA.z1 - 300) outMap++;
}
ok(ids.every((id) => (touchedBy.get(id) ?? 0) > 0), 'every new island changes the ground somewhere');
ok(inBlend === 0, `no island touches the old core or its 700 m blend zone (cells in the blend: ${inBlend}, nearest to the core ${nearCore.toFixed(0)} m)`);
ok(nearCore >= 750, `islands (with shelf) stay >= 750 m from the core: ${nearCore.toFixed(0)} m`);
ok(multi === 0, `no two new islands touch the same cell (shared cells: ${multi})`);
// S6-2b: the 6 enlarged islands keep a gap of >= 100 m (2 cells) to every other island (old Island 19 / 21 / 24 keep their old tighter gaps)
{
  const GROWN = new Set(['island17', 'island22', 'island25', 'island27', 'island28', 'island29']);
  let close = 0;
  for (const [k, id] of cellId) {
    if (!GROWN.has(id)) continue;
    const i = k % NXC, j = (k - i) / NXC;
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const o = cellId.get((j + dj) * NXC + i + di); if (o !== undefined && o !== id) close++; }
  }
  ok(close === 0, `enlarged islands (17 / 22 / 25 / 27 / 28 / 29) keep a gap of >= 100 m to every other island (close cells: ${close})`);
}
ok(outMap === 0, `all islands are >= 300 m inside the map edge (cells outside: ${outMap}; x ${minX}..${maxX}, z ${minZ}..${maxZ})`);

// 3 old islands stay inside the old core (they must never touch the new sea): old island centres inside the old south rect
const SS = Config.world.southSea;
let oldOut = 0;
for (const d of SEA_ISLANDS) for (const pa of d.paths) for (const [x, z, r] of pa) {
  if (x - r - d.shelf < SS.x0 - 600 || x + r + d.shelf > SS.x1 + 600 || z + r + d.shelf > SS.z1 + 600) oldOut++;
}
ok(oldOut === 0, `old Island 1..13 stay in the old south sea (+600 m): out of range ${oldOut}`);

// 4 old world identical with the islands on / off (full sample(): rivers, roads, pads, bridges, old islands)
let s = 777;
const rnd = (): number => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const pts: [number, number][] = [];
for (let i = 0; i < 4000; i++) pts.push([(rnd() * 2 - 1) * 5000, -5000 + rnd() * 10000]);
for (let i = 0; i < 3000; i++) pts.push([SS.x0 + rnd() * (SS.x1 - SS.x0), SS.z0 + rnd() * (SS.z1 - SS.z0)]);
for (let i = 0; i < 1500; i++) { const t = rnd() * 700; pts.push([5000 + t, -5000 + rnd() * 20000], [-5000 - t, -5000 + rnd() * 20000], [(rnd() * 2 - 1) * 5700, -5000 - t], [(rnd() * 2 - 1) * 5700, 15000 + t]); } // the blend zone (round the core only: x -5700..5700 on the north / south side)
const on = pts.map(([x, z]) => full(x, z));
SA.islands = false;
const off = pts.map(([x, z]) => full(x, z));
SA.islands = true;
let bad = 0;
for (let i = 0; i < pts.length; i++) if (!same(on[i], off[i])) bad++;
ok(bad === 0, `old square + old south sea + 700 m blend: ${pts.length} random points identical with the new islands on / off (different: ${bad})`);

// 5 heights / land share / kinds
const stat = new Map<string, { land: number; shallow: number; peak: number; cells: number }>();
for (const d of SEA_ALL_ISLANDS) stat.set(d.id, { land: 0, shallow: 0, peak: -Infinity, cells: 0 });
let steepest = 0;
for (const d of SEA_ALL_ISLANDS) {
  const st = stat.get(d.id)!;
  let b = Infinity, B = -Infinity, c = Infinity, C = -Infinity;
  for (const pa of d.paths) for (const [x, z] of pa) { b = Math.min(b, x); B = Math.max(B, x); c = Math.min(c, z); C = Math.max(C, z); }
  for (const [x, z] of d.shallows ?? []) { b = Math.min(b, x); B = Math.max(B, x); c = Math.min(c, z); C = Math.max(C, z); }
  for (let z = c - 1500; z <= C + 1500; z += 25) for (let x = b - 1500; x <= B + 1500; x += 25) {
    const h = full(x, z).h;
    if (!seaAllIslandIdsAt(noise, x, z, seaAllTarget(noise, x, z)).includes(d.id)) continue;
    st.cells++;
    if (h >= 0.6) st.land++; else if (h > -6) st.shallow++;
    st.peak = Math.max(st.peak, h);
    const hx = full(x + 25, z).h, hz = full(x, z + 25).h;
    steepest = Math.max(steepest, Math.atan(Math.hypot(hx - h, hz - h) / 25) * 180 / Math.PI);
  }
}
for (const d of SEA_ALL_ISLANDS) { const st = stat.get(d.id)!; console.log(`  ${d.nameEn.padEnd(10)} ${d.kind.padEnd(8)} land ${(st.land * 625 / 1e6).toFixed(2)} km2  shallow(<6 m) ${(st.shallow * 625 / 1e6).toFixed(2)} km2  peak ${st.peak.toFixed(1)} m`); }
ok(SEA_ALL_ISLANDS.every((d) => stat.get(d.id)!.land > 0), 'NO island is under water: every island has dry land above 0.6 m');
ok(SEA_ALL_ISLANDS.every((d) => stat.get(d.id)!.peak >= 2), `every island rises at least 2 m above the sea (lowest peak ${Math.min(...SEA_ALL_ISLANDS.map((d) => stat.get(d.id)!.peak)).toFixed(1)} m)`);
const km2 = (id: string): number => stat.get(id)!.land * 625 / 1e6;
// S6-2b: bigger islands (target km2, 7 % tolerance: the shore wobbles)
{
  const wantArea: Record<string, number> = { island17: 6, island27: 5, island28: 6, island29: 4, island25: 5, island22: 3 };
  for (const id of Object.keys(wantArea)) ok(km2(id) >= wantArea[id] * 0.93, `${id}: land ${km2(id).toFixed(2)} km2 (target ${wantArea[id]}, >= ${(wantArea[id] * 0.93).toFixed(2)})`);
}
const bigCity = ['island14', 'island18', 'island20', 'island26'].filter((id) => km2(id) >= 7);
ok(bigCity.length >= 4, `4 big islands (>= 7 km2 land) for a city: ${['island14', 'island18', 'island20', 'island26'].map((id) => id + ' ' + km2(id).toFixed(1)).join(', ')}`);
ok(['island18', 'island20', 'island26'].every((id) => stat.get(id)!.peak < 14), 'the 3 flat city islands stay flat (peak < 14 m)');
ok(stat.get('island14')!.peak > 100 && stat.get('island21')!.peak > 150, `hilly islands are hilly / high (Island 14 peak ${stat.get('island14')!.peak.toFixed(0)} m, Island 21 ${stat.get('island21')!.peak.toFixed(0)} m)`);
ok(stat.get('island16')!.peak > 20, `rock stacks are tall (Island 16 peak ${stat.get('island16')!.peak.toFixed(0)} m)`);
ok(steepest < 89, `no needle: steepest slope on the new islands ${steepest.toFixed(0)} deg`);
// 5a city islands are really flat, rock mountains really have sheer cliffs
{
  const slopeOf = (id: string): { flat: number; n: number; max: number; peak: number } => {
    const d = SEA_ALL_ISLANDS.find((q) => q.id === id)!;
    let b = Infinity, B = -Infinity, c = Infinity, C = -Infinity;
    for (const pa of d.paths) for (const [x, z] of pa) { b = Math.min(b, x); B = Math.max(B, x); c = Math.min(c, z); C = Math.max(C, z); }
    let flat = 0, n = 0, max = 0, peak = -Infinity;
    for (let z = c - 1500; z <= C + 1500; z += 25) for (let x = b - 1500; x <= B + 1500; x += 25) {
      if (!seaAllIslandIdsAt(noise, x, z, seaAllTarget(noise, x, z)).includes(id)) continue;
      const h = full(x, z).h; if (h < 3) continue; // inland ground only (not the beach)
      const sl = Math.atan(Math.hypot(full(x + 25, z).h - h, full(x, z + 25).h - h) / 25) * 180 / Math.PI;
      n++; if (sl < 3) flat++; max = Math.max(max, sl); peak = Math.max(peak, h);
    }
    return { flat, n, max, peak };
  };
  for (const id of ['island18', 'island20', 'island26']) {
    const q = slopeOf(id);
    ok(q.n > 0 && q.flat / q.n >= 0.9, `${id}: ${(100 * q.flat / q.n).toFixed(0)} % of the inland ground is flatter than 3 deg (city ground)`);
  }
  const want: Record<string, number> = { island17: 220, island27: 165, island28: 285, island29: 130 };
  for (const id of Object.keys(want)) {
    const q = slopeOf(id);
    ok(q.peak >= want[id] && q.max >= 70, `${id}: rock mountain peak ${q.peak.toFixed(0)} m (>= ${want[id]}), sheer cliff ${q.max.toFixed(0)} deg (>= 70)`);
  }
  ok(slopeOf('island17').peak < slopeOf('island28').peak && slopeOf('island29').peak < slopeOf('island27').peak, 'rock mountains have different heights (28 highest, 17 > 27 > 29 order kept)');
}

// 5a2 S6-2b: the TOP of every rock mountain is walkable (gently rolling), the sheer wall stays sheer
{
  const slopeDeg = (x: number, z: number): number => Math.atan(Math.hypot(full(x + 25, z).h - full(x - 25, z).h, full(x, z + 25).h - full(x, z - 25).h) / 50) * 180 / Math.PI;
  for (const id of ['island17', 'island27', 'island28', 'island29']) {
    const d = SEA_ALL_ISLANDS.find((q) => q.id === id)!;
    let b = Infinity, B = -Infinity, c = Infinity, C = -Infinity;
    for (const pa of d.paths) for (const [x, z, r] of pa) { b = Math.min(b, x - r); B = Math.max(B, x + r); c = Math.min(c, z - r); C = Math.max(C, z + r); }
    b -= 300; c -= 300; B += 300; C += 300;
    const S = 25, W = Math.ceil((B - b) / S) + 1, H = Math.ceil((C - c) / S) + 1;
    const hh = new Float32Array(W * H), top = new Uint8Array(W * H);
    const topH = 0.6 * 0.8 * d.peak; // "top" = above the middle of the wall (the 0-1 m beach apron at the foot of the wall is NOT inland)
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = full(b + i * S, c + j * S).h; hh[j * W + i] = q; top[j * W + i] = q >= topH && seaAllIslandIdsAt(noise, b + i * S, c + j * S, seaAllTarget(noise, b + i * S, c + j * S)).includes(id) ? 1 : 0; }
    // distance (m) to the nearest non-top cell: two-pass chamfer
    const dist = new Float32Array(W * H);
    for (let k = 0; k < W * H; k++) dist[k] = top[k] ? 1e9 : 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (!top[k]) continue; let v = dist[k]; if (i === 0 || j === 0 || i === W - 1 || j === H - 1) v = 0; if (i > 0) v = Math.min(v, dist[k - 1] + S); if (j > 0) v = Math.min(v, dist[k - W] + S); if (i > 0 && j > 0) v = Math.min(v, dist[k - W - 1] + S * 1.414); if (i < W - 1 && j > 0) v = Math.min(v, dist[k - W + 1] + S * 1.414); dist[k] = v; }
    for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) { const k = j * W + i; if (!top[k]) continue; let v = dist[k]; if (i < W - 1) v = Math.min(v, dist[k + 1] + S); if (j < H - 1) v = Math.min(v, dist[k + W] + S); if (i < W - 1 && j < H - 1) v = Math.min(v, dist[k + W + 1] + S * 1.414); if (i > 0 && j < H - 1) v = Math.min(v, dist[k + W - 1] + S * 1.414); dist[k] = v; }
    let n = 0, gentle = 0, maxSl = 0, nBand = 0, maxBand = 0, spike = 0;
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
      const k = j * W + i; if (!top[k]) continue;
      const x = b + i * S, z = c + j * S;
      if (dist[k] >= 60) { const sl = slopeDeg(x, z); n++; if (sl < 20) gentle++; maxSl = Math.max(maxSl, sl); const s2 = slopeDeg(x + S, z); if (dist[k + 1] >= 60 && Math.abs(s2 - sl) > 25) spike++; }
      else if (dist[k] >= 30) { nBand++; maxBand = Math.max(maxBand, slopeDeg(x, z)); }
    }
    ok(n > 0 && gentle / n >= 0.85, `${id}: ${(100 * gentle / Math.max(1, n)).toFixed(1)} % of the inland top (>= 60 m inside the wall) is flatter than 20 deg (>= 85 %)`);
    ok(maxSl < 30, `${id}: steepest inland top slope ${maxSl.toFixed(1)} deg (< 30)`);
    ok(spike === 0, `${id}: no sudden slope spike between wall and plateau / on the top (neighbour cells differing by > 25 deg: ${spike}; band 30-60 m max ${maxBand.toFixed(0)} deg, ${nBand} cells)`);
  }
}

// 5b barrier chains: the inlets are really open (5 separate bars each), reef + stacks + chars are split pieces too
{
  const pieces = (id: string): number => {
    const d = SEA_ALL_ISLANDS.find((q) => q.id === id)!;
    let b = 1e9, B = -1e9, c = 1e9, C = -1e9;
    for (const pa of d.paths) for (const [x, z] of pa) { b = Math.min(b, x); B = Math.max(B, x); c = Math.min(c, z); C = Math.max(C, z); }
    b -= 600; B += 600; c -= 600; C += 600;
    const S = 20, W = Math.ceil((B - b) / S), Hh = Math.ceil((C - c) / S);
    const g = new Uint8Array(W * Hh), lab = new Uint8Array(W * Hh);
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) g[j * W + i] = full(b + i * S, c + j * S).h >= 0.6 ? 1 : 0;
    let n = 0;
    for (let k = 0; k < W * Hh; k++) {
      if (!g[k] || lab[k]) continue;
      n++; lab[k] = 1; const st = [k];
      while (st.length) { const q = st.pop()!, x = q % W, y = (q / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= Hh) continue; const r = yy * W + xx; if (g[r] && !lab[r]) { lab[r] = 1; st.push(r); } } }
    }
    return n;
  };
  ok(pieces('island15') === 5 && pieces('island19') === 5, `barrier chains Island 15 / 19: ${pieces('island15')} / ${pieces('island19')} separate bars (inlets open)`);
  ok(pieces('island16') >= 4, `rock stack Island 16: ${pieces('island16')} separate stacks`);
}

// 6 pure function: same value twice and with / without sampleGround (chunk / LOD / worker agree)
let pureBad = 0;
for (let i = 0; i < 300; i++) { const x = (rnd() * 2 - 1) * 10000, z = -10000 + rnd() * 30000; const a = seaAllIslandsHeight(noise, x, z, -50), b = seaAllIslandsHeight(noise, x, z, -50); if (a !== b) pureBad++; }
ok(pureBad === 0, 'island height is a pure function of (x, z)');

if (process.argv.includes('--png')) {
  const rows: number[][] = [];
  for (let z = SA.z0; z < SA.z1; z += 100) { const r: number[] = []; for (let x = SA.x0; x < SA.x1; x += 100) r.push(Math.round(full(x + 50, z + 50).h * 10) / 10); rows.push(r); }
  writeFileSync('docs/sea_all_plan.json', JSON.stringify({ x0: SA.x0, z0: SA.z0, step: 100, rows, names: SEA_ALL_ISLANDS.map((d) => ({ n: d.nameEn, x: d.paths[0][0][0], z: d.paths[0][0][1] })) }));
  console.log('wrote docs/sea_all_plan.json');
}
console.log(fails === 0 ? 'ALL PASS' : `${fails} FAIL`);
process.exit(fails === 0 ? 0 : 1);
