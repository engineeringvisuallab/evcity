// Headless test of the 250 km/h speedboat, its wake and the AI pilot (real Rapier): npx tsx scripts/boat-250-test.ts
import * as THREE from 'three';
import { EventBus, type EngineEvents } from '../src/core/EventBus';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { FloatingOrigin } from '../src/world/FloatingOrigin';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { TerrainPhysics } from '../src/terrain/TerrainPhysics';
import { buildChunkMeshData } from '../src/terrain/TerrainMeshData';
import { Boat, type BoatInput } from '../src/boats/Boat';
import { BoatDriver, openRun } from '../src/boats/BoatAI';
import { WakeRibbon } from '../src/boats/WakeRibbon';
import { Config } from '../src/core/Config';
import { worldToChunkCoord, chunkKey } from '../src/world/WorldGrid';

let fails = 0;
const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

// ---- wake shape (pure maths) ----
{
  const v = 40; // m/s = 144 km/h
  const trough = WakeRibbon.height(1, 0, v).h;
  const ridge = WakeRibbon.height(6, 0.34 * v * 6 + 1.1, v);
  ok(trough < -0.05, `wake: the hull leaves a trough (${trough.toFixed(2)} m)`);
  ok(Math.abs(ridge.h) > 0.1 && ridge.foam > 0.05, `wake: a Kelvin arm runs out sideways (${ridge.h.toFixed(2)} m high, foam ${ridge.foam.toFixed(2)})`);
  ok(Math.abs(WakeRibbon.height(9.5, 0, v).h) < 0.12, 'wake: calms down after ~10 s');
  ok(WakeRibbon.height(3, 0, 0).foam < 0.01, 'wake: a boat at rest makes none');
}

const gen = new TerrainGenerator(Config.world.seed);
const sc = gen.makeSample();
const deep = (x: number, z: number, d = 8) => { gen.sample(x, z, sc); return !Number.isNaN(sc.water) && sc.water - sc.h >= d; };
let best = { x: 0, z: 0, yaw: 0, run: 0 };
for (let x = -9000; x <= 9000; x += 500) for (let z = -9000; z <= 19000; z += 500) {
  if (!deep(x, z)) continue;
  for (let k = 0; k < 8; k++) {
    const yaw = (k / 8) * Math.PI * 2;
    const run = openRun(gen, sc, x, z, yaw, 4200, 8, 20, 25);
    if (run > best.run) best = { x, z, yaw, run };
  }
}
console.log(`open run ${best.run} m from (${best.x}, ${best.z}) yaw ${((best.yaw * 180) / Math.PI).toFixed(0)}`);
ok(best.run >= 3000, 'there is >= 3 km of open deep water for the test');

const bus = new EventBus<EngineEvents>();
const physics = await PhysicsWorld.create(bus);
const root = new THREE.Group();
const scene = new THREE.Scene();
const origin = new FloatingOrigin(root, bus);
const tp = new TerrainPhysics(physics, origin, bus);
const loaded = new Set<string>();
const ensure = (x: number, z: number) => {
  const { cx, cz } = worldToChunkCoord(x, z);
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
    const k = chunkKey(cx + dx, cz + dz);
    if (loaded.has(k)) continue;
    loaded.add(k);
    const m = buildChunkMeshData(gen, cx + dx, cz + dz, 128, 8, 0);
    bus.emit('chunk:loaded', { key: k, cx: cx + dx, cz: cz + dz, lod: 0, vertsPerSide: 128, heights: m.heights });
  }
};
ensure(best.x, best.z);
for (let i = 0; i < 30; i++) tp.update(0.2, best.x, best.z);
gen.sample(best.x, best.z, sc);
const boat = new Boat({ physics, terrain: gen, origin, scene, bus }, new THREE.Vector3(best.x, sc.water + 0.25, best.z), best.yaw);
boat.setEnabled(true);
const body = boat.body;
const world = () => { const t = body.translation(); return { x: t.x + origin.origin.x, z: t.z + origin.origin.z }; };
let simT = 0;
const step = (inp: BoatInput | null, n: number, ai?: BoatDriver) => {
  for (let i = 0; i < n; i++) {
    const w = world();
    if (i % 12 === 0) { ensure(w.x, w.z); tp.update(0.2, w.x, w.z); }
    if (ai) { ai.update(1 / 60); inp = ai.input; }
    boat.fixedUpdate(1 / 60, inp);
    physics.step();
    boat.afterStep();
    simT += 1 / 60;
    if (i % 4 === 0) boat.update(1, 1 / 15); // render side: wake ribbon
  }
};
const place = () => {
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), best.yaw);
  gen.sample(best.x, best.z, sc);
  body.setTranslation({ x: best.x - origin.origin.x, y: sc.water + 0.3, z: best.z - origin.origin.z }, true);
  body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
  body.setLinvel({ x: 0, y: 0, z: 0 }, true); body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  boat.lever = 0; boat.rudder = 0;
  step(null, 120);
};
const dist = () => { const w = world(); return Math.hypot(w.x - best.x, w.z - best.z); };
const full: BoatInput = { throttle: 1, steer: 0, boost: false, anchor: false };

place();
let t100 = 0, maxRoll = 0, maxPitch = 0, vmax = 0;
for (let s = 0; s < 60 * 50; s++) {
  step(full, 1);
  const t = boat.telemetry();
  if (!t100 && t.kmh > 100) t100 = s / 60;
  maxRoll = Math.max(maxRoll, Math.abs(t.roll)); maxPitch = Math.max(maxPitch, Math.abs(t.pitch)); vmax = Math.max(vmax, t.kmh);
  if (dist() > best.run - 150) break;
}
let tel = boat.telemetry();
console.log(`full throttle: ${tel.kmh.toFixed(0)} km/h (peak ${vmax.toFixed(0)}), 0-100 in ${t100.toFixed(1)} s, max roll ${((maxRoll * 180) / Math.PI).toFixed(1)} deg, max pitch ${((maxPitch * 180) / Math.PI).toFixed(1)} deg`);
ok(tel.kmh > 230 && tel.kmh < 275, 'top speed about 250 km/h');
ok(t100 > 0 && t100 < 8, '0-100 km/h in under 8 s');
ok(maxRoll < 0.35, 'stays level at speed');
ok(maxPitch < 0.35, 'bow does not lift too far');
ok(boat.ribbon.mesh.visible, 'the wake ribbon is drawn while the boat runs');
{
  const w = world();
  const h = boat.ribbon.heightAt(w.x, w.z, 1e9);
  ok(h === 0, 'wake height far in the future is 0');
}

// AI pilot: cruises in open water, stays in the water
place();
const ai = new BoatDriver(boat, gen, 0.8);
let minDepth = 99; let moved = 0; let last = world();
for (let s = 0; s < 60 * 90; s++) {
  step(null, 1, ai);
  if (s % 30 === 0) {
    const w = world();
    moved += Math.hypot(w.x - last.x, w.z - last.z); last = w;
    gen.sample(w.x, w.z, sc);
    minDepth = Math.min(minDepth, Number.isNaN(sc.water) ? -9 : sc.water - sc.h);
  }
}
tel = boat.telemetry();
console.log(`AI 90 s: travelled ${moved.toFixed(0)} m, now ${tel.kmh.toFixed(0)} km/h, min depth under hull ${minDepth.toFixed(1)} m, immersion ${tel.immersion.toFixed(2)}`);
ok(moved > 1500, 'AI boat travels (> 1.5 km in 90 s)');
ok(minDepth > 1, 'AI boat never runs into the shallows / shore');
console.log(fails ? `${fails} FAIL` : 'ALL OK');
process.exit(fails ? 1 : 0);
