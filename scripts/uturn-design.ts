// STEP 4a / 4b-1 (2026-11-27, after the user's sketch): U-turn openings of the NEW road design, as DATA only (no game change). Run: node --experimental-transform-types --import ./scripts/reg.mjs scripts/uturn-design.ts [outdir]
// The old U-turn system (roads/UTurns.ts, MedianPlan.ts) gives 0 openings now: its section table matches none of the new roads. M4/M6/M8 motorways are fully controlled (handoff 3.1): no opening. Only R4 (half width 11.5, median 4.0 m, V60).
// ONE UNIT = TWO U-TURNS with a wide median between them (the user's sketch):
//   - the median between the two U-turns is WIDE (8.3 m, half 4.15), its two ends are REVERSED U (hollow): a circle of R 8.0 m round each turning centre;
//   - every other median stays 4.0 m (constant), ends in a round nose (R 2.0 m) before the turning centre;
//   - the road edges move out 2.15 m (both sides) so the carriageways are 8.3 m apart; taper 35 m each end (1:16), the wedge between the thin median and the moved road edge is painted hatching;
//   - U-turn 1 = traffic coming from the left turns round the left end, U-turn 2 = traffic from the right, round the right end. Left-hand traffic: turn to the RIGHT through the median.
//   - design vehicle: AASHTO P car (outer wheel R 7.3 m, centre path R 6.4 m, inner R 4.2 m). Bus and truck never turn here (same rule as the old system).
//   geometry (m, s along the road, 0 = middle of the island): turning centres at +-21.37, island horns at +-15.0, island end centres +-13.77, thin nose tips +-23.37, full width to +-27.37, taper to +-62.37.
//   siting: spacing of units 500..800 m (never under 300), 100 m from any junction, 110 m without a junction either side, straight (<= 10 deg in 130 m), grade <= 4 %, road within 3 m of the ground.
import { writeFileSync } from 'node:fs';
import { Config } from '../src/core/Config';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { buildJunctionRegistry } from '../src/roads/JunctionRegistry';
import { hash2D, mulberry32 } from '../src/world/Seed';
import { UT, UT_DX, UT_XC, UT_NOSE, UT_FULL, UT_FOOT, UT_SHIFT, UT_ZONE, siteUnits, unitGeometry, unitInZone, utFrame } from '../src/roads/UTurnUnits';
import { getWorldZoneAt, BUILT_UP_KINDS } from '../src/city/WorldZones';
import type { V2 } from '../src/roads/UTurnUnits';

const out = process.argv[2] ?? 'docs';
const gen: any = new TerrainGenerator(Config.world.seed);
const roads: any[] = gen.roads.roads;
const reg = buildJunctionRegistry(roads);
const tmp: any = { h: 0, water: NaN, fx: 0, fz: 0 };
const ground = (x: number, z: number): number => { gen.sampleGround(x, z, tmp); return tmp.h; };
const { units, stats } = siteUnits({ roads, seed: Config.world.seed, nodes: reg.nodes.map((n: any) => ({ x: n.x, z: n.z })), ground, hash2D, rng: (s) => mulberry32(s) });
const byId = new Map<number, any>(roads.map((r) => [r.id, r]));
let bad = 0; const P = (ok: boolean, m: string): void => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'} ${m}`); };
const lines: string[] = []; const L = (m: string): void => { lines.push(m); console.log(m); };
L(`U-TURN DESIGN 4a / 4b-1: ${units.length} units (= ${units.length * 2} U-turns, one per direction) on ${stats.eligibleRoads} eligible R4 roads (${stats.eligibleKm.toFixed(1)} km)`);
L(`blocked candidate stations by reason: ${JSON.stringify(stats.blocked)}`);
L(`coverage: ${(units.length / stats.eligibleKm).toFixed(2)} units per km; ${stats.eligibleRoads - new Set(units.map((u) => u.roadId)).size} eligible roads got none`);
// ---- design checks (the unit, the same for every unit) ----
const startOff = UT.wideHalf + 0.5 + 1.75, endErr = Math.abs(startOff - 2 * UT.rc + startOff);
P(endErr < 0.15, `the car path ends on the centre of the opposite inner lane: start +${startOff.toFixed(2)} m, end ${(startOff - 2 * UT.rc).toFixed(2)} m, error ${endErr.toFixed(2)} m (limit 0.15 m)`);
P(UT.rHollow - UT.rOuter >= 0.29, `hollow island end clears the car outer wheel: R ${UT.rHollow} m against ${UT.rOuter} m, ${(UT.rHollow - UT.rOuter).toFixed(2)} m`);
P(Math.abs(Math.hypot(UT_DX, UT.wideHalf) - UT.rHollow) < 1e-6, `island horns (${UT_DX.toFixed(2)} m along, ${UT.wideHalf} m across) lie on the hollow circle R ${UT.rHollow} m`);
P(UT_NOSE - UT_XC >= 0, `thin median nose tip ${UT_NOSE.toFixed(2)} m is on the approach side of the turning centre (${UT_XC.toFixed(2)} m)`);
P(UT.taper / UT_SHIFT >= 15, `taper 1:${(UT.taper / UT_SHIFT).toFixed(0)} for a ${UT_SHIFT.toFixed(2)} m shift (limit 1:15)`);
L(`nose to hollow end: ${(UT_NOSE - (UT_XC - UT.rHollow)).toFixed(1)} m; island horn to horn ${(2 * UT.horn).toFixed(1)} m; unit length ${(2 * UT_FOOT).toFixed(1)} m (full width to +-${UT_FULL.toFixed(1)} m); road edge moves out ${UT_SHIFT.toFixed(2)} m each side`);
// ---- siting checks ----
let minSp = Infinity; const byRoad = new Map<number, number[]>(); for (const u of units) { (byRoad.get(u.roadId) ?? byRoad.set(u.roadId, []).get(u.roadId)!).push(u.s); }
for (const l of byRoad.values()) for (let i = 1; i < l.length; i++) minSp = Math.min(minSp, l[i] - l[i - 1]);
P(minSp >= UT.hardMin || minSp === Infinity, `two units of one road are at least ${Number.isFinite(minSp) ? minSp.toFixed(0) : '-'} m apart (limit ${UT.hardMin} m)`);
let minJ = Infinity; for (const u of units) for (const n of reg.nodes) minJ = Math.min(minJ, Math.hypot(n.x - u.x, n.z - u.z));
P(minJ >= UT.junction, `every unit is at least ${minJ.toFixed(0)} m from a junction (limit ${UT.junction} m)`);
// ---- geometry checks (4b-1): every unit builds clean polygons ----
const cross = (o: V2, a: V2, b: V2): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const segX = (a: V2, b: V2, c: V2, d: V2): boolean => cross(a, b, c) * cross(a, b, d) < -1e-9 && cross(c, d, a) * cross(c, d, b) < -1e-9;
const selfX = (p: V2[]): boolean => { const n = p.length; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (segX(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) return true; } return false; };
const pip = (pt: V2, p: V2[]): boolean => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > pt[1]) !== (p[j][1] > pt[1]) && pt[0] < ((p[j][0] - p[i][0]) * (pt[1] - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const area = (p: V2[]): number => { let a = 0; for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; a += p[i][0] * p[j][1] - p[j][0] * p[i][1]; } return Math.abs(a) / 2; };
const edgeDist = (pt: V2, p: V2[]): number => { let m = Infinity; for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length]; const dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dz) / l2)); m = Math.min(m, Math.hypot(pt[0] - a[0] - t * dx, pt[1] - a[1] - t * dz)); } return m; };
let nSelf = 0, nOut = 0, nOverlap = 0, minEnd = Infinity, areaErr = 0;
for (const u of units) {
  const r = byId.get(u.roadId); const g = unitGeometry(r, u);
  const polys = [g.footprint, g.island, ...g.thin, ...g.hatch];
  if (polys.some(selfX)) nSelf++;
  if ([g.island, ...g.thin, ...g.hatch].some((q) => q.some((pt) => !pip(pt, g.footprint) && edgeDist(pt, g.footprint) > 0.05))) nOut++;
  if (g.thin.some((t) => t.some((pt) => pip(pt, g.island))) || g.island.some((pt) => g.thin.some((t) => pip(pt, t)))) nOverlap++;
  const expect = 2 * UT_FOOT * (2 * UT.roadHalf) + 2 * (UT_SHIFT * (2 * UT_FULL + UT.taper));
  areaErr = Math.max(areaErr, Math.abs(area(g.footprint) - expect) / expect);
  const f0 = utFrame(r, u.s - UT_FOOT), f1 = utFrame(r, u.s + UT_FOOT); minEnd = Math.min(minEnd, f0.y, f1.y);
}
P(nSelf === 0, `no polygon crosses itself (footprint, island, thin medians, hatching) in ${units.length} units`);
P(nOut === 0, `island, thin medians and hatching lie inside the footprint (${nOut} units outside)`);
P(nOverlap === 0, `the wide island and the thin medians never overlap (${nOverlap} units)`);
P(areaErr < 0.03, `footprint area is within ${(areaErr * 100).toFixed(1)} % of the straight-road value (limit 3 %)`);
L('NOT RUN: the game drawing of ZONE sections (21.6b: the game draws every R4 as OPEN); swept path: see scripts/uturn-roadside-check.ts / Step A (indicative bicycle model)');
L('');
// ---- STEP 5: ZONE (built-up, kerb + footpath) flag per unit, design rule in UTurnUnits.ts (UT_ZONE) ----
const builtUp = (x: number, z: number): boolean => BUILT_UP_KINDS.has(getWorldZoneAt(x, z).kind);
const zoneOf = new Map<string, boolean>(); for (const u of units) zoneOf.set(u.id, unitInZone(byId.get(u.roadId), u, builtUp));
const nZone = [...zoneOf.values()].filter(Boolean).length;
L(`ZONE (built-up) units: ${nZone} of ${units.length}; OPEN: ${units.length - nZone}. ZONE rule: kerb, footpath ${UT_ZONE.footpath} m and verge ${UT_ZONE.verge} m move out ${UT_SHIFT.toFixed(2)} m with the road edge (same ${UT.taper} m taper); no tree / pole in the footprint (data only: the game draws R4 OPEN everywhere, ZONE sections are 21.6b)`);
P(units.every((u) => zoneOf.has(u.id)), 'every unit has an OPEN / ZONE flag');
L('');
for (const u of units) L(`${u.id} ${u.road} s=${u.s.toFixed(0)} (${u.x.toFixed(0)}, ${u.z.toFixed(0)}) ${zoneOf.get(u.id) ? 'ZONE' : 'OPEN'}`);
writeFileSync(`${out}/UTURN_DESIGN.txt`, lines.join('\n') + '\n');
writeFileSync(`${out}/uturn_design.json`, JSON.stringify({ unit: { ...UT, shift: UT_SHIFT, turnCentre: UT_XC, noseTip: UT_NOSE, fullWidthTo: UT_FULL, footprintHalf: UT_FOOT, zone: UT_ZONE }, units: units.map((u) => ({ ...u, zone: zoneOf.get(u.id) ? 'ZONE' : 'OPEN' })) }));
console.log(bad ? `FAILED ${bad}` : 'ALL PASS');
process.exit(bad ? 1 : 0);
