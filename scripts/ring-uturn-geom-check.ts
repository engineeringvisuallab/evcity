// RING U-TURN, STEP 4 (2026-11-29): checks of the LANE-DROP unit geometry (src/roads/junction/RingUTurnGeometry.ts, DATA ONLY) + placement at the ring sites. READ ONLY: no game change.
// Run: node --experimental-transform-types --import ./scripts/reg.mjs scripts/ring-uturn-geom-check.ts [outdir] [station,station,...]   -> docs/RING_UTURN_d.txt + docs/ring_uturn_d.json
// Sites = output of scripts/ring-uturn-site.ts with RING_LIM='{"win":433,"junctionClear":533,"structClear":433,"wetClear":433,"maxGrade":0.0405,"maxCut":12,"maxHigh":12}' (cut / fill 12 m ASSUMED).
import { writeFileSync } from 'node:fs';
import { Config } from '../src/core/Config';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { buildJunctionRegistry } from '../src/roads/JunctionRegistry';
import { CRITERIA, DESIGN } from '../src/roads/standards/Criteria';
import { RU, RU_L1_IN, RU_L1_OUT, RU_L1_C, RU_XC, RU_DX, RU_NOSE, RU_LDECEL, RU_LACCEL, RU_TAPP, RU_TMERGE, RU_AUXLEN, RU_HALF, RU_LENGTH, ringUTurnUnit } from '../src/roads/junction/RingUTurnGeometry';
import type { V2 } from '../src/roads/junction/RingUTurnGeometry';

const out = process.argv[2] ?? 'docs';
const SITES = (process.argv[3] ?? '4800,10410,17350').split(',').map(Number);
const lines: string[] = []; let fails = 0;
const say = (m: string): void => { lines.push(m); console.log(m); };
const check = (ok: boolean, name: string, detail: string): void => { if (!ok) fails++; say(`  ${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(72)} ${detail}`); };
const info = (name: string, detail: string): void => say(`  INFO  ${name.padEnd(72)} ${detail}`);

const gen: any = new TerrainGenerator(Config.world.seed);
const roads: any[] = gen.roads.roads; const ring: any = roads.find((r) => r.name === 'M8'); const L: number = ring.length;
const reg = buildJunctionRegistry(roads);
const wrap = (s: number): number => ((s % L) + L) % L;
const idx = (s: number): number => { const ss = wrap(s); let lo = 0, hi = ring.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ring.cum[m] <= ss) lo = m; else hi = m; } return lo; };
const at = (s: number): { x: number; y: number; z: number; nx: number; nz: number } => {
  const ss = wrap(s), lo = idx(s), hi = Math.min(lo + 1, ring.cum.length - 1); const span = ring.cum[hi] - ring.cum[lo] || 1; const t = (ss - ring.cum[lo]) / span; const nl = Math.hypot(ring.nx[lo], ring.nz[lo]) || 1;
  return { x: ring.xs[lo] + (ring.xs[hi] - ring.xs[lo]) * t, y: ring.ys[lo] + (ring.ys[hi] - ring.ys[lo]) * t, z: ring.zs[lo] + (ring.zs[hi] - ring.zs[lo]) * t, nx: ring.nx[lo] / nl, nz: ring.nz[lo] / nl };
};
const tmp: any = { h: 0, water: NaN, fx: 0, fz: 0 };
const u = ringUTurnUnit();

say('RING U-TURN STEP 4: LANE-DROP UNIT GEOMETRY CHECK (DATA ONLY, not in the game)');
say(`Unit: turning centres +-${RU_XC.toFixed(2)} m, lane 1 = turn lane (v ${RU_L1_IN.toFixed(2)} .. ${RU_L1_OUT.toFixed(2)}, centre ${RU_L1_C.toFixed(3)} m), ring pavement does NOT move, decel pocket ${RU_LDECEL.toFixed(0)} m + approach ${RU_TAPP.toFixed(1)} m, accel pocket ${RU_LACCEL.toFixed(0)} m + merge taper ${RU_TMERGE.toFixed(1)} m, half length ${RU_HALF.toFixed(0)} m, whole unit ${RU_LENGTH.toFixed(0)} m`);

// ---- A. the unit itself ----
say('\nA. TURN, VEHICLE, LANES');
const p0 = u.turns[0].path[0], p1 = u.turns[0].path[24];
const endErr = Math.abs(p0[1] - RU_L1_C);
check(endErr <= 0.1 && Math.abs(p1[1] + RU_L1_C) <= 0.1, 'U-turn starts / ends within 0.1 m of the two lane 1 centres (limit ASSUMED)', `${endErr.toFixed(3)} m (${(endErr / RU.laneW * 100).toFixed(1)} % of a lane)`);
check(RU.rHollow - RU.rOuter >= 0.29, 'hollow island end clears the outer wheel (R 8.0 against 7.3)', `${(RU.rHollow - RU.rOuter).toFixed(2)} m`);
check(Math.abs(Math.hypot(RU_DX, RU.medianHalf) - RU.rHollow) < 1e-9, 'island horns lie on the hollow circle', `horn ${RU_DX.toFixed(2)} m along, ${RU.medianHalf} m across`);
check(RU_NOSE > RU_XC, 'median nose tip is on the approach side of the turning centre', `${RU_NOSE.toFixed(2)} m > ${RU_XC.toFixed(2)} m`);
const vt = Math.sqrt(9.81 * 0.15 * RU.rc) * 3.6; check(vt >= RU.vTurn - 0.5, 'centre path radius allows the design turn speed (friction 0.15, flat)', `${vt.toFixed(1)} km/h`);
check(RU_LDECEL >= 150 && RU_LACCEL >= 225, 'decel / accel pocket lengths from Standards.ts (aDecel ' + CRITERIA.aDecel + ', aAccel ' + CRITERIA.aAccel + ')', `decel ${RU_LDECEL.toFixed(1)} m, accel ${RU_LACCEL.toFixed(1)} m`);
check(RU.approachSlope >= 15 && RU.mergeSlope >= 50, 'approach taper flatter than 1:15, merge taper 1:50 or flatter', `1:${RU.approachSlope}, 1:${RU.mergeSlope}`);
check(RU.lanes - 1 >= 3, 'through lanes left inside the unit (lane 1 is the turn lane)', `${RU.lanes - 1} of ${RU.lanes}`);
check(Math.abs(RU_L1_IN - (RU.medianHalf + RU.shoulderIn)) < 1e-9 && Math.abs(RU_L1_OUT - RU_L1_IN - RU.laneW) < 1e-9, 'lane 1 edges are the SECTION_M8 values (nothing moves)', `${RU_L1_IN} .. ${RU_L1_OUT} m`);
const cross = (o: V2, a: V2, b: V2): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const segX = (a: V2, b: V2, c: V2, d: V2): boolean => cross(a, b, c) * cross(a, b, d) < -1e-9 && cross(c, d, a) * cross(c, d, b) < -1e-9;
const selfX = (p: V2[]): boolean => { const k = p.length; for (let i = 0; i < k; i++) for (let j = i + 2; j < k; j++) { if (i === 0 && j === k - 1) continue; if (segX(p[i], p[(i + 1) % k], p[j], p[(j + 1) % k])) return true; } return false; };
const area = (p: V2[]): number => { let a = 0; for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; a += p[i][0] * p[j][1] - p[j][0] * p[i][1]; } return Math.abs(a) / 2; };
const polys: Array<[string, V2[]]> = [['island', u.island], ['thin-L', u.thin[0]], ['thin-R', u.thin[1]], ['gap-L', u.gaps[0]], ['gap-R', u.gaps[1]], ...u.lanes.flatMap((l) => [[l.id + ' pocket', l.pocket], [l.id + ' zone', l.zone]] as Array<[string, V2[]]>)];
check(polys.every(([, p]) => !selfX(p)), 'no polygon crosses itself', `${polys.length} polygons`);
for (const l of u.lanes) { const ex = l.kind === 'decel' ? l.zoneLen * RU.laneW : (l.zoneLen * RU.laneW) / 2; check(Math.abs(area(l.pocket) - l.pocketLen * RU.laneW) / (l.pocketLen * RU.laneW) < 0.01 && Math.abs(area(l.zone) - ex) / ex < 0.02, `${l.id}: pocket area = length x lane, zone area = ${l.kind === 'decel' ? 'full lane' : 'half taper triangle'}`, `${area(l.pocket).toFixed(0)} / ${area(l.zone).toFixed(0)} m2`); }
const gapA = area(u.gaps[0]); const expGap = 2 * RU.medianHalf * (RU_XC - RU_DX - RU_NOSE + RU.medianHalf * 0) ; void expGap;
check(gapA > 20 && Math.abs(gapA - area(u.gaps[1])) < 1e-6, 'the two median openings are equal and not empty', `${gapA.toFixed(1)} m2 each`);
// opening must not overlap the island or the thin median: every gap point is outside the island and outside the thin pieces
const pip = (pt: V2, p: V2[]): boolean => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > pt[1]) !== (p[j][1] > pt[1]) && pt[0] < ((p[j][0] - p[i][0]) * (pt[1] - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
let overlap = 0; for (const g of u.gaps) { const cx = g.reduce((a, q) => a + q[0], 0) / g.length, cy = g.reduce((a, q) => a + q[1], 0) / g.length; if (pip([cx, cy], u.island) || u.thin.some((t) => pip([cx, cy], t))) overlap++; }
check(overlap === 0, 'median openings do not overlap the island or the thin medians', `${overlap} overlaps`);
const gapCentre = RU_NOSE - (RU_XC - RU.rHollow); // along the centreline: nose tip to the extreme of the hollow end
const gapBox = u.gaps.map((g) => Math.max(...g.map((q) => q[0])) - Math.min(...g.map((q) => q[0])));
check(gapCentre >= 8 && gapCentre <= 14 && gapBox.every((x) => x <= gapCentre + 3.01), 'opening length on the centreline (nose tip to island end) is 8 .. 14 m (the round nose adds up to 3 m at the sides)', `${gapCentre.toFixed(1)} m on the centreline, ${gapBox.map((x) => x.toFixed(1)).join(' / ')} m at the sides`);

// ---- B. the sites ----
const sites: any[] = [];
for (const S0 of SITES) {
  say(`\nB. SITE: ring station ${S0}, unit ${(S0 - RU_HALF).toFixed(0)} .. ${(S0 + RU_HALF).toFixed(0)} (${RU_LENGTH.toFixed(0)} m)`);
  const world = (p: V2): V2 => { const f = at(S0 + p[0]); return [+(f.x + f.nx * p[1]).toFixed(2), +(f.z + f.nz * p[1]).toFixed(2)]; };
  let wet = 0, n = 0; for (let s = -RU_HALF; s <= RU_HALF; s += 10) for (let v = -40; v <= 40; v += 10) { const p = world([s, v]); gen.sampleNatural(p[0], p[1], tmp); n++; if (!Number.isNaN(tmp.water) && tmp.water > tmp.h) wet++; }
  check(wet === 0, 'WATER (first): no wet natural ground in the footprint (sc.water > sc.h)', `${wet} of ${n} samples wet`);
  const f0 = at(S0); info('middle', `X ${f0.x.toFixed(1)} Z ${f0.z.toFixed(1)} y ${f0.y.toFixed(2)}`);
  let maxG = 0, hi = -99, lo = 99; for (let s = -RU_HALF; s <= RU_HALF; s += 10) { const a = at(S0 + s), b = at(S0 + s + 10); maxG = Math.max(maxG, Math.abs(b.y - a.y) / 10); gen.sampleGround(a.x, a.z, tmp); hi = Math.max(hi, a.y - tmp.h); lo = Math.min(lo, a.y - tmp.h); }
  info('max grade, road above / below ground', `${(maxG * 100).toFixed(2)} %, +${hi.toFixed(1)} / ${lo.toFixed(1)} m`);
  check(maxG <= DESIGN.maxGrade.motorway + 0.0005, `grade within the motorway limit ${(DESIGN.maxGrade.motorway * 100).toFixed(0)} % (+0.05 % tolerance)`, `${(maxG * 100).toFixed(3)} %`);
  check(hi <= 12 && lo >= -12, 'road not more than 12 m above / below the ground (ASSUMED)', `+${hi.toFixed(1)} / ${lo.toFixed(1)} m`);
  const hd = (s: number): number => { const a = at(S0 + s - 5), b = at(S0 + s + 5); return Math.atan2(b.z - a.z, b.x - a.x); }; let bend = 0; for (let s = -RU_HALF; s <= RU_HALF; s += 10) { let d = hd(s) - hd(0); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; bend = Math.max(bend, Math.abs(d)); }
  info('heading change over the unit', `${(bend * 180 / Math.PI).toFixed(1)} deg`);
  let nodeMin = 1e9; for (const nd of reg.nodes as any[]) for (let s = -RU_HALF; s <= RU_HALF; s += 20) { const a = at(S0 + s); nodeMin = Math.min(nodeMin, Math.hypot(nd.x - a.x, nd.z - a.z)); }
  check(nodeMin >= 100, 'no junction node within 100 m of the unit', `nearest ${nodeMin.toFixed(0)} m`);
  let st = 0; for (let s = -RU_HALF; s <= RU_HALF; s += 10) { const k = idx(S0 + s); if (ring.bridgeOf && ring.bridgeOf[k] >= 0) st++; }
  check(st === 0, 'no bridge / viaduct inside the unit', `${st} stations on a structure`);
  const W = (p: V2[]): V2[] => p.map(world);
  sites.push({ station: S0, mid: [+f0.x.toFixed(1), +f0.z.toFixed(1)], y: +f0.y.toFixed(2), world: { island: W(u.island), thin: u.thin.map(W), gaps: u.gaps.map(W), lanes: u.lanes.map((l) => ({ id: l.id, kind: l.kind, pocket: W(l.pocket), zone: W(l.zone) })), turns: u.turns.map((t) => ({ id: t.id, path: W(t.path) })) } });
}
if (SITES.length > 1) { let minGap = 1e9; const ss = [...SITES].sort((a, b) => a - b); for (let i = 0; i < ss.length; i++) minGap = Math.min(minGap, (i + 1 < ss.length ? ss[i + 1] - ss[i] : ss[0] + L - ss[i])); check(minGap >= 1000, 'no two units closer than 1000 m (also across the ring start)', `min ${minGap.toFixed(0)} m`); }
say('\nNOT checked: buildings / plots near the ring; the game drawing; markings; AI path; swept path; barrier / lamp / sign positions at the opening; how the ring shader draws lane 1 in the unit.');
say(`\n${fails === 0 ? 'ALL PASS' : 'FAIL ' + fails} (this script only; tsc of the new file, npm run build, game look: NOT RUN)`);
writeFileSync(`${out}/RING_UTURN_d.txt`, lines.join('\n') + '\n');
writeFileSync(`${out}/ring_uturn_d.json`, JSON.stringify({ variant: 'lane-drop', params: { RU_XC, RU_HALF, RU_LDECEL, RU_LACCEL, RU_TAPP, RU_TMERGE, RU_AUXLEN, RU_L1_C }, local: { island: u.island, thin: u.thin, gaps: u.gaps, lanes: u.lanes.map((l) => ({ id: l.id, kind: l.kind, pocket: l.pocket, zone: l.zone })), turns: u.turns }, sites }));
process.exit(fails === 0 ? 0 : 1);
