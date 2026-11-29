// RING U-TURN, STEP 3 (2026-11-29): checks of the unit geometry (src/roads/junction/RingUTurnGeometry.ts, DATA ONLY) + placement at ONE ring site. READ ONLY: no game change.
// Run: node --experimental-transform-types --import ./scripts/reg.mjs scripts/ring-uturn-geom-check.ts [outdir] [station]   -> docs/RING_UTURN_c.txt + docs/ring_uturn_c.json
// Site: s = 17530 on M8 (the only site that passes the A-unit window, see docs/RING_UTURN_b.txt; needs grade <= 5 %, cut / embankment <= 12 m = ASSUMED relaxed limits).
import { writeFileSync } from 'node:fs';
import { Config } from '../src/core/Config';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { buildJunctionRegistry } from '../src/roads/JunctionRegistry';
import { CRITERIA, DESIGN, minRadius } from '../src/roads/standards/Criteria';
import { RU, RU_AUX_IN, RU_AUX_OUT, RU_SHIFT, RU_XC, RU_DX, RU_NOSE, RU_LDECEL, RU_LACCEL, RU_TEXIT, RU_TENTRY, RU_TSHIFT, RU_AUXLEN, RU_FULL, RU_HALF, RU_LENGTH, ruShift, auxDecelW, auxAccelW, ringUTurnUnit } from '../src/roads/junction/RingUTurnGeometry';
import type { V2 } from '../src/roads/junction/RingUTurnGeometry';

const out = process.argv[2] ?? 'docs'; const S0 = Number(process.argv[3] ?? 17530);
const lines: string[] = []; let fails = 0;
const say = (m: string): void => { lines.push(m); console.log(m); };
const check = (ok: boolean, name: string, detail: string): void => { if (!ok) fails++; say(`  ${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(70)} ${detail}`); };
const info = (name: string, detail: string): void => say(`  INFO  ${name.padEnd(70)} ${detail}`);

const gen: any = new TerrainGenerator(Config.world.seed);
const roads: any[] = gen.roads.roads; const ring: any = roads.find((r) => r.name === 'M8'); const L: number = ring.length;
const reg = buildJunctionRegistry(roads);
const wrap = (s: number): number => ((s % L) + L) % L;
const at = (s: number): { x: number; y: number; z: number; nx: number; nz: number } => {
  const ss = wrap(s); let lo = 0, hi = ring.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ring.cum[m] <= ss) lo = m; else hi = m; }
  const span = ring.cum[hi] - ring.cum[lo] || 1; const t = (ss - ring.cum[lo]) / span; const nl = Math.hypot(ring.nx[lo], ring.nz[lo]) || 1;
  return { x: ring.xs[lo] + (ring.xs[hi] - ring.xs[lo]) * t, y: ring.ys[lo] + (ring.ys[hi] - ring.ys[lo]) * t, z: ring.zs[lo] + (ring.zs[hi] - ring.zs[lo]) * t, nx: ring.nx[lo] / nl, nz: ring.nz[lo] / nl };
};
const world = (p: V2): V2 => { const f = at(S0 + p[0]); return [+(f.x + f.nx * p[1]).toFixed(2), +(f.z + f.nz * p[1]).toFixed(2)]; };
const tmp: any = { h: 0, water: NaN, fx: 0, fz: 0 };

say('RING U-TURN STEP 3: UNIT GEOMETRY CHECK (decision A, DATA ONLY, not in the game)');
const u = ringUTurnUnit();
say(`Unit: turning centres +-${RU_XC.toFixed(2)} m, aux lane v ${RU_AUX_IN.toFixed(2)} .. ${RU_AUX_OUT.toFixed(2)} m (centre ${RU.rc} m), main lanes move out ${RU_SHIFT.toFixed(2)} m, decel ${RU_LDECEL.toFixed(0)} + taper ${RU_TEXIT.toFixed(1)}, accel ${RU_LACCEL.toFixed(0)} + taper ${RU_TENTRY.toFixed(1)}, shift taper ${RU_TSHIFT.toFixed(1)} m, half length ${RU_HALF.toFixed(0)} m, whole unit ${RU_LENGTH.toFixed(0)} m`);

// ---- 0. WATER first, on the real site ----
say(`\n0. WATER (first): sc.water > sc.h under the whole unit footprint at ring station ${S0} (every 10 m along, v -40 .. +40 step 10)`);
let wet = 0, n = 0; for (let s = -RU_HALF; s <= RU_HALF; s += 10) for (let v = -40; v <= 40; v += 10) { const p = world([s, v]); gen.sampleNatural(p[0], p[1], tmp); n++; if (!Number.isNaN(tmp.water) && tmp.water > tmp.h) wet++; }
check(wet === 0, 'no wet natural ground in the footprint', `${wet} of ${n} samples wet`);

// ---- 1. turn + vehicle ----
say('\n1. TURN AND VEHICLE');
const p0 = u.turns[0].path[0], p1 = u.turns[0].path[24];
check(Math.abs(p0[1] - RU.rc) < 1e-9 && Math.abs(p1[1] + RU.rc) < 1e-9, 'U-turn starts and ends on the centres of the two aux lanes (+-rc)', `v ${p0[1].toFixed(3)} -> ${p1[1].toFixed(3)}`);
check(Math.abs((RU_AUX_IN + RU_AUX_OUT) / 2 - RU.rc) < 1e-9, 'aux lane centre = rc', `${((RU_AUX_IN + RU_AUX_OUT) / 2).toFixed(3)} m`);
check(RU.rHollow - RU.rOuter >= 0.29, 'hollow island end clears the outer wheel (R 8.0 against 7.3)', `${(RU.rHollow - RU.rOuter).toFixed(2)} m`);
check(Math.abs(Math.hypot(RU_DX, RU.medianHalf) - RU.rHollow) < 1e-9, 'island horns lie on the hollow circle', `horn ${RU_DX.toFixed(2)} m along, ${RU.medianHalf} m across, R ${RU.rHollow} m`);
check(RU_NOSE > RU_XC, 'median nose tip is on the approach side of the turning centre', `${RU_NOSE.toFixed(2)} m > ${RU_XC.toFixed(2)} m`);
const vt = Math.sqrt(9.81 * 0.15 * RU.rc) * 3.6; // lateral friction 0.15 at 6.4 m
info('speed the 6.4 m centre path allows at f 0.15 (flat)', `${vt.toFixed(0)} km/h (design turn speed ${RU.vTurn})`);
check(vt >= RU.vTurn - 0.5, 'centre path radius allows the design turn speed', `${vt.toFixed(1)} km/h`);

// ---- 2. speed change lanes and tapers ----
say('\n2. SPEED CHANGE LANES AND TAPERS (Standards.ts: aDecel ' + CRITERIA.aDecel + ', aAccel ' + CRITERIA.aAccel + ' m/s2)');
const wi = u.aux.map((a) => a.id);
check(RU_LDECEL >= 150 && RU_LACCEL >= 225, 'decel and accel lane lengths from Standards.ts (100 km/h <-> turn speed)', `decel ${RU_LDECEL.toFixed(1)} m, accel ${RU_LACCEL.toFixed(1)} m`);
check(RU.exitTaperSlope >= 15, 'exit taper flatter than 1:15', `1:${RU.exitTaperSlope}`);
check(RU.entryTaperSlope >= 50, 'entry (merge) taper 1:50 or flatter', `1:${RU.entryTaperSlope}`);
check(RU.shiftTaperSlope >= 50, 'carriageway shift taper 1:50 or flatter (a motorway at 100 km/h)', `1:${RU.shiftTaperSlope} = ${RU_TSHIFT.toFixed(1)} m for ${RU_SHIFT.toFixed(2)} m`);
let wMax = 0; for (let d = -10; d <= RU_AUXLEN + 20; d += 1) { wMax = Math.max(wMax, auxDecelW(d), auxAccelW(d)); }
check(Math.abs(wMax - RU.auxW) < 1e-9 && auxDecelW(RU_AUXLEN + 50) === 0 && auxAccelW(RU_AUXLEN + 50) === 0, 'aux width never above 3.5 m and zero beyond the outer end', `max ${wMax.toFixed(2)} m`);
check(RU_FULL > RU_XC + RU_AUXLEN - 1e-9 && ruShift(RU_FULL) === RU_SHIFT && ruShift(RU_HALF) === 0 && ruShift(0) === RU_SHIFT, 'main lanes are fully moved out before the aux lanes start to taper', `full to +-${RU_FULL.toFixed(0)} m, back to 0 at +-${RU_HALF.toFixed(0)} m`);
// aux lane never overlaps the main lane 1: lane 1 inner edge >= aux outer edge at every s
let minGap = 1e9; for (let s = -RU_HALF; s <= RU_HALF; s += 5) { const aux = Math.max(RU_AUX_IN + Math.max(auxDecelW(-RU_XC - s), auxAccelW(-RU_XC - s), auxDecelW(s - RU_XC), auxAccelW(s - RU_XC)), 0); const lane1 = RU.medianHalf + RU.shoulderIn + ruShift(s); minGap = Math.min(minGap, lane1 - (aux > RU_AUX_IN ? aux : 0)); }
check(minGap >= -1e-9, 'aux lane outer edge never crosses lane 1 inner edge', `min gap ${minGap.toFixed(2)} m`);
const lane1Edge = RU.medianHalf + RU.shoulderIn; check(RU_AUX_IN >= RU.medianHalf + 1.0, 'paved shoulder between the median and the aux lane at least 1.0 m', `${(RU_AUX_IN - RU.medianHalf).toFixed(2)} m (the shoulder was ${RU.shoulderIn} m)`);
info('lane 1 inner edge before / after the shift', `${lane1Edge.toFixed(2)} m -> ${(lane1Edge + RU_SHIFT).toFixed(2)} m; pavement edge ${(lane1Edge + RU.lanes * RU.laneW + RU.shoulderOut).toFixed(2)} m -> ${(lane1Edge + RU.lanes * RU.laneW + RU.shoulderOut + RU_SHIFT).toFixed(2)} m`);

// ---- 3. polygons ----
say('\n3. POLYGONS');
const cross = (o: V2, a: V2, b: V2): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const segX = (a: V2, b: V2, c: V2, d: V2): boolean => cross(a, b, c) * cross(a, b, d) < -1e-9 && cross(c, d, a) * cross(c, d, b) < -1e-9;
const selfX = (p: V2[]): boolean => { const k = p.length; for (let i = 0; i < k; i++) for (let j = i + 2; j < k; j++) { if (i === 0 && j === k - 1) continue; if (segX(p[i], p[(i + 1) % k], p[j], p[(j + 1) % k])) return true; } return false; };
const area = (p: V2[]): number => { let a = 0; for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; a += p[i][0] * p[j][1] - p[j][0] * p[i][1]; } return Math.abs(a) / 2; };
const polys: Array<[string, V2[]]> = [['island', u.island], ['thin-L', u.thin[0]], ['thin-R', u.thin[1]], ...u.aux.map((a) => [a.id, a.poly] as [string, V2[]])];
check(polys.every(([, p]) => !selfX(p)), 'no polygon crosses itself', `${polys.length} polygons`);
for (const a of u.aux) { const full = a.fullLen * RU.auxW, tap = (a.taperLen * RU.auxW) / 2; check(Math.abs(area(a.poly) - (full + tap)) / (full + tap) < 0.02, `${a.id}: area = full part + half taper triangle (within 2 %)`, `${area(a.poly).toFixed(0)} m2 vs ${(full + tap).toFixed(0)} m2`); }
const isl = area(u.island); info('island area', `${isl.toFixed(1)} m2`);
check(u.aux.every((a) => a.poly.every((p) => Math.abs(p[0]) <= RU_FULL + 1e-6)), 'aux lanes end inside the full-shift zone', `last at +-${(RU_XC + RU_AUXLEN).toFixed(0)} m, zone to +-${RU_FULL.toFixed(0)} m`);

// ---- 4. the real site ----
say(`\n4. SITE: ring station ${S0}, whole unit ${RU_LENGTH.toFixed(0)} m (${(S0 - RU_HALF).toFixed(0)} .. ${(S0 + RU_HALF).toFixed(0)})`);
const f0 = at(S0); say(`  middle X ${f0.x.toFixed(1)} Z ${f0.z.toFixed(1)} y ${f0.y.toFixed(2)}`);
let maxG = 0, hi = -99, lo = 99, bend = 0; for (let s = -RU_HALF; s <= RU_HALF; s += 10) { const a = at(S0 + s), b = at(S0 + s + 10); maxG = Math.max(maxG, Math.abs(b.y - a.y) / 10); gen.sampleGround(a.x, a.z, tmp); hi = Math.max(hi, a.y - tmp.h); lo = Math.min(lo, a.y - tmp.h); }
const hd = (s: number): number => { const a = at(S0 + s - 5), b = at(S0 + s + 5); return Math.atan2(b.z - a.z, b.x - a.x); }; for (let s = -RU_HALF; s <= RU_HALF; s += 10) { let d = hd(s) - hd(0); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; bend = Math.max(bend, Math.abs(d)); }
info('max grade, road above / below ground, heading change over the unit', `${(maxG * 100).toFixed(2)} %, +${hi.toFixed(1)} / ${lo.toFixed(1)} m, ${(bend * 180 / Math.PI).toFixed(1)} deg`);
check(maxG <= DESIGN.maxGrade.motorway + 0.0005, `grade within the motorway limit ${(DESIGN.maxGrade.motorway * 100).toFixed(0)} % (+0.05 % tolerance: the ring profile itself touches the limit)`, `${(maxG * 100).toFixed(3)} %`);
const Rring = RU_LENGTH / bend; info('ring radius over the unit (length / heading change)', `${Rring.toFixed(0)} m (V100 minimum ${minRadius(100).toFixed(0)} m)`);
let nodeMin = 1e9; for (const nd of reg.nodes as any[]) for (let s = -RU_HALF; s <= RU_HALF; s += 20) { const a = at(S0 + s); nodeMin = Math.min(nodeMin, Math.hypot(nd.x - a.x, nd.z - a.z)); }
check(nodeMin >= 100, 'no junction node within 100 m of the unit', `nearest ${nodeMin.toFixed(0)} m`);
let st = 0; for (let s = -RU_HALF; s <= RU_HALF; s += 10) { let lo2 = 0, hi2 = ring.cum.length - 1; const ss = wrap(S0 + s); while (hi2 - lo2 > 1) { const m = (lo2 + hi2) >> 1; if (ring.cum[m] <= ss) lo2 = m; else hi2 = m; } if (ring.bridgeOf && ring.bridgeOf[lo2] >= 0) st++; }
check(st === 0, 'no bridge / viaduct inside the unit', `${st} stations on a structure`);
info('NOT checked', 'buildings / plots near the ring; cut / fill volume of the 3.65 m shift; barriers, lamps, signs; AI path; swept path with aux lanes');

say(`\n${fails === 0 ? 'ALL PASS' : 'FAIL ' + fails} (this script only; tsc of the new file, npm run build, game look: NOT RUN)`);
const W = (p: V2[]): V2[] => p.map(world);
writeFileSync(`${out}/RING_UTURN_c.txt`, lines.join('\n') + '\n');
writeFileSync(`${out}/ring_uturn_c.json`, JSON.stringify({ station: S0, mid: [f0.x, f0.z], params: { RU_XC, RU_SHIFT, RU_HALF, RU_LDECEL, RU_LACCEL, RU_TEXIT, RU_TENTRY, RU_TSHIFT }, local: { island: u.island, thin: u.thin, aux: u.aux.map((a) => ({ id: a.id, poly: a.poly })), edges: u.edges, turns: u.turns }, world: { island: W(u.island), thin: u.thin.map(W), aux: u.aux.map((a) => ({ id: a.id, poly: W(a.poly) })), turns: u.turns.map((t) => ({ id: t.id, path: W(t.path) })) } }));
process.exit(fails === 0 ? 0 : 1);
