// Headless vehicle physics test (real Rapier, flat ground): npx tsx scripts/vehicle-test.ts
import * as THREE from 'three';
import { EventBus, type EngineEvents } from '../src/core/EventBus';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { FloatingOrigin } from '../src/world/FloatingOrigin';
import { Vehicle, type DriveInput } from '../src/vehicles/Vehicle';
import { SPECS, groundY, type VehicleSpec } from '../src/vehicles/VehicleSpec';

// node has no DOM: a canvas that swallows every 2D call is enough for the lamp-beam texture
const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => noop : noop), apply: () => noop, set: () => true });
(globalThis as any).document = { createElement: () => ({ width: 0, height: 0, getContext: () => noop, style: {} }) };
let fails = 0;
const ok = (c: boolean, m: string) => {
  console.log((c ? 'PASS ' : 'FAIL ') + m);
  if (!c) fails++;
};

const bus = new EventBus<EngineEvents>();
const physics = await PhysicsWorld.create(bus);
const R = physics.RAPIER;
const origin = new FloatingOrigin(new THREE.Group(), bus);
const scene = new THREE.Scene();
physics.world.createCollider(R.ColliderDesc.cuboid(2000, 0.5, 2000).setTranslation(0, -0.5, 0).setFriction(1));
const terrain = { heightAt: () => 0, roads: { surfaceAt: () => 1 }, sample: (_x: number, _z: number, o: { h: number; water: number; fx: number; fz: number }) => { o.h = 0; o.water = NaN; o.fx = 0; o.fz = 0; } } as never;
const deps = { physics, terrain, origin, scene, bus };

const none: DriveInput = { throttle: false, brake: false, steer: 0, handbrake: false };
function make(spec: VehicleSpec, x = 0, z = 0, yaw = 0): Vehicle {
  const v = new Vehicle(deps, spec, new THREE.Vector3(x, -groundY(spec) + 0.15, z), yaw);
  v.setEnabled(true);
  return v;
}
const STEP = 1 / 60;
function run(v: Vehicle, sec: number, inp: Partial<DriveInput> | ((t: number) => Partial<DriveInput>), each?: (t: number) => void): void {
  const n = Math.round(sec / STEP);
  for (let i = 0; i < n; i++) {
    const t = i * STEP;
    const d = typeof inp === 'function' ? inp(t) : inp;
    v.fixedUpdate(STEP, { ...none, ...d });
    physics.step();
    v.afterStep();
    each?.(t);
  }
}
const pos = (v: Vehicle) => v.body.translation();
const kmh = (v: Vehicle) => Math.abs(v.forwardSpeed) * 3.6;
function roll(v: Vehicle): number {
  const r = v.body.rotation();
  const q = new THREE.Quaternion(r.x, r.y, r.z, r.w);
  return Math.asin(Math.max(-1, Math.min(1, new THREE.Vector3(1, 0, 0).applyQuaternion(q).y)));
}


// ---- Potato Z only (2026-12-17): the other vehicles of vehicle-test.ts need a browser (Cockpit uses `document`), this one does not ----
const spec = SPECS.potatoz;
console.log('--- Potato Z: settle on flat ground ---');
{
  const v = make(spec, 0, 0);
  run(v, 2.5, {});
  const y = pos(v).y;
  const want = -groundY(spec);
  console.log(`potatoz: chassis height ${y.toFixed(2)} m (expected ~${want.toFixed(2)}), wheels on ground ${v.telemetry().wheelsOnGround}/4, upY ${v.upY.toFixed(2)}`);
  ok(Math.abs(y - want) < 0.12 && v.upY > 0.98, 'potatoz sits on its wheels, upright');
  ok(v.model.wheels.length === 4, 'potatoz has 4 wheel nodes');
}
console.log('--- Potato Z: acceleration / top speed / braking ---');
{
  const v = make(spec, 100, -1900);
  let t20 = -1;
  run(v, 20, { throttle: true }, (t) => {
    if (t20 < 0 && kmh(v) >= 20) t20 = t;
  });
  const top = kmh(v);
  console.log(`potatoz: 0-20 km/h ${t20 < 0 ? 'never' : t20.toFixed(1) + ' s'}, top ${top.toFixed(0)} km/h, upright ${v.upY.toFixed(2)}`);
  ok(top > 150, 'potatoz reaches a high top speed (EV Hypar-like drivetrain)');
  ok(v.upY > 0.95 && !v.fallen && v.hp === 100, 'potatoz stays upright and undamaged while accelerating');
  let braked = 0;
  run(v, 25, () => ({ brake: v.forwardSpeed > 0.8, handbrake: v.forwardSpeed <= 0.8 }), (t) => {
    if (v.forwardSpeed > 0.8) braked = t;
  });
  ok(top / 3.6 / Math.max(braked, 0.1) > 1.2, 'potatoz brakes');
}
console.log('--- Potato Z: cornering ---');
{
  const v = make(spec, 700, -300);
  let maxRoll = 0;
  run(v, 25, (t) => ({ throttle: v.forwardSpeed < 8, brake: v.forwardSpeed > 9, steer: t > 4 ? 0.6 : 0 }), () => {
    maxRoll = Math.max(maxRoll, Math.abs(roll(v)));
  });
  console.log(`potatoz: circle at 8 m/s: max roll ${(maxRoll * 57.3).toFixed(0)} deg, upY ${v.upY.toFixed(2)}, fallen ${v.fallen}`);
  ok(v.upY > 0.7 && !v.fallen, 'potatoz corners without falling over');
}
console.log(fails === 0 ? 'ALL PASS' : `${fails} FAILED`);
process.exit(fails === 0 ? 0 : 1);
