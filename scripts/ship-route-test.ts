// SH-3a / SH-4a headless test: npx tsx scripts/ship-route-test.ts
// For the ferry and the container ship: the route is deep enough (draft + margin) under the hull along the whole path (the dredged channel is in the terrain),
// a simulated call has sane speeds / accelerations, and the two ships never move in the shared lanes at the same time.
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { containerRoute, ferryRoute } from '../src/ships/ShipRoutes';
import { MOVING_PHASES, ShipTraffic, type ShipRoute } from '../src/ships/ShipTraffic';
import { SHIPS, type ShipSpec } from '../src/ships/ShipSpec';

let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const gen = new TerrainGenerator(Config.world.seed);
const sc = gen.makeSample();
const depth = (x: number, z: number): number => { gen.sample(x, z, sc); return Number.isNaN(sc.water) ? -1 : sc.water - sc.h; };

type Pt = { x: number; z: number; yaw: number };
const checkDepth = (name: string, spec: ShipSpec, need: number, pts: Pt[]): void => {
  let worst = 1e9, wx = 0, wz = 0;
  for (let i = 0; i < pts.length; i += 3) {
    const p = pts[i];
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = -fz, rz = fx;
    for (const [a, b] of [[0, 0], [spec.L / 2, 0], [-spec.L / 2, 0], [0, spec.B / 2], [0, -spec.B / 2], [spec.L / 2 - 5, spec.B / 2 - 2], [spec.L / 2 - 5, -spec.B / 2 + 2], [-spec.L / 2 + 5, spec.B / 2 - 2], [-spec.L / 2 + 5, -spec.B / 2 + 2]]) {
      const d = depth(p.x + fx * a + rx * b, p.z + fz * a + rz * b);
      if (d < worst) { worst = d; wx = p.x; wz = p.z; }
    }
  }
  ok(worst >= need, `${name}: shallowest water under the hull ${worst.toFixed(1)} m (need ${need.toFixed(1)}) near (${wx.toFixed(0)}, ${wz.toFixed(0)})`);
};

const testShip = (name: string, spec: ShipSpec, margin: number, route: ShipRoute): void => {
  console.log(`--- ${name}`);
  const need = spec.draft + margin;
  checkDepth('in path', spec, need, route.inPath.pts);
  if (route.astern) checkDepth('astern path (same line, stern first)', spec, need, route.inPath.pts);
  checkDepth('out path', spec, need, route.outPath.pts);
  const pts: Pt[] = [];
  for (let u = 0; u <= 1; u += 0.05) pts.push({ x: route.side.x0 + (route.side.x1 - route.side.x0) * u, z: route.side.z0 + (route.side.z1 - route.side.z0) * u, yaw: route.inPath.pts[route.inPath.pts.length - 1].yaw });
  checkDepth('sidestep / berth', spec, need, pts);
  console.log(`in path ${route.inPath.length.toFixed(0)} m, out path ${route.outPath.length.toFixed(0)} m, berth line z ${route.side.z1.toFixed(1)}`);
  const tr = new ShipTraffic(route, 'approach', 0);
  let t = 0, maxV = 0, maxA = 0, lastV = 0, prev = '', last = '';
  const phases: string[] = [];
  while (t < 9000 && phases.length < 9) {
    tr.update(0.1);
    t += 0.1;
    const v = tr.state.speed;
    if ((tr.state.phase === 'approach' || tr.state.phase === 'depart' || tr.state.phase === 'astern') && tr.state.phase === prev) { maxV = Math.max(maxV, v); maxA = Math.max(maxA, Math.abs(v - lastV) / 0.1); }
    lastV = v; prev = tr.state.phase;
    if (tr.state.phase !== last) { last = tr.state.phase; phases.push(`${t.toFixed(0)}s ${last}`); }
  }
  console.log(phases.join(' | '));
  ok(phases.some((p) => p.includes('berthed')) && phases.some((p) => p.includes('away')), `${name}: a full call (arrives, berths, leaves, goes away)`);
  if (route.astern) ok(phases.some((p) => p.includes('astern')), `${name}: leaves stern first`);
  ok(maxV <= spec.speedKn * 0.514 + 0.01, `${name}: top speed ${maxV.toFixed(1)} m/s <= ${(spec.speedKn * 0.514).toFixed(1)}`);
  ok(maxA < 0.4, `${name}: max acceleration ${maxA.toFixed(2)} m/s2 (smooth)`);
};

const fr = ferryRoute(), cr = containerRoute();
testShip('ferry', SHIPS.ferry, 2.5, fr);
testShip('container ship', SHIPS.container, 1.5, cr);

// the shared lanes: both ships start berthed, leave in turn (a moving ship blocks the other), 3 hours of game time
console.log('--- lanes');
const a = new ShipTraffic(fr, 'berthed'), b = new ShipTraffic(cr, 'berthed');
a.canStart = (): boolean => !MOVING_PHASES.includes(b.state.phase);
b.canStart = (): boolean => !MOVING_PHASES.includes(a.state.phase);
let both = 0, minSep = 1e9, callsA = 0, callsB = 0;
a.onPhase = (p): void => { if (p === 'approach') callsA++; };
b.onPhase = (p): void => { if (p === 'approach') callsB++; };
for (let t = 0; t < 3 * 3600; t += 0.2) {
  a.update(0.2); b.update(0.2);
  if (MOVING_PHASES.includes(a.state.phase) && MOVING_PHASES.includes(b.state.phase)) both++;
  if (a.state.inPort && b.state.inPort) minSep = Math.min(minSep, Math.hypot(a.state.x - b.state.x, a.state.z - b.state.z));
}
ok(both === 0, `never both moving at once (${both} steps), ferry calls ${callsA}, container calls ${callsB} in 3 h`);
ok(minSep > 120, `the ships stay apart in port: closest centres ${minSep.toFixed(0)} m`);
const berthed = new ShipTraffic(cr, 'berthed');
ok(Math.abs(berthed.state.z - cr.side.z1) < 0.01, 'berthed container ship is on the quay line');
process.exit(fails ? 1 : 0);
