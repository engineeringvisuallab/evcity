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



function yawOf(v: Vehicle): number { const r = v.body.rotation(); return new THREE.Euler().setFromQuaternion(new THREE.Quaternion(r.x, r.y, r.z, r.w), 'YXZ').y; }

const ids = (process.env.IDS ?? 'sedan,rickshaw,bus,hypercar').split(',') as (keyof typeof SPECS)[];
console.log('step steer (full lock): time to 50 % / 90 % of the final yaw rate, and the final yaw rate');
for (const id of ids) {
  const spec = SPECS[id];
  const k = ids.indexOf(id);
  const out: string[] = [];
  for (const sp of [30, 60, 100]) {
    const v = make(spec, 100 + k * 90 + sp, -1700 + k * 40);
    run(v, 30, () => ({ throttle: kmh(v) < sp, brake: kmh(v) > sp + 2 }));
    if (kmh(v) < sp - 4) { out.push(`${sp}: n/a`); continue; }
    const rec: number[] = [];
    let yp = yawOf(v);
    run(v, 4, () => ({ throttle: kmh(v) < sp, brake: kmh(v) > sp + 2, steer: 1 }), () => {
      const y = yawOf(v); let d = y - yp; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; yp = y; rec.push(Math.abs(d) * 60);
    });
    const fin = rec.slice(-60).reduce((a, b) => a + b, 0) / 60;
    // light smoothing over 6 frames
    const sm = rec.map((_, i) => { let a = 0, c = 0; for (let j = Math.max(0, i - 5); j <= i; j++) { a += rec[j]; c++; } return a / c; });
    const t50 = sm.findIndex((x) => x >= 0.5 * fin) / 60, t90 = sm.findIndex((x) => x >= 0.9 * fin) / 60;
    out.push(`${sp} km/h: ${t50.toFixed(2)} s / ${t90 < 0 ? '>4' : t90.toFixed(2)} s, ${(fin * 57.3).toFixed(0)} deg/s`);
  }
  console.log(`${id.padEnd(9)} | ${out.join(' | ')}`);
}
process.exit(0);
