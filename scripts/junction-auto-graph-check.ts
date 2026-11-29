import * as fs from 'fs';
import { Config } from '../src/core/Config';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { RoadGraph } from '../src/traffic/RoadGraph';
import { planRoute } from '../src/traffic/RoutePlanner';
import { RouteBuilder } from '../src/traffic/Route';
import { UT, UT_XC, UT_FULL, utFrame } from '../src/roads/UTurnUnits';
import { unitVehicleOk } from '../src/traffic/UTurnGap';
import { turnOuterRadius } from '../src/roads/UTurns';
import { SPECS } from '../src/vehicles/VehicleSpec';
// AUTO CONNECT AT GRADE, A-6 step 1 + 2 (headless): RoadGraph knows the auto pads (autoStations / autoArms); step 2: the auto T pads are junctions for the route planner (pad number = net.pads.length + k) behind Config.roads.autoJunction.traffic; roundabouts not yet.
// Run: node --experimental-transform-types --import ./scripts/reg.mjs scripts/junction-auto-graph-check.ts docs  -> docs/A6_GRAPH_OUTPUT.txt
const out = process.argv[2] ?? 'docs';
const lines: string[] = [];
let fails = 0;
const P = (s: string): void => { lines.push(s); console.log(s); };
const T = (name: string, ok: boolean, text: string): void => { if (!ok) fails++; P(`  [${ok ? 'PASS' : 'FAIL'}] ${name}: ${text}`); };
const oldDump = (g: RoadGraph): string => JSON.stringify(g.roads.map((_, i) => g.stations(i))) + JSON.stringify(g.net.pads.map((_, p) => g.arms(p)));

P('AUTO CONNECT AT GRADE, A-6 step 1: traffic RoadGraph knows the auto pads');
Config.roads.autoJunction.enabled = false;
const g0: any = new TerrainGenerator(Config.world.seed);
const G0 = new RoadGraph(g0.roads);
T('flag OFF: no auto stations', G0.roads.every((_, i) => G0.autoStations(i).length === 0), 'autoStations empty on every road');
const old0 = oldDump(G0);

// step 2 sub-flag OFF: the routing graph must be exactly the old one
Config.roads.autoJunction.enabled = true;
Config.roads.autoJunction.traffic = false;
const gT: any = new TerrainGenerator(Config.world.seed);
const GT = new RoadGraph(gT.roads);
T('traffic sub-flag OFF: stations / arms identical to the flag OFF game', oldDump(GT) === old0, 'routing graph unchanged (the read-only autoStations are still there)');
Config.roads.autoJunction.traffic = true;
const g1: any = new TerrainGenerator(Config.world.seed);
const net = g1.roads;
const G1 = new RoadGraph(net);
const ap = net.autoPads;
T('flag ON: auto pads built', !!ap && (Config.roads.autoJunction.all ? ap.count > 0 : ap.count === Config.roads.autoJunction.ids.length), Config.roads.autoJunction.all ? `${ap ? ap.count : 0} pads (all passing junctions)` : `${ap ? ap.count : 0} pads of ${Config.roads.autoJunction.ids.length}`);
if (!ap) { fs.writeFileSync(`${out}/A6_GRAPH_OUTPUT.txt`, lines.join('\n') + '\n'); process.exit(1); }
const base = net.pads.length;
const oldPart = JSON.stringify(G1.roads.map((_, i) => G1.stations(i).filter((q) => q.pad < base))) + JSON.stringify(net.pads.map((_, p) => G1.arms(p)));
const oldPart0 = JSON.stringify(G0.roads.map((_, i) => G0.stations(i))) + JSON.stringify(G0.net.pads.map((_, p) => G0.arms(p)));
T('old pads: stations / arms identical with the flag ON and OFF', oldPart === oldPart0, 'Station / arms lists of the old pads are the same (only auto stations are added)');

let nLegs = 0, nLinked = 0, worst = 0, badId = 0, badS = 0, dup = 0, through = 0;
for (let k = 0; k < ap.count; k++) {
  const pad = ap.padAt(k);
  if (pad.type === 'uturn') { T(`unit ${pad.id} is no junction for the traffic`, G1.autoArms(k).length === 0, `${G1.autoArms(k).length} arms (must be 0)`); continue; } // STEP 4b-2
  const arms = G1.autoArms(k);
  nLegs += pad.legs.length; nLinked += arms.length;
  const seen = new Map<number, number>();
  let wd = 0;
  for (const a of arms) {
    const lg = pad.legs[a.leg];
    const r = G1.roads[a.roadId];
    if (!r || r.id !== a.roadId || lg.roadId !== a.roadId) badId++;
    if (!r || a.s < 0 || a.s > r.length + 1e-6) badS++;
    // a through road of a T has two legs (one each side of the junction): same road, same s, at most 2 per pad
    const prev = seen.get(a.roadId);
    if (prev !== undefined) { through++; if (Math.abs(prev - a.s) > 1e-6) dup++; }
    seen.set(a.roadId, a.s);
    if (arms.filter((q) => q.roadId === a.roadId).length > 2) dup++;
    const st = G1.autoStations(a.roadId).find((q) => q.autoPad === k && q.leg === a.leg);
    if (!st) badId++; else { wd = Math.max(wd, st.dist); worst = Math.max(worst, st.dist); }
  }
  P(`  ${pad.id} ${pad.type}: ${arms.length} of ${pad.legs.length} legs linked, roads ${arms.map((a) => G1.roads[a.roadId].name + '@' + a.s.toFixed(0)).join(' ')}, farthest station ${wd.toFixed(1)} m from the pad centre`);
}
T('every leg of every auto pad has a station', nLinked === nLegs, `${nLinked} of ${nLegs} legs linked`);
T('station roads and s are valid', badId === 0 && badS === 0, `${badId} wrong road ids, ${badS} s out of range`);
T('a road with two legs in one pad (through road) gets the same s on both', dup === 0, `${through} through-road legs (T pads), ${dup} with a different s or more than 2 legs`);
T('station is close to the pad', worst <= 40, `farthest road point ${worst.toFixed(1)} m from a pad centre (limit 40 m)`);
let sorted = true;
for (let i = 0; i < G1.roads.length; i++) { const a = G1.autoStations(i); for (let j = 1; j < a.length; j++) if (a[j].s < a[j - 1].s) sorted = false; }
T('auto stations sorted by s', sorted, 'sorted on every road');
// ---- A-6 step 2: the auto T pads are junctions for the route planner
P('--- A-6 step 2: routing');
let nT = 0, nRb = 0, badArms = 0, badSt = 0, noRoute = 0, tried = 0, found = 0;
for (let k = 0; k < ap.count; k++) {
  const pad = ap.padAt(k);
  if (pad.type === 'uturn') continue; // STEP 4b-2
  const padNo = base + k;
  const arms = G1.arms(padNo);
  if (pad.type !== 'T') { nRb++; if (arms.length !== 0 || G1.roads.some((_, i) => G1.stations(i).some((q) => q.pad === padNo))) badArms++; continue; }
  nT++;
  const roadsOfPad = new Set(pad.legs.map((l) => l.roadId));
  if (arms.length !== roadsOfPad.size) badArms++;
  for (const a of arms) { const st = G1.stations(a.roadId).filter((q) => q.pad === padNo); if (st.length !== 1 || Math.abs(st[0].s - a.s) > 1e-6) badSt++; }
  let okRoads = 0;
  for (const a of arms) {
    // approach this pad on road a, aim at every other road (both directions), 100 m past the pad or as far as the road goes
    const r = G1.roads[a.roadId];
    const dirA: 1 | -1 = a.s > r.length / 2 ? 1 : -1; // the side with more road: drive towards the pad from there
    const sStart = Math.min(Math.max(a.s - dirA * Math.min(100, dirA > 0 ? a.s : r.length - a.s), 0), r.length);
    if (Math.abs(a.s - sStart) < 20) continue; // too short a road to start on
    let got = false;
    for (const b of arms) {
      if (b.roadId === a.roadId) continue;
      const rb = G1.roads[b.roadId];
      for (const d of [1, -1] as const) {
        const room = d > 0 ? rb.length - b.s : b.s;
        if (room < 60) continue;
        tried++;
        const plan = planRoute(G1, { roadId: a.roadId, s: sStart, dir: dirA }, { roadId: b.roadId, s: b.s + d * Math.min(100, room - 5) });
        if (plan && plan.length > 0 && plan[0].pad === padNo) { found++; got = true; }
      }
    }
    // the through road of a T (2 legs) also runs straight on: a target further along the same road
    if (!got) { /* not every road can start a route (a dead-end minor road end) */ } else okRoads++;
  }
  P(`  ${pad.id}: pad number ${padNo}, ${arms.length} roads in the arm list, routes found from ${okRoads} of ${arms.length} roads`);
  if (okRoads < 1) noRoute++;
}
T('auto T pads are junctions (pad number base + k)', (Config.roads.autoJunction.all ? nT > 0 : nT === 11) && badArms === 0 && badSt === 0, `${nT} T pads, ${badArms} wrong arm lists, ${badSt} wrong stations; ${nRb} roundabouts keep no station and no arms`);
T('the route planner finds routes through the T pads', noRoute === 0 && found > 0, `${found} of ${tried} start / target pairs routed through an auto pad; ${noRoute} pads without any route`);

// ---- the real RouteBuilder drives through every T pad (40 seeded runs per approach)
P('--- A-6 step 2: RouteBuilder driving');
const rule = { roadOk: () => true, placeOk: () => true };
let seed = 11;
const rnd = (): number => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
let nApp = 0, nRuns = 0, runsThrough = 0, maxJump = 0, maxDy = 0, appNoExit = 0, appNoThrough = 0, runsOnPadRoad = 0;
for (let k = 0; k < ap.count; k++) {
  const pad = ap.padAt(k);
  if (pad.type !== 'T') continue;
  const padNo = base + k;
  const armList = G1.arms(padNo);
  const padRoads = new Set(armList.map((a) => a.roadId));
  const summary: string[] = [];
  let padJump = 0, padDy = 0, padMiss = 0;
  for (const a of armList) {
    const r = G1.roads[a.roadId];
    for (const dir of [1, -1] as const) {
      const sStart = Math.min(Math.max(a.s - dir * 100, 0), r.length);
      if (Math.abs(a.s - sStart) < 30) continue; // no room to drive up to the pad on this side
      nApp++;
      const out = new Map<string, number>();
      let through = 0;
      for (let rep = 0; rep < 40; rep++) {
        const rb = new RouteBuilder(G1, rnd, a.roadId, sStart, dir, 0.9, rule);
        rb.start();
        rb.fill(0, 400);
        const pts = rb.pts;
        nRuns++;
        let nearest = 1e9;
        for (let i = 0; i < pts.length; i++) {
          nearest = Math.min(nearest, Math.hypot(pts[i].x - pad.x, pts[i].z - pad.z));
          if (i > 0) { const jj = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z), dd = Math.abs(pts[i].y - pts[i - 1].y); maxJump = Math.max(maxJump, jj); maxDy = Math.max(maxDy, dd); padJump = Math.max(padJump, jj); padDy = Math.max(padDy, dd); }
        }
        if (nearest < 16) { through++; runsThrough++; }
        const key = `${G1.roads[rb.roadId].name}${rb.dir > 0 ? '+' : '-'}`;
        out.set(key, (out.get(key) ?? 0) + 1);
        if (padRoads.has(rb.roadId)) runsOnPadRoad++;
      }
      if (through < 40) { appNoThrough++; padMiss++; }
      summary.push(`${r.name}${dir > 0 ? '+' : '-'} -> ${[...out.entries()].map(([q, n]) => q + ':' + n).join(' ')}`);
    }
  }
  P(`  ${pad.id} (pad ${padNo}): ${summary.join(' | ')}`);
  if (padJump > 8 || padDy > 1.5 || padMiss > 0) P(`  !! ${pad.id} (${[...padRoads].map((q) => G1.roads[q].name).join(' / ')}): approaches with a miss ${padMiss}, biggest jump ${padJump.toFixed(2)} m, biggest height step ${padDy.toFixed(2)} m`);
}
T('cars pass the pad on every approach', appNoThrough === 0 && nApp >= 20, `${nApp} approaches x 40 runs = ${nRuns} routes, every route passes within 16 m of the pad centre (${runsThrough} of ${nRuns}); approaches with a miss: ${appNoThrough}`);
T('routes are smooth', maxJump <= 8 && maxDy <= 1.5, `biggest point-to-point jump ${maxJump.toFixed(2)} m (limit 8), biggest height step ${maxDy.toFixed(2)} m (limit 1.5)`);
T('cars leave onto a road of the pad', runsOnPadRoad > 0, `${runsOnPadRoad} of ${nRuns} routes end on one of the pad's own roads (the rest drive on along the through road beyond the 400 m window, which may be another road)`);

// ---- STEP 4c: AI cars turn round in the U-turn units
P('--- STEP 4c: AI U-turn in the units');
{
  const A = Config.roads.uturnUnit.ai;
  const saved = { min: A.chanceMin, max: A.chanceMax, en: A.enabled };
  const ruleU = { roadOk: () => true, placeOk: () => true, unitOk: () => true };
  const lat = (u: { roadId: number; s: number }, x: number, z: number, along: number): number => { const f = utFrame(G1.roads[u.roadId], along); return (x - f.x) * f.nx + (z - f.z) * f.nz; };
  let farJump = 0, diverted = 0, nUnits = 0, nRuns2 = 0, okStart = 0, okPath = 0, okEnd = 0, okOut = 0, okLane = 0, jump = 0, dy = 0, bad = 0;
  const units: Array<{ id: string; roadId: number; s: number; turns: any }> = [];
  for (let i = 0; i < G1.roads.length; i++) for (const u of G1.unitsOf(i)) units.push(u as never);
  nUnits = units.length;
  T('the traffic graph knows every unit', nUnits === net.uturnUnits.length && nUnits > 0, `${nUnits} units in the graph, ${net.uturnUnits.length} built`);
  // forced: every driver turns (chance 1), start 260 m before the U-turn start
  A.chanceMin = 1; A.chanceMax = 1; A.enabled = true;
  for (const u of units) for (const dir of [1, -1] as const) {
    const r = G1.roads[u.roadId];
    const sT = u.s - dir * UT_XC, sStart = sT - dir * 260;
    if (sStart < 5 || sStart > r.length - 5) continue;
    nRuns2++;
    const rb = new RouteBuilder(G1, rnd, u.roadId, sStart, dir, 0.9, ruleU);
    rb.start(); rb.fill(0, 700);
    const pts = rb.pts;
    const i1 = pts.findIndex((q) => q.ut === 1);
    const n2 = pts.filter((q) => q.ut === 2).length;
    if (i1 < 0 && !pts.some((q) => q.rid === u.roadId && ((q.rs ?? 0) - sT) * dir >= 0)) { diverted++; continue; } // the driver took a junction before the unit (random choice of the route): he never reached it
    if (i1 < 0) { bad++; P(`  !! ${u.id} dir ${dir} on ${r.name}: no U-turn in the route (${pts.length} points, terminal ${rb.terminal}, roads ${[...new Set(pts.map((q) => q.rid))].join(',')}, s ${sStart.toFixed(0)} -> ${(pts[pts.length - 1].rs ?? 0).toFixed(0)}, unit at ${u.s.toFixed(0)})`); continue; }
    okStart++;
    const path = dir > 0 ? u.turns[0] : u.turns[1];
    let same = n2 === 24 && Math.abs(pts[i1].x - path[0].x) < 1e-6 && Math.abs(pts[i1].z - path[0].z) < 1e-6;
    for (let k = 1; k <= 24 && same; k++) if (Math.abs(pts[i1 + k].x - path[k].x) > 1e-6 || Math.abs(pts[i1 + k].z - path[k].z) > 1e-6 || pts[i1 + k].ut !== 2) same = false;
    if (same) okPath++; else P(`  !! ${u.id} dir ${dir}: the half circle is not the unit path (${n2} circle points)`);
    // lane: before the start the car is in the inner lane (6.4 m from the centreline, side of its travel), after the circle in the inner lane of the other side
    const before = pts[i1 - 1], endp = pts[i1 + 24];
    const offB = lat(u, before.x, before.z, before.rs ?? u.s) * dir, offE = lat(u, endp.x, endp.z, sT) * dir;
    if (Math.abs(offB - UT.rc) < 0.2) okLane++; else P(`  !! ${u.id} dir ${dir}: lane before the U-turn ${offB.toFixed(2)} m (want ${UT.rc})`);
    if (Math.abs(offE + UT.rc) < 0.05) okEnd++; else P(`  !! ${u.id} dir ${dir}: end of the half circle ${offE.toFixed(2)} m (want ${-UT.rc})`);
    // afterwards: same road, driving the other way (arc position falls for dir +1, grows for dir -1), heading opposite
    const after = pts.slice(i1 + 25, i1 + 25 + 16); // the first 80 m after the circle (a junction further on may take the car to another road)
    let out = after.length >= 8 && after.every((q) => q.rid === u.roadId);
    for (let k = 1; k < after.length && out; k++) if ((after[k].rs! - after[k - 1].rs!) * dir > 0.01) out = false;
    if (out) okOut++; else P(`  !! ${u.id} dir ${dir}: the route does not drive on the other way after the circle (${after.length} points)`);
    // the jump / height step of the UNIT itself: from 10 points before the start to 16 points after the circle (the same 80 m window as 'after'); a junction pad further along the route has its own known route jump (Step 6) and is only reported as a NOTE
    for (let k = 1; k < pts.length; k++) {
      const jj = Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z), dd = Math.abs(pts[k].y - pts[k - 1].y);
      if (k >= i1 - 10 && k <= i1 + 25 + 16) { jump = Math.max(jump, jj); dy = Math.max(dy, dd); } else { farJump = Math.max(farJump, jj); }
    }
  }
  nRuns2 -= diverted;
  P(`  ${nRuns2} forced runs (unit x direction; ${diverted} more left the road at a junction before the unit and are not counted): ${okStart} turn, ${okPath} on the unit path, ${okLane} in the inner lane before, ${okEnd} end in the opposite inner lane, ${okOut} drive on the other way`);
  T('every forced driver finds the unit and turns', nRuns2 >= 20 && okStart === nRuns2 && bad === 0, `${okStart} of ${nRuns2} runs have a U-turn`);
  T('the half circle IS the unit path (25 points, centre radius 6.4 m)', okPath === nRuns2, `${okPath} of ${nRuns2}`);
  T('before: inner lane; after: inner lane of the other carriageway', okLane === nRuns2 && okEnd === nRuns2, `lane before ${okLane}, end of circle ${okEnd} of ${nRuns2} (limit 0.2 / 0.05 m)`);
  T('after the circle the car drives on the other way on the same road', okOut === nRuns2, `${okOut} of ${nRuns2}`);
  if (farJump > 8) P(`  NOTE route jump ${farJump.toFixed(2)} m outside the unit window (a junction pad further along the route, not the unit)`);
  T('U-turn routes are smooth (jump <= 8 m, height step <= 1.5 m)', jump <= 8 && dy <= 1.5, `biggest jump ${jump.toFixed(2)} m, biggest height step ${dy.toFixed(2)} m over ${nRuns2} routes`);
  // closer than minDist: no decision
  let close = 0, closeTurn = 0;
  for (const u of units) for (const dir of [1, -1] as const) {
    const r = G1.roads[u.roadId]; const sStart = u.s - dir * UT_XC - dir * 60;
    if (sStart < 5 || sStart > r.length - 5) continue;
    close++;
    const rb = new RouteBuilder(G1, rnd, u.roadId, sStart, dir, 0.9, ruleU); rb.start(); rb.fill(0, 300);
    if (rb.pts.some((q) => q.ut)) closeTurn++;
  }
  T('no U-turn when the start is closer than 100 m (no room for the lane change)', close > 0 && closeTurn === 0, `${closeTurn} of ${close} runs started 60 m before the unit turned`);
  // chance 3..6 %
  A.chanceMin = saved.min; A.chanceMax = saved.max;
  let n = 0, nt = 0;
  for (const u of units) for (const dir of [1, -1] as const) {
    const r = G1.roads[u.roadId]; const sStart = u.s - dir * UT_XC - dir * 220;
    if (sStart < 5 || sStart > r.length - 5) continue;
    for (let rep = 0; rep < 300; rep++) { const rb = new RouteBuilder(G1, rnd, u.roadId, sStart, dir, 0.9, ruleU); rb.start(); rb.fill(0, 260); n++; if (rb.pts.some((q) => q.ut === 1)) nt++; }
  }
  T('chance of a U-turn is 3 to 6 %', n > 1000 && nt / n > 0.03 && nt / n < 0.06, `${nt} of ${n} drivers turned (${((100 * nt) / n).toFixed(1)} %), the draw is uniform 3..6 % per driver (average 4.5 %)`);
  // only cars: bus, truck never; the real vehicle specs
  const okIds: string[] = [], noIds: string[] = [];
  for (const [id, sp] of Object.entries(SPECS)) (unitVehicleOk(sp as never) ? okIds : noIds).push(`${id} (${turnOuterRadius(sp as never).toFixed(1)} m)`);
  P(`  may turn: ${okIds.join(', ')}`); P(`  never: ${noIds.join(', ')}`);
  const bad2 = ['bus', 'truck', 'tanker', 'tractor', 'combine', 'tank'].filter((id) => unitVehicleOk((SPECS as never)[id]));
  T('only cars and pickups turn in a unit (never bus / truck)', okIds.length >= 2 && okIds.some((q) => q.startsWith('sedan')) && bad2.length === 0, `allowed ${okIds.length}, bus / truck / tanker / tractor / combine / tank allowed: ${bad2.length}`);
  // no AI U-turn when the flag is off, and a driver without unitOk never turns; both still drive on the shifted lanes
  A.enabled = false; A.chanceMin = 1; A.chanceMax = 1;
  let offTurn = 0, shiftBad = 0, shiftN = 0;
  for (const u of units) for (const dir of [1, -1] as const) {
    const r = G1.roads[u.roadId]; const sStart = u.s - dir * 200;
    if (sStart < 5 || sStart > r.length - 5) continue;
    const rb = new RouteBuilder(G1, rnd, u.roadId, sStart, dir, 0.9, ruleU); rb.start(); rb.fill(0, 420);
    if (rb.pts.some((q) => q.ut)) offTurn++;
    // through the middle of the unit the kerb lane lies 2.15 m further out: 7.75 + 2.15 = 9.9 m; the asphalt of the unit reaches 13.65 m
    for (const q of rb.pts) { const x = (q.rs ?? 0) - u.s; if (Math.abs(x) > UT_FULL - 1 || q.rid !== u.roadId) continue; shiftN++; const o = Math.abs(lat(u, q.x, q.z, q.rs ?? u.s)); if (Math.abs(o - 9.9) > 0.3) shiftBad++; }
  }
  T('flag OFF: no AI U-turn', offTurn === 0, `${offTurn} routes turned with Config.roads.uturnUnit.ai.enabled = false`);
  T('cars that do not turn follow the shifted kerb lane through the unit', shiftN > 50 && shiftBad === 0, `${shiftN} route points inside the full-width part of the units: ${shiftBad} off 9.9 m by more than 0.3 m`);
  A.enabled = saved.en; A.chanceMin = saved.min; A.chanceMax = saved.max;
}

P(fails === 0 ? 'RESULT ALL PASS' : `RESULT ${fails} FAIL`);
fs.writeFileSync(`${out}/A6_GRAPH_OUTPUT.txt`, lines.join('\n') + '\n');
process.exit(fails === 0 ? 0 : 1);
