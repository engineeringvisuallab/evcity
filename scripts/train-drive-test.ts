// TRAIN WALK / DRIVE check (2026-12-08, headless: no three.js scene, no DOM):
//   1. the player's own train appears on a free platform of a station, never on a track another train holds, and the timetable trains keep running;
//   2. driven with full power it departs, obeys ATP (never past a red signal, never over the platform end, never far over the line limit),
//      stops at the next platform by itself when braked, and can go on (several legs); the timetable trains keep making stops;
//   3. taking it off the line frees every block it held (the other trains are not blocked by a ghost);
//   4. walking: W through all coaches of a train ends in the driving trailer's cab and never leaves the car body (along / lateral limits).
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { TrainFleet, type Train } from '../src/trains/TrainSim';
import { DEFAULT_TRAIN_START, DEFAULT_TRAIN_SEED } from '../src/trains/TrainManager';
import { CONSIST, TRAIN } from '../src/trains/TrainConfig';
import { alongLimits, boardSpot, latLimit, walk } from '../src/trains/TrainWalk';

let bad = 0;
const fail = (m: string) => { bad++; if (bad < 40) console.log('FAIL', m); };
const gen = new TerrainGenerator(Config.world.seed);
const rail = gen.rail;
const fleet = new TrainFleet(rail, { seed: DEFAULT_TRAIN_SEED, signals: true });
for (const k of DEFAULT_TRAIN_START) fleet.spawn(k);
const ai = [...fleet.trains];
const sig = fleet.signals!;

console.log('== 1. spawn');
// a node that is held by a timetable train must refuse
const heldNode = ai[0].node;
if (fleet.spawnManual(heldNode)) fail('spawned on a held platform ' + heldNode);
if (fleet.trains.length !== ai.length) fail('refused spawn left a train in the fleet');
for (const [b, o] of sig.owner) if (!ai.some((t) => t.id === o)) fail(`refused spawn left block ${b} held by ${o}`);
let own: Train | null = null;
for (const key of fleet.graph.nodes.keys()) {
  own = fleet.spawnManual(key);
  if (own) { console.log('player train at', key, 'id', own.id); break; }
}
if (!own) throw new Error('no free platform at all');
if (ai.some((t) => t.id === own!.id)) fail('id reused');

console.log('== 2. drive');
const stopsBefore = ai.map((t) => t.stops);
let legs = 0, maxOver = 0, redPass = 0, overrun = 0;
const dt = TRAIN.dt;
for (let k = 0; k < (40 * 60) / dt; k++) {
  if (own.state === 'dwell') {
    own.departReq = true;
    own.throttle = 1;
  } else {
    // drive: full power, brake when the next platform is close (a lazy driver: ATP / stop assist must do the rest)
    const toGo = own.path.sStop - own.s;
    own.throttle = toGo < (own.v * own.v) / (2 * TRAIN.serviceBrake) + 60 ? -0.8 : 1;
  }
  const wasRun = own.state === 'run';
  fleet.update(dt);
  if (own.state === 'run') {
    maxOver = Math.max(maxOver, own.v - own.path.limitAt(own.s));
    if (own.signalLimit !== Infinity && own.s > own.signalLimit + 0.5) redPass++;
    if (own.s > own.path.sStop + 0.01) overrun++;
  } else if (wasRun) legs++;
}
console.log(`legs driven ${legs}, max over the line limit ${(maxOver * 3.6).toFixed(1)} km/h, red passes ${redPass}, overruns ${overrun}`);
if (legs < 3) fail('player train drove fewer than 3 legs in 40 min');
if (maxOver > TRAIN.maxSpeed * 0.1 + 1) fail('too fast over the limit');
if (redPass) fail('passed a red signal');
if (overrun) fail('overran a platform');
const moved = ai.filter((t, i) => t.stops > stopsBefore[i]).length;
console.log(`timetable trains that made stops meanwhile: ${moved} / ${ai.length}`);
if (moved < ai.length - 1) fail('timetable trains stopped running');

console.log('== 3. remove');
fleet.remove(own);
for (const [b, o] of sig.owner) if (o === own.id) fail('block still held after removal ' + b);
if (fleet.byId(own.id)) fail('still in the fleet');
for (let k = 0; k < (10 * 60) / dt; k++) fleet.update(dt);
for (const t of ai) if (sig.blockedBy.get(t.id) === own.id) fail('a train waits for the removed train');

console.log('== 4. walk');
{
  // from the loco end coach to the driving trailer: walk +"away from car 0" all the way
  const p = boardSpot(1);
  let steps = 0;
  const seen = new Set<number>([p.car]);
  while (steps++ < 4000) {
    const dir = CONSIST[p.car].flip ? 1 : -1; // away from car 0
    walk(p, dir * 0.05, 0);
    seen.add(p.car);
    const [a0, a1] = alongLimits(p.car);
    if (p.along < a0 - 1e-6 || p.along > a1 + 1e-6) fail(`along out of the car: car ${p.car} ${p.along}`);
    if (Math.abs(p.lat) > latLimit(p.car, p.along) + 1e-6) fail('lateral out');
  }
  console.log('cars walked through:', [...seen].join(','), 'ended in car', p.car, 'at', p.along.toFixed(2));
  if (p.car !== CONSIST.length - 1) fail('did not reach the driving trailer');
  if (p.along < 8.05) fail('did not reach the cab of the driving trailer');
  // never into the loco (no gangway)
  const q = boardSpot(1);
  for (let i = 0; i < 2000; i++) walk(q, (CONSIST[q.car].flip ? -1 : 1) * 0.05, 0);
  if (q.car !== 1) fail('walked into the locomotive');
  // sideways: stays in the aisle
  const r = boardSpot(2);
  walk(r, 0, 5);
  if (Math.abs(r.lat) > 0.51) fail('left the aisle sideways');
}

console.log(bad ? `\n${bad} FAIL` : '\nALL OK');
process.exit(bad ? 1 : 0);
