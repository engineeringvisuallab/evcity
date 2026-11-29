// STEP J-1 Jx-a (HANDOFF_ROAD_DESIGN.md section 24): site check + design sheet of ONE tap on the M8 ring. READ ONLY: no src change.
// Run: node --experimental-transform-types --import ./scripts/reg.mjs scripts/ringtap-site.ts T14 docs
//   -> docs/RINGTAP_T14_a.txt + docs/ringtap_T14_a.json
// T14 = R4-8 on M8 (registry JN026, about X -2007 Z 2220). Cut and fill are ALLOWED by the user (2026-11-29), so cut / fill limits are INFO + earthwork size, not FAIL.
import { writeFileSync } from 'node:fs';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { BUILDING_PLACEMENTS } from '../src/buildings/Placements';
import { FILL_PLACEMENTS } from '../src/buildings/PlacementsFill';
import { buildJunctionRegistry } from '../src/roads/JunctionRegistry';
import { DESIGN, CRITERIA, speedChangeLength, minRadius, stoppingSight } from '../src/roads/standards/Criteria';

const TAPS: Record<string, { minor: string; x: number; z: number }> = { T14: { minor: 'R4-8', x: -2007, z: 2220 } };
const id = process.argv[2] ?? 'T14'; const outDir = process.argv[3] ?? 'docs';
const T = TAPS[id]; if (!T) throw new Error('unknown tap ' + id);
const out: string[] = []; let fails = 0;
const say = (s: string): void => { out.push(s); console.log(s); };
const check = (ok: boolean, name: string, detail: string): void => { if (!ok) fails++; say(`  ${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(66)} ${detail}`); };
const info = (name: string, detail: string): void => say(`  INFO  ${name.padEnd(66)} ${detail}`);

const gen: any = new TerrainGenerator(Config.world.seed);
const net: any = gen.roads;
const reg = buildJunctionRegistry(net.roads);
const node = reg.nodes.filter((n) => n.legs.some((l) => l.parent === T.minor) && n.legs.some((l) => l.name === 'M8')).sort((a, b) => Math.hypot(a.x - T.x, a.z - T.z) - Math.hypot(b.x - T.x, b.z - T.z))[0];
if (!node) throw new Error('registry node not found');
const ring = net.roads.find((r: any) => r.name === 'M8');
const minorLeg = node.legs.find((l) => l.parent === T.minor)!;
const minor = net.roads.find((r: any) => r.id === minorLeg.roadId);
const o = { h: 0, water: NaN, fx: 0, fz: 0 };
const nat = (x: number, z: number): { h: number; wet: boolean } => { gen.sampleNatural(x, z, o); return { h: o.h, wet: !Number.isNaN(o.water) && o.h < o.water + 0.3 }; };
const at = (r: any, s: number): { x: number; z: number; y: number; k: number } => {
  const L = r.length; const ss = r.closed ? ((s % L) + L) % L : Math.max(0, Math.min(L, s));
  let lo = 0, hi = r.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.cum[m] <= ss) lo = m; else hi = m; }
  const span = r.cum[hi] - r.cum[lo] || 1; const t = (ss - r.cum[lo]) / span;
  return { x: r.xs[lo] + (r.xs[hi] - r.xs[lo]) * t, z: r.zs[lo] + (r.zs[hi] - r.zs[lo]) * t, y: r.ys[lo] + (r.ys[hi] - r.ys[lo]) * t, k: lo };
};
// junction point = the minor road end that touches the ring
const endIdx = minorLeg.end === 0 ? 0 : minor.xs.length - 1;
const JX = minor.xs[endIdx], JZ = minor.zs[endIdx];
let k0 = 0, bd = 1e18; for (let i = 0; i < ring.xs.length; i++) { const d = Math.hypot(ring.xs[i] - JX, ring.zs[i] - JZ); if (d < bd) { bd = d; k0 = i; } }
const sJ: number = ring.cum[k0];
const pj = at(ring, sJ), pa = at(ring, sJ - 5), pb = at(ring, sJ + 5);
let tx = pb.x - pa.x, tz = pb.z - pa.z; const tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;
const lnx = tz, lnz = -tx; // left normal of increasing station
const mAt = (d: number): { x: number; z: number; y: number; k: number } => at(minor, minorLeg.end === 0 ? d : minor.length - d); // d = distance from the junction end
const q = mAt(60); let ax = q.x - JX, az = q.z - JZ; const al = Math.hypot(ax, az); ax /= al; az /= al;
const angle = Math.acos(Math.min(1, Math.abs(tx * ax + tz * az))) * 180 / Math.PI;
const stemLeft = ax * lnx + az * lnz > 0; const sideStem = stemLeft ? 1 : -1;

say(`RING TAP SITE CHECK + DESIGN SHEET (J-1 Jx-a): ${id} = ${T.minor} on M8   (registry ${node.id}, type ${node.type})`);
say(`Junction point X ${JX.toFixed(1)} Z ${JZ.toFixed(1)}; ring station ${sJ.toFixed(0)} m of ${ring.length.toFixed(0)} m; ring distance to the point ${bd.toFixed(2)} m`);
say(`Ring: half width ${ring.halfWidth} m, median half ${ring.medianHalf} m, lane ${ring.laneW} m, shoulder ${ring.shoulder} m. Minor ${minor.name}: half width ${minor.halfWidth} m, median half ${minor.medianHalf} m, lanes ${minor.lanes}, max grade ${minor.maxGrade}`);
say(`Stem is on the ${stemLeft ? 'LEFT' : 'RIGHT'} of the increasing ring station direction. Left-hand traffic: direction A (conflict side, keep-left lane on the stem side) = ${stemLeft ? 'INCREASING' : 'DECREASING'} station.`);

// 1. LEVELS
say('\n1. LEVELS');
say('  ring: offset from the T (m), level (m), grade to +20 m (%)');
const ringProf: number[][] = []; let maxG = 0;
for (let d = -800; d <= 800; d += 100) { const a = at(ring, sJ + d), b = at(ring, sJ + d + 20); ringProf.push([d, a.y, (b.y - a.y) / 20 * 100]); say(`    ${String(d).padStart(6)}  ${a.y.toFixed(2).padStart(7)}  ${((b.y - a.y) / 20 * 100).toFixed(2).padStart(6)}`); }
for (let d = -400; d <= 400; d += 10) { const a = at(ring, sJ + d), b = at(ring, sJ + d + 10); maxG = Math.max(maxG, Math.abs((b.y - a.y) / 10 * 100)); }
check(maxG <= 3, 'ring grade within +-400 m of the T <= 3 % (rule 4.3)', `max ${maxG.toFixed(2)} %`);
const yR = pj.y; const yM = minor.ys[endIdx];
say(`  ring level at the T ${yR.toFixed(2)} m; minor end level ${yM.toFixed(2)} m (gap ${(yM - yR).toFixed(2)} m)`);
say('  minor road: distance from the T (m), level (m), natural ground (m), grade to the next 10 m (%), structure index');
const minProf: number[][] = [];
for (let d = 0; d <= 500; d += 50) { const a = mAt(d), b = mAt(d + 10); const n = nat(a.x, a.z); const g = (b.y - a.y) / 10 * 100; const bi = (minor.bridgeOf as any)?.[a.k] ?? -1; minProf.push([d, a.y, n.h, g, bi]); say(`    ${String(d).padStart(6)}  ${a.y.toFixed(2).padStart(7)}  ${n.h.toFixed(2).padStart(7)}  ${g.toFixed(2).padStart(6)}  ${bi}`); }
let mMax = 0; for (let d = 0; d <= 300; d += 10) { const a = mAt(d), b = mAt(d + 10); mMax = Math.max(mMax, Math.abs((b.y - a.y) / 10 * 100)); }
info('minor road max grade in the first 300 m from the T', `${mMax.toFixed(2)} % (R4 limit ${(DESIGN.maxGrade.arterial * 100).toFixed(0)} %)`);
let ringBr = 0, minBr = 0; for (let i = 0; i < ring.xs.length; i++) { const d = ring.cum[i] - sJ; if (Math.abs(d) <= 700 && (ring.bridgeOf as any)[i] >= 0) ringBr++; }
for (let d = 0; d <= 700; d += 10) { const a = mAt(d); if (((minor.bridgeOf as any)?.[a.k] ?? -1) >= 0) minBr++; }
check(ringBr === 0, 'no ring structure within +-700 m of the T', `${ringBr} structure points`);
check(minBr === 0, 'no minor road structure within 700 m of the T', `${minBr} structure points`);

// 2. GEOMETRY of the site
say('\n2. GEOMETRY');
const hd = (s: number): number => { const a = at(ring, s), b = at(ring, s + 10); return Math.atan2(b.z - a.z, b.x - a.x); };
let dh = hd(sJ + 500) - hd(sJ - 500); while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
const Rr = Math.abs(dh) < 1e-6 ? Infinity : 1000 / Math.abs(dh);
const RminRing = minRadius(100) * 1.5; check(Rr >= RminRing, `ring curve within +-500 m is flat enough (mean R >= 1.5 x min R at 100 km/h = ${RminRing.toFixed(0)} m)`, Number.isFinite(Rr) ? `R ${Rr.toFixed(0)} m` : 'straight');
check(angle >= 70 && angle <= 110, 'stem meets the ring at 70..110 deg (rule 4.2)', `${angle.toFixed(1)} deg`);
const hm = (s: number): number => { const a = mAt(s), b = mAt(s + 10); return Math.atan2(b.z - a.z, b.x - a.x); };
let dm = hm(250) - hm(10); while (dm > Math.PI) dm -= 2 * Math.PI; while (dm < -Math.PI) dm += 2 * Math.PI;
const Rm = Math.abs(dm) < 1e-6 ? Infinity : 240 / Math.abs(dm);
check(Rm >= minRadius(80) * 1.5, 'minor road straight enough in the last 250 m (R >= 1.5 x min R at 80 km/h)', Number.isFinite(Rm) ? `R ${Rm.toFixed(0)} m` : 'straight');
const sv = stoppingSight(80); info('stopping sight at 80 km/h (ramp / stem)', `${sv.toFixed(0)} m`);

// 3. VERTICAL feasibility: minor road OVER the ring
say('\n3. VERTICAL (minor road over the ring, clearance 5.5 m + deck 1.5 m = 7.0 m above the ring surface, 24.3 point 1 says about 7.8 m with the kerb / barrier)');
const clear = 5.5, deck = 1.5, rise = clear + deck + 0.8;
const gMax = DESIGN.maxGrade.arterial, gAim = 0.045;
const lenMax = rise / gMax, lenAim = rise / gAim;
say(`  required rise ${rise.toFixed(1)} m; at the R4 limit ${(gMax * 100).toFixed(0)} % = ${lenMax.toFixed(0)} m, at the aim ${(gAim * 100).toFixed(1)} % = ${lenAim.toFixed(0)} m, plus two vertical curves (about 2 x 60 m)`);
const need = lenAim + 120;
check(Number.isFinite(need) && need <= 400, 'rise fits inside 400 m of the minor road at the aim grade', `${need.toFixed(0)} m needed`);
let cutV = 0, fillV = 0; for (let d = 0; d <= need; d += 10) { const a = mAt(d); const n = nat(a.x, a.z); const prof = yR + Math.max(0, rise * (1 - d / need)) + (a.y - yR > 0 && d > need ? 0 : 0); const diff = prof - n.h; const w = minor.halfWidth * 2 + 4 * Math.abs(diff); if (diff > 0) fillV += diff * 10 * w; else cutV += -diff * 10 * w; }
info('rough earthwork of the minor road rise only (side slopes 1:2, natural ground)', `fill ${(fillV / 1000).toFixed(1)} thousand m3, cut ${(cutV / 1000).toFixed(1)} thousand m3`);

// 4. FREE LAND, 4 quadrants (box along the ring 80..600 m from the T, offset 25..220 m from the ring centreline)
say('\n4. FREE LAND (4 quadrants). Box: along the ring 80..600 m from the T, offset 25..220 m from the ring centreline.');
const rail = (gen.rail?.edges ?? []) as any[];
const railDist = (x: number, z: number): number => { let best = 1e9; for (const e of rail) for (let i = 0; i < e.xs.length; i += 2) best = Math.min(best, Math.hypot(e.xs[i] - x, e.zs[i] - z)); return best; };
const bld = [...BUILDING_PLACEMENTS, ...FILL_PLACEMENTS] as any[];
const quads: any[] = [];
for (const sg of [-1, 1]) for (const side of [1, -1]) {
  const name = `${sg < 0 ? 'R-' : 'R+'} / ${side === sideStem ? 'STEM side' : 'FAR side'}`;
  let maxCut = 0, maxFill = 0, wet = 0, n = 0, nb = 0, maxSlope = 0, sumCut = 0, sumFill = 0; let minRail = 1e9; const seen = new Set<number>();
  for (let d = 80; d <= 600; d += 40) { const rp = at(ring, sJ + sg * d);
    for (let off = 25; off <= 220; off += 25) { const x = rp.x + side * lnx * off, z = rp.z + side * lnz * off; const nn = nat(x, z); n++; if (nn.wet) wet++;
      const diff = nn.h - rp.y; maxCut = Math.max(maxCut, diff); maxFill = Math.max(maxFill, -diff); if (diff > 0) sumCut += diff; else sumFill += -diff;
      const n2 = nat(x + lnx * side * 5, z + lnz * side * 5); maxSlope = Math.max(maxSlope, Math.abs(n2.h - nn.h) / 5 * 100);
      if (off % 50 === 0 && rail.length) minRail = Math.min(minRail, railDist(x, z)); } }
  bld.forEach((b: any, i: number) => { const rel = ((b.x - pj.x) * tx + (b.z - pj.z) * tz) * sg; const lat = ((b.x - pj.x) * lnx + (b.z - pj.z) * lnz) * side; if (rel >= 80 && rel <= 600 && lat >= 25 && lat <= 220 && !seen.has(i)) { seen.add(i); nb++; } });
  const score = wet / n * 100 + nb * 2 + (sumCut + sumFill) / n; // lower = easier
  quads.push({ name, sg, side, maxCut, maxFill, meanCut: sumCut / n, meanFill: sumFill / n, wetShare: wet / n, minRail, buildings: nb, maxSlope, score });
  say(`  ${name.padEnd(18)} cut max ${maxCut.toFixed(1)} m (mean ${(sumCut / n).toFixed(1)}), fill max ${maxFill.toFixed(1)} m (mean ${(sumFill / n).toFixed(1)}), steepest 5 m slope ${maxSlope.toFixed(0)} %, wet ${(100 * wet / n).toFixed(0)} %, rail min ${minRail > 1e8 ? 'none' : minRail.toFixed(0) + ' m'}, buildings ${nb}  score ${score.toFixed(1)}`);
}
for (const f of quads) {
  check(f.wetShare === 0, `${f.name}: no water`, `wet ${(100 * f.wetShare).toFixed(0)} %`);
  check(f.buildings === 0, `${f.name}: no building (buildings are replaced later, user rule)`, `${f.buildings}`);
  check(f.minRail > 60, `${f.name}: rail more than 60 m away`, f.minRail > 1e8 ? 'no rail' : `${f.minRail.toFixed(0)} m`);
  info(`${f.name}: cut / fill vs project limits (cut ${DESIGN.maxCut} m, fill ${DESIGN.maxFill} m)`, `${f.maxCut <= DESIGN.maxCut && f.maxFill <= DESIGN.maxFill ? 'inside' : 'OUTSIDE, allowed by the user 2026-11-29 (cut lagle cut, fill lagle fill)'}`);
}

// 5. NEIGHBOURS
say('\n5. NEIGHBOURS ON THE RING AND NEAR ROADS');
const nodes = reg.nodes.filter((n) => n.id !== node.id && n.legs.some((l) => l.name === 'M8'));
const withS = nodes.map((n) => { let k = 0, b = 1e18; for (let i = 0; i < ring.xs.length; i++) { const d = Math.hypot(ring.xs[i] - n.x, ring.zs[i] - n.z); if (d < b) { b = d; k = i; } } let ds = ring.cum[k] - sJ; if (ds > ring.length / 2) ds -= ring.length; if (ds < -ring.length / 2) ds += ring.length; return { id: n.id, type: n.type, legs: n.legs.map((l) => l.name).join('+'), ds }; }).sort((a, b) => Math.abs(a.ds) - Math.abs(b.ds)).slice(0, 4);
for (const n of withS) say(`  ${n.id} ${n.type} ${n.legs} at ${n.ds.toFixed(0)} m along the ring`);
const nearGap = withS.length ? Math.abs(withS[0].ds) : 1e9;
const taper = 1; void taper;
const needGap = 2 * (speedChangeLength(100, 60, CRITERIA.aDecel) + 91 + 150); // exit decel + taper + weave, both directions
check(nearGap >= needGap, `nearest ring junction is far enough for a trumpet (2 x (decel 100->60 + taper 91 + weave 150))`, `${nearGap.toFixed(0)} m available, ${needGap.toFixed(0)} m needed`);
const nearR: string[] = [];
for (const r of net.roads) { if (r === ring || r === minor) continue; let m = 1e9; for (let i = 0; i < r.xs.length; i++) m = Math.min(m, Math.hypot(r.xs[i] - JX, r.zs[i] - JZ)); if (m < 600) nearR.push(`${r.name} ${m.toFixed(0)} m`); }
info('roads within 600 m of the T', nearR.join(', ') || 'none');

// 6. TYPE OPTIONS (numbers)
say('\n6. TYPE OPTIONS (numbers from the rules; ASSUMED values marked)');
const best = [...quads].sort((a, b) => a.score - b.score)[0];
const vD = 100, vR = 40; const decel = speedChangeLength(vD, vR, CRITERIA.aDecel), accel = speedChangeLength(vR, vD, CRITERIA.aAccel);
const rLoop = minRadius(vR);
say(`  ramp design speed ${vR} km/h (ASSUMED, same as the J1 slips); exit decel ${vD}->${vR} = ${decel.toFixed(0)} m, entry accel ${vR}->${vD} = ${accel.toFixed(0)} m, min radius at ${vR} km/h = ${rLoop.toFixed(1)} m, aD = ${CRITERIA.aDecel}`);
say(`  A) COMPACT TRUMPET: one loop of R about ${(rLoop * 1.3).toFixed(0)} m (ASSUMED 1.3 x min) on the easiest quadrant (${best.name}, score ${best.score.toFixed(1)}), minor road over the ring (rise ${rise.toFixed(1)} m, ${need.toFixed(0)} m long), 2 slips (left turns), 1 diagonal ramp + 1 loop ramp (right turns). One structure over the ring, ring needs ${(decel + 91).toFixed(0)} m exit run each side.`);
say(`  B) HALF DIAMOND with 2 slips + 2 diagonal ramps: no loop, minor road over the ring, signalised or give-way ramp ends on the minor road, 2 small structures. Cheaper land, a conflict point on the minor road, more AI work.`);
say(`  RECOMMEND for T14 (before the numbers of Jx-b): A) trumpet, loop in the ${best.name} quadrant. Reason: single minor leg, ${angle.toFixed(0)} deg, ring grade ${Math.abs(ringProf[8][2]).toFixed(1)} %, nothing else within ${nearGap.toFixed(0)} m.`);

say('\n7. NOT CHECKED in Jx-a: trees and grass, drainage lines, exact ring carve with the final ground (natural ground used), buildings of the city plan not yet placed, the look in the game, AI. tsc and npm run build NOT RUN here (see the chat).');
say(`\nRESULT: ${fails === 0 ? 'ALL PASS' : fails + ' FAIL (see the lines above; cut / fill is INFO, allowed by the user)'}`);
writeFileSync(`${outDir}/RINGTAP_${id}_a.txt`, out.join('\r\n') + '\r\n');
writeFileSync(`${outDir}/ringtap_${id}_a.json`, JSON.stringify({ id, node: node.id, J: [JX, JZ], sJ, angle, stemLeft, ringProf, minProf, quads, neighbours: withS, best: best.name }, null, 1));
