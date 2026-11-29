// RING U-TURN, STEP 1 (2026-11-29): SITE SHEET of U-turn units on the 8-lane ring M8. READ ONLY: no src change, nothing in the game changes.
// Run: node --experimental-transform-types --import ./scripts/reg.mjs scripts/ring-uturn-site.ts [outdir]   -> docs/RING_UTURN_a.txt + docs/ring_uturn_a.json
// User OK 2026-11-29: the ring median may be opened for U-turns (step 3 will change the ring, this step does not).
// DESIGN IDEA (same unit shape as the R4 unit, src/roads/UTurnUnits.ts): the median is widened to half 4.15 m only at the unit; the car (AASHTO P, centre path R 6.4 m) needs 12.8 m between the two inner lane centres.
// Site limits below are ASSUMED by me (the ring is a fast road): they are INPUT numbers at the top, change them and run again.
import { writeFileSync } from 'node:fs';
import { Config } from '../src/core/Config';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { buildJunctionRegistry } from '../src/roads/JunctionRegistry';
import { UT, UT_FOOT } from '../src/roads/UTurnUnits';

const out = process.argv[2] ?? 'docs';
// ---- ASSUMED site limits (ring is fast, so stricter than the R4 unit) ----
const LIM = {
  junctionClear: 400,   // m, no junction node within this distance each side of the unit middle (deceleration / acceleration room)
  maxBendDeg: 9,        // max heading change inside +-65 m (unit length 125 m; the ring R is about 1000 m, so 130 m of arc already turns 7.4 deg)
  maxGrade: 0.03,       // max grade inside +-100 m
  maxHigh: 4.5,         // max height of the road above the ground inside +-100 m (embankment)
  maxCut: 4,            // max depth of the road below the ground inside +-100 m (a deep cutting / tunnel is no place for a U-turn)
  win: 100,             // m, half window for grade / embankment / cutting (Step 1b: the real unit half length)
  structClear: 150,     // m, no bridge / viaduct point within this distance
  wetClear: 100,        // m, no wet ground (sc.water > sc.h) within this distance, centreline and +-30 m sideways
  gapMin: 1500, gapMax: 2500, hardMin: 1000,
};
if (process.env.RING_LIM) Object.assign(LIM, JSON.parse(process.env.RING_LIM)); // option runs: RING_LIM='{"maxGrade":0.04}'
const gen: any = new TerrainGenerator(Config.world.seed);
const roads: any[] = gen.roads.roads;
const ring: any = roads.find((r) => r.name === 'M8');
if (!ring) throw new Error('M8 not found');
const reg = buildJunctionRegistry(roads);
const nodes = reg.nodes.map((n: any) => ({ x: n.x, z: n.z }));
const lines: string[] = []; let fails = 0;
const say = (m: string): void => { lines.push(m); console.log(m); };
const check = (ok: boolean, name: string, detail: string): void => { if (!ok) fails++; say(`  ${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(64)} ${detail}`); };

const L: number = ring.length;
const wrap = (s: number): number => ((s % L) + L) % L;
const idx = (s: number): number => { const ss = wrap(s); let lo = 0, hi = ring.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ring.cum[m] <= ss) lo = m; else hi = m; } return lo; };
const at = (s: number): { x: number; y: number; z: number; k: number; nx: number; nz: number } => {
  const ss = wrap(s), lo = idx(s), hi = Math.min(lo + 1, ring.cum.length - 1); const span = ring.cum[hi] - ring.cum[lo] || 1; const t = (ss - ring.cum[lo]) / span;
  const nl = Math.hypot(ring.nx[lo], ring.nz[lo]) || 1;
  return { x: ring.xs[lo] + (ring.xs[hi] - ring.xs[lo]) * t, y: ring.ys[lo] + (ring.ys[hi] - ring.ys[lo]) * t, z: ring.zs[lo] + (ring.zs[hi] - ring.zs[lo]) * t, k: lo, nx: ring.nx[lo] / nl, nz: ring.nz[lo] / nl };
};
const heading = (s: number): number => { const a = at(s - 5), b = at(s + 5); return Math.atan2(b.z - a.z, b.x - a.x); };
const dAng = (a: number, b: number): number => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
const tmp: any = { h: 0, water: NaN, fx: 0, fz: 0 };
const ground = (x: number, z: number): number => { gen.sampleGround(x, z, tmp); return tmp.h; };
const wet = (x: number, z: number): boolean => { gen.sampleNatural(x, z, tmp); return !Number.isNaN(tmp.water) && tmp.water > tmp.h; };
const nearNode = (x: number, z: number): number => { let d = Infinity; for (const n of nodes) d = Math.min(d, Math.hypot(n.x - x, n.z - z)); return d; };
// junction nodes that sit ON the ring (<= 40 m from the centreline): the clearance is measured ALONG the ring. Nodes of other roads (roundabouts 150 .. 360 m away) are only a problem inside 100 m.
const ringNodeS: number[] = [];
for (const n of nodes) { let bd = 1e18, bk = 0; for (let i = 0; i < ring.xs.length; i++) { const d = Math.hypot(ring.xs[i] - n.x, ring.zs[i] - n.z); if (d < bd) { bd = d; bk = i; } } if (bd <= 40) ringNodeS.push(ring.cum[bk]); }
const alongNode = (s: number): number => { let d = Infinity; for (const ns of ringNodeS) { const a = Math.abs(wrap(s) - ns); d = Math.min(d, a, L - a); } return d; };
const isStruct = (s: number): boolean => { const k = idx(s); return !!ring.bridgeOf && ring.bridgeOf[k] >= 0; };

say(`RING U-TURN STEP 1: SITE SHEET on M8 (read only)`);
say(`Ring: length ${L.toFixed(0)} m, closed ${ring.closed}, ${ring.lanes} lanes, lane ${ring.laneW} m, shoulder ${ring.shoulder} m, half width ${ring.halfWidth} m, median half ${ring.medianHalf} m. Junction nodes in the whole game: ${nodes.length}, of them ON the ring: ${ringNodeS.length}`);
say(`ASSUMED limits: ${JSON.stringify(LIM)}`);

// ---- 0. WATER first (the ring centreline + the sides) ----
say('\n0. WATER (first): sc.water > sc.h on the natural ground, centreline and +-30 m sideways, every 10 m');
let wetN = 0, nWet = 0;
const wetStation = new Uint8Array(Math.ceil(L / 10));
for (let q = 0; q * 10 < L; q++) { const p = at(q * 10); let w = false; for (const o of [0, 30, -30]) if (wet(p.x + p.nx * o, p.z + p.nz * o)) w = true; wetStation[q] = w ? 1 : 0; nWet += w ? 1 : 0; wetN++; }
say(`  wet stations: ${nWet} of ${wetN} (${(nWet * 10)} m of ${L.toFixed(0)} m)`);

// ---- 1. does a P-car U-turn fit the EXISTING median? (CORRECTED in Step 2: M8 inner paved shoulder is 1.5 m (SectionTable.ts SECTION_M8), not the 0.5 m used in the first run) ----
say('\n1. DOES THE CAR FIT THE EXISTING MEDIAN? (inner lane centre to the opposite inner lane centre)');
const SHOULDER_IN = 1.5; // SECTION_M8 inner paved shoulder
const innerOff = ring.medianHalf + SHOULDER_IN + ring.laneW / 2; const endErr = 2 * Math.abs(UT.rc - innerOff);
say(`  inner lane centre at +-${innerOff.toFixed(3)} m (median half ${ring.medianHalf} + inner shoulder ${SHOULDER_IN} + half lane ${(ring.laneW / 2).toFixed(3)}); P-car centre path R ${UT.rc} m needs +-${UT.rc.toFixed(2)} m`);
check(endErr <= 0.2, 'car path ends within 0.2 m of the opposite inner lane centre (limit ASSUMED)', `error ${endErr.toFixed(3)} m = ${(endErr / ring.laneW * 100).toFixed(1)} % of a lane`);
check(UT.rHollow - (UT.rc + 0.9) >= 0.29, 'hollow island end clears the outer wheel (R 8.0 against centre path + 0.9)', `${(UT.rHollow - UT.rc - 0.9).toFixed(2)} m`);
say('  => the turn itself needs NO median widening. The problem is SPEED (see docs/RING_UTURN_b.txt): the ring is V100, the turn about 20 km/h.');
const shift = 0;
const needHalf = innerOff;

// ---- 2. candidate stations every 10 m ----
say('\n2. CANDIDATE STATIONS (every 10 m): why a station is blocked (first reason wins)');
const blocked: Record<string, number> = {};
const why = (m: string): void => { blocked[m] = (blocked[m] ?? 0) + 1; };
interface Cand { s: number; ok: boolean; reason: string; bend: number; grade: number; high: number; nj: number }
const evalAt = (s: number): Cand => {
  const f0 = at(s);
  let nj = alongNode(s); for (let q = -100; q <= 100; q += 20) { const f = at(s + q); nj = Math.min(nj, nearNode(f.x, f.z) + LIM.junctionClear - 100); } // off-ring node inside 100 m counts as inside the clearance
  let bend = 0, grade = 0, high = -99, low = 99;
  for (let q = -65; q <= 65; q += 10) bend = Math.max(bend, dAng(heading(s), heading(s + q)));
  for (let q = -LIM.win; q <= LIM.win; q += 10) { const a = at(s + q), b = at(s + q + 10); grade = Math.max(grade, Math.abs(b.y - a.y) / 10); }
  for (let q = -LIM.win; q <= LIM.win; q += 10) { const a = at(s + q); const e = a.y - ground(a.x, a.z); high = Math.max(high, e); low = Math.min(low, e); }
  let struct = false; for (let q = -LIM.structClear; q <= LIM.structClear; q += 10) if (isStruct(s + q)) { struct = true; break; }
  let w = false; for (let q = -LIM.wetClear; q <= LIM.wetClear; q += 10) if (wetStation[Math.floor(wrap(s + q) / 10)]) { w = true; break; }
  const bd = bend * 180 / Math.PI; let reason = '';
  if (nj < LIM.junctionClear) reason = `junction within ${LIM.junctionClear} m`;
  else if (struct) reason = 'bridge / viaduct within ' + LIM.structClear + ' m';
  else if (w) reason = 'wet ground within ' + LIM.wetClear + ' m';
  else if (bd > LIM.maxBendDeg) reason = `bend over ${LIM.maxBendDeg} deg`;
  else if (grade > LIM.maxGrade) reason = `grade over ${(LIM.maxGrade * 100).toFixed(0)} %`;
  else if (high > LIM.maxHigh) reason = `embankment over ${LIM.maxHigh} m`;
  else if (low < -LIM.maxCut) reason = `cutting deeper than ${LIM.maxCut} m`;
  return { s, ok: reason === '', reason, bend: bd, grade, high, nj };
};
const cands: Cand[] = []; for (let s = 0; s < L; s += 10) { const c = evalAt(s); cands.push(c); if (!c.ok) why(c.reason); }
const okN = cands.filter((c) => c.ok).length;
say(`  ${okN} of ${cands.length} stations are OK (${(okN * 10 / 1000).toFixed(1)} km of ${(L / 1000).toFixed(1)} km)`);
say(`  blocked by (first reason): ${JSON.stringify(blocked)}`);

// ---- 3. pick units: spacing gapMin..gapMax, never under hardMin, search +-150 m ----
say('\n3. PICKED UNITS (one unit = two U-turns, one per direction), spacing 1500 .. 2500 m ASSUMED');
const picks: Cand[] = []; let s = 300; let last = -1e9;
while (s < L - 300) {
  let pick: Cand | null = null;
  for (let d = 0; d <= 150 && !pick; d += 10) for (const sg of d === 0 ? [0] : [1, -1]) { const c = s + sg * d; if (c < 300 || c > L - 300 || c - last < LIM.hardMin) continue; const cc = cands[Math.round(c / 10) % cands.length]; if (cc.ok) { pick = cc; break; } }
  if (!pick) { s += 100; continue; }
  picks.push(pick); last = pick.s; s = pick.s + LIM.gapMin + (LIM.gapMax - LIM.gapMin) * 0.5;
}
const rows = picks.map((p, i) => { const f = at(p.s); return { id: `RU${String(i + 1).padStart(2, '0')}`, s: p.s, x: +f.x.toFixed(1), z: +f.z.toFixed(1), y: +f.y.toFixed(2), bendDeg: +p.bend.toFixed(2), gradePct: +(p.grade * 100).toFixed(2), highM: +p.high.toFixed(2), nearestJunctionM: +p.nj.toFixed(0) }; });
for (const r of rows) say(`  ${r.id} s=${String(r.s).padStart(5)}  X ${String(r.x).padStart(8)} Z ${String(r.z).padStart(8)}  y ${r.y}  bend ${r.bendDeg} deg  grade ${r.gradePct} %  high ${r.highM} m  junction ${r.nearestJunctionM} m`);
say(`  ${rows.length} units = ${rows.length * 2} U-turns on ${(L / 1000).toFixed(1)} km: ${(rows.length / (L / 1000)).toFixed(2)} units per km`);

// ---- 4. checks on the picked units ----
say('\n4. CHECKS on the picked units');
check(rows.length > 0, 'at least one unit found', `${rows.length}`);
const re = picks.map((p) => evalAt(p.s));
check(re.every((c) => c.ok), 'every unit passes all site limits again (independent re-evaluation)', `${re.filter((c) => c.ok).length}/${re.length}`);
let minGap = 1e9; for (let i = 0; i < picks.length; i++) { const a = picks[i].s, b = picks[(i + 1) % picks.length].s; const g = i + 1 < picks.length ? b - a : b + L - a; minGap = Math.min(minGap, g); }
check(picks.length < 2 || minGap >= LIM.hardMin, `no two units closer than ${LIM.hardMin} m (also across the ring start)`, `min gap ${minGap.toFixed(0)} m`);
let wetUnit = 0; for (const p of picks) for (let q = -UT_FOOT; q <= UT_FOOT; q += 10) if (wetStation[Math.floor(wrap(p.s + q) / 10)]) wetUnit++;
check(wetUnit === 0, 'no wet ground inside any unit footprint (water check)', `${wetUnit} wet stations`);
check(picks.every((p) => p.nj >= LIM.junctionClear), `nearest junction >= ${LIM.junctionClear} m`, `min ${Math.min(...picks.map((p) => p.nj)).toFixed(0)} m`);
say(`\n${fails === 0 ? 'ALL PASS' : 'FAIL ' + fails} (this script only; tsc of the script, npm run build, game look: NOT RUN)`);
say('NOT RUN: building / plot overlap near the ring; AI cars; the game drawing (step 3). The limits above are ASSUMED, not from a standard.');
const SUF = process.env.RING_SUFFIX ?? 'a';
writeFileSync(`${out}/RING_UTURN_${SUF}.txt`, lines.join('\n') + '\n');
writeFileSync(`${out}/ring_uturn_${SUF}.json`, JSON.stringify({ limits: LIM, medianNeedHalf: needHalf, medianShift: shift, units: rows, blocked }, null, 1));
process.exit(fails === 0 ? 0 : 1);
