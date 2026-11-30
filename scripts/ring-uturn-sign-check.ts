// RING U-TURN, STEP S9 (2026-11-30): headless check of the advance signs (src/roads/junction/RingUTurnSigns.ts) and of the median planting clearing (RingUTurnSwitch.ringUTurnMedianBlocked). READ ONLY.
// Run: node --experimental-transform-types --import ./scripts/reg.mjs scripts/ring-uturn-sign-check.ts [outdir]   -> docs/RING_UTURN_g.txt
import { writeFileSync } from 'node:fs';
import { Config } from '../src/core/Config';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { RING_SIGN, ringSignText, ringUTurnSignSpots } from '../src/roads/junction/RingUTurnSigns';
import { RU_LDECEL, RU_NOSE, RU_TAPP, RU_XC } from '../src/roads/junction/RingUTurnGeometry';
import { ringUTurnMedianBlocked } from '../src/roads/junction/RingUTurnSwitch';

const out = process.argv[2] ?? 'docs';
const STATIONS: number[] = Config.roads.ringUTurn.stations;
const lines: string[] = []; let fails = 0;
const say = (m: string): void => { lines.push(m); console.log(m); };
const check = (ok: boolean, name: string, detail: string): void => { if (!ok) fails++; say(`  ${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(76)} ${detail}`); };
const gen: any = new TerrainGenerator(Config.world.seed);
const ring: any = gen.roads.roads.find((r: any) => r.name === 'M8');
const tmp: any = { h: 0, water: NaN, fx: 0, fz: 0 };
const heightAt = (x: number, z: number): number => gen.heightAt(x, z);
say('RING U-TURN STEP S9: SIGN + MEDIAN CLEARING CHECK (headless, no three.js)');
const spots = ringUTurnSignSpots(ring, STATIONS, heightAt);

say('\n0. WATER (first): sc.water > sc.h at every sign post');
let wet = 0; for (const p of spots) { gen.sampleNatural(p.x, p.z, tmp); if (!Number.isNaN(tmp.water) && tmp.water > tmp.h) wet++; }
check(wet === 0, 'no sign post on wet natural ground', `${wet} of ${spots.length}`);

say('\n1. SIGNS');
check(spots.length === STATIONS.length * 2 * 3, '18 boards = 3 sites x 2 approaches x 3 kinds', String(spots.length));
check(spots.every((p) => [p.x, p.y, p.z, p.yaw].every(Number.isFinite)), 'no NaN in positions / yaw', '');
// frame at the ring: distance v from the centreline and the travel direction of the carriageway
const L = ring.length;
const fr = (s: number) => { const ss = ((s % L) + L) % L; let lo = 0, hi = ring.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ring.cum[m] <= ss) lo = m; else hi = m; } const h = Math.min(lo + 1, ring.cum.length - 1); let tx = ring.xs[h] - ring.xs[lo], tz = ring.zs[h] - ring.zs[lo]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl; const t = (ss - ring.cum[lo]) / ((ring.cum[h] - ring.cum[lo]) || 1); const nl = Math.hypot(ring.nx[lo], ring.nz[lo]) || 1; return { x: ring.xs[lo] + (ring.xs[h] - ring.xs[lo]) * t, z: ring.zs[lo] + (ring.zs[h] - ring.zs[lo]) * t, nx: ring.nx[lo] / nl, nz: ring.nz[lo] / nl, tx, tz }; };
let minOut = Infinity, maxOut = -Infinity, minDot = 1, maxDot = -1, bad = 0;
for (const p of spots) {
  const f = fr(p.s); const v = (p.x - f.x) * f.nx + (p.z - f.z) * f.nz; const side = p.carriageway === 'A' ? 1 : -1;
  const outside = Math.abs(v) - RING_SIGN.edge; minOut = Math.min(minOut, outside); maxOut = Math.max(maxOut, outside);
  if (Math.sign(v) !== side) bad++;
  const travel = side === 1 ? 1 : -1; const dot = p.fx * f.tx * travel + p.fz * f.tz * travel; minDot = Math.min(minDot, dot); maxDot = Math.max(maxDot, dot);
  // yaw consistency: local +z = (sin yaw, cos yaw) must be the face vector
  if (Math.hypot(Math.sin(p.yaw) - p.fx, Math.cos(p.yaw) - p.fz) > 1e-9) bad++;
}
check(bad === 0, 'every board is on its own carriageway side (A left of s, B right) and yaw = face vector', `${bad} bad`);
check(minOut > 0.5 && maxOut < 2.5, 'every post axis is 0.5 .. 2.5 m outside the pavement edge (22.1 m)', `${minOut.toFixed(2)} .. ${maxOut.toFixed(2)} m`);
check(maxDot < -0.98, 'every face looks AGAINST the traffic that approaches it (dot with travel direction < -0.98)', `${minDot.toFixed(3)} .. ${maxDot.toFixed(3)}`);
const dist = (p: typeof spots[number]): number => { const c = p.carriageway === 'A' ? p.site - RU_XC : p.site + RU_XC; return Math.abs(p.s - c); };
check(spots.every((p) => Math.abs(dist(p) - RING_SIGN.dist[p.kind]) < 1e-6), 'distance from the turning centre = 1000 / 500 / lane-zone start', spots.slice(0, 3).map((p) => dist(p).toFixed(0)).join(', ') + ' m (first site, carriageway A)');
check(Math.abs(RING_SIGN.dist.lane - (RU_LDECEL + RU_TAPP)) < 1e-9 && RING_SIGN.dist.lane < RING_SIGN.dist.m500, 'the lane board stands at the start of the lane-use change zone', `${RING_SIGN.dist.lane.toFixed(1)} m`);
let slope = 0; for (const p of spots) { const f = fr(p.s); slope = Math.max(slope, Math.abs(p.y - ring.ys[Math.min(ring.ys.length - 1, Math.round(p.s / (L / (ring.ys.length - 1))))] ) ); void f; }
say(`  INFO  post ground vs ring centreline y (rough, same index spacing assumed)                     max ${slope.toFixed(1)} m (embankment / cut: posts may stand on a slope)`);
for (const k of ['km1', 'm500', 'lane'] as const) { const t = ringSignText(k); check(!!t.bn1 && !!t.en1 && !!t.bn2 && !!t.en2 && !/\d/.test(t.bn2.replace(/[০-৯]/g, '')), `text ${k}`, `${t.bn1} / ${t.en1} / ${t.bn2} / ${t.en2}`); }

say('\n2. MEDIAN PLANTING CLEARING (ringUTurnMedianBlocked)');
check(Config.roads.ringUTurn.enabled === false && ringUTurnMedianBlocked('M8', STATIONS[0], 65) === false, 'switch OFF: nothing is blocked (the ring keeps its old planting)', 'false');
Config.roads.ringUTurn.enabled = true;
const sight = 65;
const zoneLen = RU_NOSE + sight;
check(STATIONS.every((S0) => ringUTurnMedianBlocked('M8', S0, sight) && ringUTurnMedianBlocked('M8', S0 + zoneLen - 0.5, sight) && ringUTurnMedianBlocked('M8', S0 - zoneLen + 0.5, sight)), 'switch ON: the unit middle and both ends of the sight zone are blocked', `zone +-${zoneLen.toFixed(1)} m`);
check(STATIONS.every((S0) => !ringUTurnMedianBlocked('M8', S0 + zoneLen + 0.5, sight) && !ringUTurnMedianBlocked('M8', S0 - zoneLen - 0.5, sight)), 'switch ON: 0.5 m beyond the zone is free', '');
check(!ringUTurnMedianBlocked('R4-1', STATIONS[0], sight) && !ringUTurnMedianBlocked('M6', STATIONS[0], sight), 'switch ON: other roads are never blocked', '');
Config.roads.ringUTurn.enabled = false;

say('\nNOT RUN: three.js layer (canvas texture, instancing), game look, sign collision (posts have none), overlap of the posts with the Hatikamrul / J1 structures, real Roadside.ts planting run (needs three), npm run build.');
say(fails === 0 ? '\nALL PASS (this script only; the layer / Roadside edits: tsc and npm run build NOT RUN)' : `\n${fails} FAIL`);
writeFileSync(`${out}/RING_UTURN_g.txt`, lines.join('\n') + '\n');
process.exit(fails === 0 ? 0 : 1);
