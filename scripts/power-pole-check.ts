// Headless check of the 11 kV pole line (STEP P4c) on the REAL terrain: from the city distribution substation (P4c: only E) a lead-in to the nearest road, then single poles beside the road towards the city.
// Plans the line (src/power/PolePlanner.ts), checks every pole and span, and writes src/power/PoleLinesData.ts (what the game draws) + docs/power_pole_e.json.   npm run test:power-pole   (about 1 min)
import { writeFileSync } from 'node:fs';
import { Config } from '../src/core/Config';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { terrainPoleWorld } from '../src/power/PowerWorldAdapter';
import { PolePlanner, ROAD_GAP_MIN, SHOULDER_MARGIN, type AvoidSeg } from '../src/power/PolePlanner';
import { POWER_LINES } from '../src/power/PowerRoutesData';
import { PL, POLE_CLEAR_HARD, POLE_FEEDERS, POLE_OFF, placementOf, sagOf, terminalPoint } from '../src/power/PowerNetwork';
import { LAYOUT, attach, catenary, roundH } from '../src/power/PowerCables';

let fails = 0;
const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const t0 = Date.now();
const gen = new TerrainGenerator(Config.world.seed);
const W = terrainPoleWorld(gen);
console.log(`terrain ready (${((Date.now() - t0) / 1000).toFixed(0)} s)`);

// the lines the poles must keep away from (plan view): a pole stands >= 10 / 8 / 6 m (230 / 132 / 33 kV) from the cable and >= 15 / 12 / 8 m from a tower; a span may cross a cable (checked below)
const R_SPAN = { 230: 10, 132: 8, 33: 6, 11: 0 } as const, R_TOWER = { 230: 15, 132: 12, 33: 8, 11: 0 } as const;
const avoid: AvoidSeg[] = [], hv: { ax: number; az: number; bx: number; bz: number; ya: number; yb: number; sag: number; line: string; kv: number }[] = [];
for (const L of POWER_LINES) {
  for (let k = 0; k + 1 < L.towers.length; k++) {
    const a = L.towers[k], b = L.towers[k + 1];
    avoid.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], r: R_SPAN[L.kv], line: L.id });
    hv.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], ya: a[2] + roundH(a[3]) - 3, yb: b[2] + roundH(b[3]) - 3, sag: sagOf(Math.hypot(b[0] - a[0], b[1] - a[1])), line: L.id, kv: L.kv });
  }
  for (const t of L.towers) avoid.push({ ax: t[0], az: t[1], bx: t[0], bz: t[1], r: R_TOWER[L.kv], line: L.id });
}

const P = new PolePlanner(W);
const lines = POLE_FEEDERS.map((f) => P.plan({ id: f.id, from: f.from, avoid, centre: { x: 0, z: 0 }, stopR: 620 }));
const dSeg = (x: number, z: number, a: { x: number; z: number }, b: { x: number; z: number }): number => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a.x - dx * t, z - a.z - dz * t); };

for (const L of lines) {
  console.log(`\n${L.id}: ${L.failed ? 'FAILED ' + L.failed : ''}`);
  if (L.failed) { ok(false, `${L.id} planned`); continue; }
  const span = L.spans.map((s) => s.len), maxSpan = Math.max(...span), minSpan = Math.min(...span), mean = span.reduce((a, b) => a + b, 0) / span.length;
  console.log(`  ${L.poles.length} poles, ${L.length.toFixed(0)} m (lead-in ${L.leadIn.toFixed(0)} m, road part ${L.roadLen.toFixed(0)} m), roads: ${L.roads.join(' + ')}, side ${L.side > 0 ? 'left' : 'right'}, entry ${L.entry?.road} at (${L.entry?.x.toFixed(0)}, ${L.entry?.z.toFixed(0)})`);
  console.log(`  spans: min ${minSpan.toFixed(0)}, mean ${mean.toFixed(0)}, max ${maxSpan.toFixed(0)} m; twin (strain) poles: ${L.poles.filter((p) => p.type === 'strain').length}; warnings: ${L.warnings.length}`);
  for (const w of L.warnings.slice(0, 12)) console.log('  warning: ' + w);
  const mid = L.poles.filter((p) => p.type !== 'terminal');
  ok(L.warnings.length === 0, `${L.id}: no warnings (${L.warnings.length})`);
  ok(L.poles.length >= 8, `${L.id}: ${L.poles.length} poles`);
  ok(L.poles.every((p) => !W.ground(p.x, p.z).wet), `${L.id}: no pole stands in water (wet = water > ground)`);
  ok(L.poles.every((p) => P.roadGap(p.x, p.z) >= ROAD_GAP_MIN - 0.01), `${L.id}: every pole is outside every road (pavement + shoulder) by >= ${ROAD_GAP_MIN} m: closest ${Math.min(...L.poles.map((p) => P.roadGap(p.x, p.z))).toFixed(1)} m (pavement edge is ${'>='} the shoulder further in)`);
  ok(L.poles.every((p) => !W.blocked(p.x, p.z)), `${L.id}: no pole in a building plot / site pad / mall / EVLab / airport / farm pad / rail corridor / substation pad`);
  ok(L.poles.every((p) => Math.abs(W.ground(p.x, p.z).h - p.y) < 0.05), `${L.id}: every pole stands on the ground`);
  { let steep = 0; for (const p of L.poles) { const g = W.ground; const gx = (g(p.x + 6, p.z).h - g(p.x - 6, p.z).h) / 12, gz = (g(p.x, p.z + 6).h - g(p.x, p.z - 6).h) / 12; if (Math.hypot(gx, gz) > 0.5 + 0.001) steep++; } ok(steep === 0, `${L.id}: no pole on ground steeper than 50% (${steep})`); }
  ok(L.spans.every((q) => q.len <= (q.wetLen > 0 ? PL.crossMax : PL.spanMax) + 0.01), `${L.id}: every span <= ${PL.spanMax} m, a river span <= ${PL.crossMax} m (longest ${maxSpan.toFixed(0)} m; ${L.spans.filter((q) => q.wetLen > 0).length} river span(s): ${L.spans.filter((q) => q.wetLen > 0).map((q) => q.len.toFixed(0) + ' m, ' + q.wetLen.toFixed(0) + ' m of water').join('; ') || '-'})`);
  ok(L.spans.filter((q) => q.wetLen > 0).every((q) => L.poles[q.a].cross && L.poles[q.b].cross && L.poles[q.a].type === 'strain' && L.poles[q.b].type === 'strain' && L.poles[q.a].h === PL.crossHeight), `${L.id}: both poles of a river span are tall twin poles (${PL.crossHeight} m)`);
  ok(minSpan >= 15, `${L.id}: no two poles closer than 15 m (shortest ${minSpan.toFixed(0)} m)`);
  { const road = L.poles.filter((p) => p.part === 'road'), lead = L.poles.filter((p) => p.part === 'lead'), rs = L.spans.filter((s) => L.poles[s.a].part === 'road' && L.poles[s.b].part === 'road').map((s) => s.len); const m = rs.reduce((a, b) => a + b, 0) / (rs.length || 1); ok(m > 30 && m < 52, `${L.id}: the road part has ${road.length} poles, mean span ${m.toFixed(0)} m (real 11 kV: 40-50 m); lead-in ${lead.length} poles`); }
  { let low = 1e9; for (const s of L.spans) low = Math.min(low, s.clear); ok(low >= POLE_CLEAR_HARD - 0.01, `${L.id}: the lowest conductor is >= ${POLE_CLEAR_HARD} m above the real ground on every span (lowest ${low.toFixed(1)} m)`); }
  { // the road part follows the road: the distance from the pole to the road centre line = edge + POLE_OFF, same side all the way
    let bad = 0, n = 0, dmax = 0;
    for (const p of L.poles.filter((q) => q.part === 'road')) { n++; let best = 1e9, edge = 0; for (const r of W.roads) { if (!L.roads.includes(r.name)) continue; for (let i = 0; i + 1 < r.xs.length; i++) { const d = dSeg(p.x, p.z, { x: r.xs[i], z: r.zs[i] }, { x: r.xs[i + 1], z: r.zs[i + 1] }); if (d < best) { best = d; edge = r.edge; } } } const off = best - (edge - SHOULDER_MARGIN); dmax = Math.max(dmax, off); if (off < ROAD_GAP_MIN - 0.01 || off > POLE_OFF + 14) bad++; }
    ok(bad === 0, `${L.id}: every road pole stands ${ROAD_GAP_MIN}..${POLE_OFF + 14} m beyond the outer edge of the road shoulder (nominal ${POLE_OFF} m) (${bad} of ${n} outside; furthest ${dmax.toFixed(1)} m)`); }
  { let near = 0; for (const p of mid) for (const s of avoid) if (dSeg(p.x, p.z, { x: s.ax, z: s.az }, { x: s.bx, z: s.bz }) < s.r - 0.01) near++; ok(near === 0, `${L.id}: no pole within 10 / 8 / 6 m (230 / 132 / 33 kV) of a transmission cable and 15 / 12 / 8 m of a tower (${near})`); }
  { // a span may cross a transmission cable (plan view) only with >= 5 m between the transmission conductor and the TOP of the pole line conductors (the pole top conductor is at h - 0.6)
    let cross = 0, tight = 0;
    for (const s of L.spans) { const a = L.poles[s.a], b = L.poles[s.b]; for (const q of hv) { const o = (p: { x: number; z: number }, r: { x: number; z: number }, t: { x: number; z: number }): number => (r.x - p.x) * (t.z - p.z) - (r.z - p.z) * (t.x - p.x); const c = { x: q.ax, z: q.az }, d = { x: q.bx, z: q.bz };
      if (!(o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0)) continue;
      cross++;
      const ex = b.x - a.x, ez = b.z - a.z, fx = q.bx - q.ax, fz = q.bz - q.az, den = ex * fz - ez * fx, u = ((q.ax - a.x) * fz - (q.az - a.z) * fx) / den, v = ((q.ax - a.x) * ez - (q.az - a.z) * ex) / den; // u along our span, v along the HV span
      const yHv = q.ya + (q.yb - q.ya) * v - 4 * q.sag * v * (1 - v), gx = a.x + ex * u, gz = a.z + ez * u, yOurs = a.y + a.h + LAYOUT[11].cond[2].dy + ((b.y + b.h) - (a.y + a.h)) * u, gap = yHv - yOurs;
      console.log(`  crossing: ${L.id} span ${s.a}-${s.b} under ${q.line}: transmission conductor ${gap.toFixed(1)} m above our top conductor`); if (gap < (q.kv === 33 ? 2.5 : 5)) tight++; } }
    ok(tight === 0, `${L.id}: ${cross} crossing(s) under a transmission line, each with >= 5 m (33 kV: 2.5 m) clearance to the transmission conductor (${tight} too tight)`); }
  { const a = L.poles[0], pad = placementOf(L.from), tp = terminalPoint(L.from, L.entry!.x, L.entry!.z); ok(Math.hypot(a.x - tp.x, a.z - tp.z) < 9, `${L.id}: starts at the ${L.from} terminal pole, ~20 m outside the pad (${Math.hypot(a.x - pad.x, a.z - pad.z).toFixed(0)} m from the pad centre)`); }
  { const e = L.poles[L.poles.length - 1]; ok(Math.hypot(e.x, e.z) < 640, `${L.id}: ends at the city fringe, ${Math.hypot(e.x, e.z).toFixed(0)} m from the city centre`); }
  { // the cables: the lowest conductor hangs at y + h - 3, 3 conductors per span, ordered
    let bad = 0, low = 1e9; for (let i = 0; i + 1 < L.poles.length; i++) { const a = L.poles[i], b = L.poles[i + 1], A = attach(11, { ...a, h: roundH(a.h) }), B = attach(11, { ...b, h: roundH(b.h) }); if (A.length !== 3 || B.length !== 3) bad++; for (let c = 0; c < 3; c++) for (const q of catenary(A[c], B[c], 12)) low = Math.min(low, q.y - W.ground(q.x, q.z).h); }
    ok(bad === 0 && LAYOUT[11].cond.length === 3 && LAYOUT[11].earth.length === 0, `${L.id}: 3 conductors per span, no earth wire`); ok(low >= POLE_CLEAR_HARD - 0.5, `${L.id}: every conductor point (all spans) is >= ${POLE_CLEAR_HARD - 0.5} m above the real ground (lowest ${low.toFixed(1)} m)`); }
}
const ts = lines.filter((l) => !l.failed).reduce((s, l) => s + l.poles.length, 0);
console.log(`\ntotal: ${ts} poles, ${(lines.reduce((s, l) => s + l.length, 0) / 1000).toFixed(2)} km`);

writeFileSync('docs/power_pole_e.json', JSON.stringify({ made: 'scripts/power-pole-check.ts', lines: lines.map((l) => ({ id: l.id, from: l.from, kv: 11, failed: l.failed ?? null, length: Math.round(l.length), leadIn: Math.round(l.leadIn), roads: l.roads, warnings: l.warnings, poles: l.poles.map((t) => [Math.round(t.x * 10) / 10, Math.round(t.z * 10) / 10, Math.round(t.y * 10) / 10, t.h, t.type, Math.round(t.yaw * 1000) / 1000, t.part]) })) }));
const row = (t: (typeof lines)[number]['poles'][number]) => `[${t.x.toFixed(1)}, ${t.z.toFixed(1)}, ${t.y.toFixed(2)}, ${roundH(t.h)}, '${t.type}', ${t.yaw.toFixed(3)}]`;
writeFileSync('src/power/PoleLinesData.ts', `// GENERATED by scripts/power-pole-check.ts (npm run test:power-pole). Do not edit by hand: change the planner / terrain and run the script again.\nimport type { TowerRow } from './PowerRoutesData';\nexport interface PoleLineData { id: string; from: string; kv: 11; poles: TowerRow[] }\nexport const POLE_LINES: PoleLineData[] = [\n${lines.filter((l) => !l.failed).map((l) => `  { id: '${l.id}', from: '${l.from}', kv: 11, poles: [\n${l.poles.map((t) => '    ' + row(t) + ',').join('\n')}\n  ] },`).join('\n')}\n];\n`);
console.log(fails === 0 ? '\nALL OK (docs/power_pole_e.json + src/power/PoleLinesData.ts written)' : `\n${fails} FAILED (docs/power_pole_e.json + src/power/PoleLinesData.ts written)`);
process.exit(fails ? 1 : 0);
