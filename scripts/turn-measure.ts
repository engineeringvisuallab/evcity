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
const ids = (process.env.IDS ?? 'sedan,jeep,pickup,bus,rickshaw,auto,hypercar,potatoz').split(',') as (keyof typeof SPECS)[];
const speeds = [8, 20, 40, 60, 100];
console.log('gari      | steady full-lock circle: speed -> radius (m) / lateral g / steer angle');
for (const id of ids) {
  const spec = SPECS[id];
  const row: string[] = [];
  let k = ids.indexOf(id);
  for (const sp of speeds) {
    const v = make(spec, 100 + k * 90 + sp, -1800 + k * 40);
    run(v, 30, () => ({ throttle: kmh(v) < sp, brake: kmh(v) > sp + 2 }));
    if (kmh(v) < sp - 4) { row.push(`${sp}: n/a`); continue; }
    // full lock, hold speed, wait 3 s to settle, then average over 3 s
    let yawPrev = yawOf(v), sum = 0, n = 0, spd = 0, ang = 0;
    run(v, 6, (t) => ({ throttle: kmh(v) < sp, brake: kmh(v) > sp + 2, steer: 1 }), (t) => {
      const y = yawOf(v); let d = y - yawPrev; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; yawPrev = y;
      if (t > 3) { sum += Math.abs(d) * 60; spd += Math.abs(v.forwardSpeed); ang += Math.abs(v.telemetry().steerAngle); n++; }
    });
    const w = sum / n, vv = spd / n;
    row.push(`${sp}: R ${(vv / w).toFixed(0)} m / ${(vv * w / 9.81).toFixed(2)} g / ${(ang / n * 57.3).toFixed(0)} deg${v.upY < 0.9 ? ' FLIP' : ''}`);
  }
  console.log(`${id.padEnd(9)} | ${row.join(' | ')}`);
}
process.exit(0);
