// Headless vehicle physics test (real Rapier, flat ground): npx tsx scripts/vehicle-test.ts
import * as THREE from 'three';
import { EventBus, type EngineEvents } from '../src/core/EventBus';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { FloatingOrigin } from '../src/world/FloatingOrigin';
import { Vehicle, type DriveInput } from '../src/vehicles/Vehicle';
import { SPECS, groundY, type VehicleSpec } from '../src/vehicles/VehicleSpec';

// node has no DOM: a canvas that swallows every 2D call is enough for the lamp-beam texture
const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 100 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => noop : noop), apply: () => noop, set: () => true });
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



const ids = (process.env.IDS ?? 'sedan,jeep,pickup,bus,truck,rickshaw,auto,hypercar,evhypar,potato,potatoz,suprim').split(',') as (keyof typeof SPECS)[];
for (const id of ids) {
  const spec = SPECS[id];
  let lane = ids.indexOf(id);
  const v = make(spec, lane * 60 + 100, -1900);
  const marks: Record<number, number> = {};
  let t100 = -1, t200 = -1;
  run(v, 25, { throttle: true }, (t) => {
    if (t100 < 0 && kmh(v) >= 100) t100 = t;
    if (t200 < 0 && kmh(v) >= 200) t200 = t;
  });
  const top = kmh(v);
  // steering lock at speeds (deg), measured by holding full left at constant speed
  const row: string[] = [];
  for (const sp of [30, 60, 100, 150, 200]) {
    const w = make(spec, lane * 60 + 100, -1500 + lane * 10);
    let maxA = 0;
    run(w, 14, () => ({ throttle: kmh(w) < sp, brake: kmh(w) > sp + 3, steer: 0 }));
    run(w, 1.5, () => ({ throttle: kmh(w) < sp, brake: kmh(w) > sp + 3, steer: 1 }), () => { maxA = Math.max(maxA, Math.abs(w.telemetry().steerAngle)); });
    row.push(kmh(w) > sp - 15 ? (maxA * 57.3).toFixed(1) : 'n/a');
  }
  // time from centre to full lock at standstill-ish speed 20 km/h
  const q = make(spec, lane * 60 + 100, -1200 + lane * 10);
  run(q, 6, () => ({ throttle: kmh(q) < 20, brake: kmh(q) > 23 }));
  let tl = -1; let tt = 0;
  const full = spec.maxSteer;
  run(q, 2, () => ({ throttle: kmh(q) < 20, brake: kmh(q) > 23, steer: 1 }), (t) => { tt = t; if (tl < 0 && Math.abs(q.telemetry().steerAngle) >= full * 0.95) tl = t; });
  // tap test: at 75 % of top speed hold full left for 0.25 s, then release: heading change after 1.5 s (deg) and uprightness
  const tp = make(spec, lane * 60 + 100, -800 + lane * 10);
  const tv = Math.min(0.75 * top, 330);
  run(tp, 30, () => ({ throttle: kmh(tp) < tv, brake: kmh(tp) > tv + 3 }));
  const yaw0 = new THREE.Euler().setFromQuaternion(new THREE.Quaternion(tp.body.rotation().x, tp.body.rotation().y, tp.body.rotation().z, tp.body.rotation().w), 'YXZ').y;
  const kt = kmh(tp);
  run(tp, 1.5, (t) => ({ throttle: kmh(tp) < tv, steer: t < 0.25 ? 1 : 0 }));
  const yaw1 = new THREE.Euler().setFromQuaternion(new THREE.Quaternion(tp.body.rotation().x, tp.body.rotation().y, tp.body.rotation().z, tp.body.rotation().w), 'YXZ').y;
  let dy = (yaw1 - yaw0) * 57.3; while (dy > 180) dy -= 360; while (dy < -180) dy += 360;
  console.log(`   tap at ${kt.toFixed(0)} km/h (0.25 s full steer): heading change ${Math.abs(dy).toFixed(0)} deg, upY ${tp.upY.toFixed(2)}, fallen ${tp.fallen}`);
  console.log(`${id.padEnd(9)} top ${top.toFixed(0).padStart(4)} km/h | 0-100 ${t100 < 0 ? ' -  ' : t100.toFixed(1).padStart(4)} s 0-200 ${t200 < 0 ? ' -  ' : t200.toFixed(1).padStart(4)} s | lock(deg) @30/60/100/150/200 km/h: ${row.join(' / ')} | max ${(spec.maxSteer * 57.3).toFixed(0)} deg, full lock in ${tl < 0 ? '>2' : tl.toFixed(2)} s`);
}
process.exit(0);
