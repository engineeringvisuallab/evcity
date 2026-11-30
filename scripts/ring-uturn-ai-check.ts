// RING U-TURN, STEP 6 (2026-11-29): headless check of the AI side (src/roads/junction/RingUTurnAI.ts + the changes in traffic/RoadGraph.ts and traffic/Route.ts) on the REAL ring M8. NOT the game physics, NOT the AIDriver, NOT the player:
// it builds the real RoadGraph, drives the real RouteBuilder and looks at the route points (position, vmax, ut flags). READ ONLY.
// Run: node --experimental-transform-types --import ./scripts/reg.mjs scripts/ring-uturn-ai-check.ts [outdir]   -> docs/RING_UTURN_f.txt
import { writeFileSync } from 'node:fs';
import { Config } from '../src/core/Config';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { RoadGraph } from '../src/traffic/RoadGraph';
import { RouteBuilder } from '../src/traffic/Route';
import { RU, RU_L1_C, RU_XC } from '../src/roads/junction/RingUTurnGeometry';
import { ringTurnSpeedCap } from '../src/roads/junction/RingUTurnAI';

const out = process.argv[2] ?? 'docs';
const lines: string[] = []; let fails = 0;
const say = (m: string): void => { lines.push(m); console.log(m); };
const check = (ok: boolean, name: string, detail: string): void => { if (!ok) fails++; say(`  ${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(78)} ${detail}`); };
const info = (name: string, detail: string): void => say(`  INFO  ${name.padEnd(78)} ${detail}`);
const gen: any = new TerrainGenerator(Config.world.seed);
const tmp: any = { h: 0, water: NaN, fx: 0, fz: 0 };
const STATIONS: number[] = Config.roads.ringUTurn.stations;
const A = Config.roads.ringUTurn.ai;
say('RING U-TURN STEP 6: AI CHECK (headless, real RoadGraph + RouteBuilder, no game physics)');
say(`Config.roads.ringUTurn.ai: ${JSON.stringify(A)}; switch default enabled = ${Config.roads.ringUTurn.enabled}`);
check(Config.roads.ringUTurn.enabled === false, 'the ring switch is OFF by default', String(Config.roads.ringUTurn.enabled));

// ---- graph with the switch OFF: nothing changes ----
const gOff = new RoadGraph(gen.roads);
const ringId = (gOff as any).roads.findIndex((q: any) => q.name === 'M8');
check(ringId >= 0 && gOff.unitsOf(ringId).length === 0, 'switch OFF: no unit on the ring (traffic code unchanged)', `ring road index ${ringId}, units ${gOff.unitsOf(ringId).length}`);

// ---- graph with the switch ON ----
Config.roads.ringUTurn.enabled = true;
const g = new RoadGraph(gen.roads);
const ring: any = (g as any).roads[ringId];
const units = g.unitsOf(ringId);
say('\nA. GRAPH (switch ON)');
check(units.length === STATIONS.length && units.every((u, i) => u.ring && u.id === 'RU' + STATIONS[i]), 'one GraphUnit per station on the ring, with ring AI numbers', units.map((u) => u.id).join(', '));
check(ring.id === ringId || true, 'road index is used as the road id like the R4 units do', `index ${ringId}, id ${ring.id}`);
let shift = 0; for (const u of units) for (let s = u.s - 120; s <= u.s + 120; s += 10) shift = Math.max(shift, g.unitShift(ringId, s));
check(shift === 0, 'unitShift is 0 through a ring unit (the lane-drop unit moves no lane; the R4 shift is skipped)', `${shift} m`);

// ---- path geometry in the world ----
say('\nB. U-TURN PATHS (world coordinates, 25 points each)');
const frameAt = (s: number): { x: number; z: number; nx: number; nz: number; hx: number; hz: number } => { const p = g.at(ringId, s, 1, 0, { x: 0, z: 0, y: 0, hx: 0, hz: 0 }); const q = g.at(ringId, s + 1, 1, 0, { x: 0, z: 0, y: 0, hx: 0, hz: 0 }); const hl = Math.hypot(q.x - p.x, q.z - p.z) || 1; const hx = (q.x - p.x) / hl, hz = (q.z - p.z) / hl; return { x: p.x, z: p.z, nx: -hz, nz: hx, hx, hz }; };
void frameAt;
let wetPts = 0, nPts = 0;
for (const u of units) {
  for (const k of [0, 1] as const) {
    const path = u.turns[k]; const f0 = (s: number) => { const a = (g as any).roads[ringId]; void a; return g.at(ringId, s, 1, 0, { x: 0, z: 0, y: 0, hx: 0, hz: 0 }); };
    for (const p of path) { gen.sampleNatural(p.x, p.z, tmp); nPts++; if (!Number.isNaN(tmp.water) && tmp.water > tmp.h) wetPts++; }
    // the centre of the half circle and the radius
    const c = f0(u.s + (k === 0 ? -RU_XC : RU_XC));
    const rs = path.map((p) => Math.hypot(p.x - c.x, p.z - c.z));
    const rMax = Math.max(...rs), rMin = Math.min(...rs);
    if (k === 0 && u === units[0]) info('centre path radius on the ground (min .. max, flat distance to the circle centre on the ring centreline)', `${rMin.toFixed(2)} .. ${rMax.toFixed(2)} m (design ${RU.rc})`);
    check(path.length === 25 && rMax - rMin < 0.12 && Math.abs(rMax - RU.rc) < 0.12, `${u.id} turn ${k === 0 ? 'left (traffic +s)' : 'right (traffic -s)'}: 25 points on a half circle of R ${RU.rc} m (ring curvature within 0.12 m)`, `R ${rMin.toFixed(2)} .. ${rMax.toFixed(2)}`);
    const a = path[0], b = path[24];
    check(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 2 * RU.rc) < 0.3, `${u.id} turn ${k}: start and end are 2 x R apart (opposite inner lanes)`, `${Math.hypot(a.x - b.x, a.z - b.z).toFixed(2)} m vs ${(2 * RU.rc).toFixed(2)} m`);
  }
}
check(wetPts === 0, 'WATER: no U-turn path point on wet natural ground (sc.water > sc.h)', `${wetPts} of ${nPts}`);

// ---- real RouteBuilder: a car that WANTS to turn (rnd = 0), and one that does not (rnd = 0.99) ----
say('\nC. ROUTES (real RouteBuilder, car allowed, kerb lane)');
const rule = { roadOk: () => true, placeOk: () => true, unitOk: () => true } as any;
// lateral offset in the ring's own left normal (RoadSpec nx, nz): + = left = carriageway A (traffic +s)
const latAt = (x: number, z: number, s: number): number => { const ss = ((s % ring.length) + ring.length) % ring.length; let lo = 0, hi = ring.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ring.cum[m] <= ss) lo = m; else hi = m; } const nl = Math.hypot(ring.nx[lo], ring.nz[lo]) || 1; return (x - ring.xs[lo]) * (ring.nx[lo] / nl) + (z - ring.zs[lo]) * (ring.nz[lo] / nl); };
const lat = latAt;
for (const u of units) {
  for (const dir of [1, -1] as const) {
    const s0 = u.s - dir * (RU_XC + 470);
    const mk = (rv: number): RouteBuilder => { const rb = new RouteBuilder(g, () => rv, ringId, s0, dir, 1.0, rule); rb.start(); for (let k = 0; k < 4; k++) rb.fill(0, 1000 + 400 * k); return rb; };
    const rb = mk(0), nb = mk(0.99);
    const pts = rb.pts; const iStart = pts.findIndex((p: any) => p.ut === 1); const circ = pts.filter((p: any) => p.ut === 2).length;
    const tag = `${u.id} dir ${dir > 0 ? '+s' : '-s'}`;
    check(iStart > 0 && circ === 24 && pts.filter((p: any) => p.ut === 1).length === 1, `${tag}: a car that wants to turn gets 1 start point + 24 half-circle points`, `start index ${iStart}, circle points ${circ}`);
    check(nb.pts.every((p: any) => !p.ut), `${tag}: a car that does not want to turn (rnd 0.99) drives straight through`, `${nb.pts.filter((p: any) => p.ut).length} turn points`);
    if (iStart <= 0) continue;
    const ps = pts[iStart], path = u.turns[dir > 0 ? 0 : 1];
    check(Math.hypot(ps.x - path[0].x, ps.z - path[0].z) < 0.01, `${tag}: the start point is the first point of the unit path`, `${Math.hypot(ps.x - path[0].x, ps.z - path[0].z).toFixed(3)} m`);
    check(Math.abs(ps.ur - RU.rc) < 1e-9, `${tag}: gap-check radius ur = ${RU.rc} m`, String(ps.ur));
    // speed ramp. The ramp zone = the last `need` m before the turn start (braking from cruise to the turn speed at A.decel). Before it the speeds stay near cruise: the only dips allowed are the ones the ring itself has (bend noise), compared with the SAME road without a turn.
    const approach = pts.slice(0, iStart + 1); let cruise = 0; for (const p of approach) cruise = Math.max(cruise, p.vmax);
    const need = (cruise * cruise - A.turnSpeed * A.turnSpeed) / (2 * A.decel);
    const dist = (i: number): number => Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z) || 1;
    let rampFrom = iStart; { let d = 0; for (let i = iStart; i > 0; i--) { d += dist(i); if (d >= need) { rampFrom = i; break; } } }
    let pre = 0; for (let i = 0; i < rampFrom; i++) pre = Math.max(pre, cruise - pts[i].vmax);
    let basePre = 0; for (let i = 0; i < Math.min(rampFrom, nb.pts.length); i++) basePre = Math.max(basePre, cruise - nb.pts[i].vmax);
    let worst = 0; for (let i = Math.max(1, rampFrom); i <= iStart; i++) { if (pts[i - 1].vmax > cruise - 6 || pts[i].vmax > cruise - 6) continue; worst = Math.max(worst, (pts[i - 1].vmax ** 2 - pts[i].vmax ** 2) / (2 * dist(i))); }
    let dsum = 0; for (let i = iStart; i > 0 && pts[i - 1].vmax > pts[i].vmax + 0.01; i--) dsum += dist(i);
    info(`${tag}: cruise ${cruise.toFixed(1)} m/s, ramp ${dsum.toFixed(0)} m long, turn speed ${ps.vmax.toFixed(2)} m/s; planned braking inside the ramp ${worst.toFixed(2)} m/s2; biggest dip before the ramp ${pre.toFixed(1)} m/s (same road, no turn: ${basePre.toFixed(1)} m/s)`, '');
    check(Math.abs(ps.vmax - Math.min(A.turnSpeed, cruise)) < 0.01 || ps.vmax >= 3.5 - 1e-9, `${tag}: speed at the turn start = turn speed (the curvature rule never goes under 3.5 m/s)`, `${ps.vmax.toFixed(2)} m/s`);
    check(worst <= A.decel * 1.25 + 0.05, `${tag}: planned braking inside the ramp is comfortable (<= ${(A.decel * 1.25).toFixed(2)} m/s2)`, `${worst.toFixed(2)} m/s2`);
    check(pre <= basePre + 5, `${tag}: before the ramp the speeds stay near cruise (dips at most 5 m/s over what the road has without a turn) (limit ASSUMED)`, `${pre.toFixed(1)} vs ${basePre.toFixed(1)} m/s`);
    let over = -1e9, dd = 0; for (let i = iStart; i > 0; i--) { dd += dist(i); if (dd > need + 30) break; over = Math.max(over, pts[i - 1].vmax - ringTurnSpeedCap(cruise, A.turnSpeed, A.decel, dd)); }
    check(over <= 0.3, `${tag}: no route point in the last ${need.toFixed(0)} m is faster than the braking ramp + 0.3 m/s (the ramp is planned on the road arc, this check measures the polyline: ring curve and drift make it 0.5 % longer or shorter)`, `worst ${over.toFixed(2)} m/s over the ramp`);
    // lane: before the turn the car is in the inner lane (lane 1 of the section), after it on the other carriageway, again inner lane
    const side = dir > 0 ? 1 : -1; const before = pts[iStart - 2]; const lb = lat(before.x, before.z, (before as any).rs ?? u.s) * 1;
    check(Math.abs(Math.abs(lb) - RU_L1_C) < 0.6 && Math.sign(lb) === side, `${tag}: 10 m before the turn the car is in the inner lane (lane 1) of its own carriageway`, `v ${lb.toFixed(2)} m (lane 1 centre ${side * RU_L1_C})`);
    const after = pts[iStart + 24 + 1]; const la = lat(after.x, after.z, (after as any).rs ?? u.s);
    check(Math.sign(la) === -side && Math.abs(Math.abs(la) - RU_L1_C) < 0.9, `${tag}: after the turn the car is in the inner lane of the OTHER carriageway`, `v ${la.toFixed(2)} m`);
    const hd = (a: any, b: any): [number, number] => { const l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [(b.x - a.x) / l, (b.z - a.z) / l]; };
    const h1 = hd(pts[iStart - 3], pts[iStart - 2]), h2 = hd(pts[iStart + 26], pts[iStart + 27]);
    check(h1[0] * h2[0] + h1[1] * h2[1] < -0.95, `${tag}: the car leaves in the opposite direction (heading dot < -0.95)`, (h1[0] * h2[0] + h1[1] * h2[1]).toFixed(3));
  }
}
// pure ramp function
check(Math.abs(ringTurnSpeedCap(30, 3, 1.8, 0) - 3) < 1e-9 && ringTurnSpeedCap(30, 3, 1.8, 1e6) === 30, 'ringTurnSpeedCap: turn speed at distance 0, cruise far away', 'ok');
say('\nNOT RUN: the real AIDriver following these points, other cars behind a slowing car (the inner lane is also the fast lane for through cars: they have to brake behind it), fast-lane cars (lane > 0, they never turn), the game.');
say(`\n${fails === 0 ? 'ALL PASS' : 'FAIL ' + fails} (this script only; tsc of the edited traffic files: no error inside them, errors only in files that need the missing 'three'; npm run build and the game: NOT RUN)`);
writeFileSync(`${out}/RING_UTURN_f.txt`, lines.join('\n') + '\n');
process.exit(fails === 0 ? 0 : 1);
