// Headless turning test (real Rapier, flat ground): npx tsx scripts/turn-radius-test.ts
import './_dom-stub';
// For every vehicle: hold a speed, press full steer, and print the REAL turning radius (v / yaw rate) and how fast the car starts to turn.
import * as THREE from 'three';
import { EventBus, type EngineEvents } from '../src/core/EventBus';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { FloatingOrigin } from '../src/world/FloatingOrigin';
import { Vehicle, type DriveInput } from '../src/vehicles/Vehicle';
import { SPECS, groundY, type VehicleSpec } from '../src/vehicles/VehicleSpec';

const bus = new EventBus<EngineEvents>();
const physics = await PhysicsWorld.create(bus);
const R = physics.RAPIER;
const origin = new FloatingOrigin(new THREE.Group(), bus);
const scene = new THREE.Scene();
physics.world.createCollider(R.ColliderDesc.cuboid(4000, 0.5, 4000).setTranslation(0, -0.5, 0).setFriction(1));
const terrain = { heightAt: () => 0, roads: { surfaceAt: () => 1 }, sample: (_x: number, _z: number, o: { h: number; water: number; fx: number; fz: number }) => { o.h = 0; o.water = NaN; o.fx = 0; o.fz = 0; } } as never;
const deps = { physics, terrain, origin, scene, bus };
const none: DriveInput = { throttle: false, brake: false, steer: 0, handbrake: false };
const STEP = 1 / 60;
let slot = 0;
function make(spec: VehicleSpec): Vehicle {
  const v = new Vehicle(deps, spec, new THREE.Vector3(slot++ * 60 - 1500, -groundY(spec) + 0.15, 0), 0);
  v.setEnabled(true);
  return v;
}
function step(v: Vehicle, inp: Partial<DriveInput>): void {
  v.fixedUpdate(STEP, { ...none, ...inp });
  physics.step();
  v.afterStep();
}
const only = process.argv.slice(2);
const speeds = (process.env.SPEEDS ?? "15,30,60").split(",").map(Number); // km/h
console.log('id | speed | min radius (m) | yaw rate reaches 80% in (s) | lateral g');
for (const [id, spec] of Object.entries(SPECS)) {
  if (only.length && !only.includes(id)) continue;
  if (spec.skid || spec.id === 'tank' || spec.maxSteer === 0 || spec.amphibious || (spec as { fly?: unknown }).fly) continue;
  const row: string[] = [];
  for (const kmh of speeds) {
    const v = make(spec);
    const target = kmh / 3.6;
    for (let i = 0; i < 60 * 40 && v.forwardSpeed < target * 0.995; i++) step(v, { throttle: true });
    for (let i = 0; i < 120; i++) step(v, { throttle: v.forwardSpeed < target, brake: v.forwardSpeed > target + 0.5 });
    if (Math.abs(v.forwardSpeed - target) > 2.5) { row.push(`${kmh}: cannot reach`); v.body.setEnabled(false); continue; }
    const yaw: number[] = [];
    const v0 = Math.abs(v.forwardSpeed);
    let spd = 0;
    for (let i = 0; i < 60 * 4; i++) {
      step(v, { throttle: v.forwardSpeed < target, brake: v.forwardSpeed > target + 0.5, steer: 1 });
      yaw.push(Math.abs(v.body.angvel().y));
      spd = Math.abs(v.forwardSpeed);
    }
    const steady = yaw.slice(150).reduce((a, b) => a + b, 0) / (yaw.length - 150);
    const peak = Math.max(...yaw);
    const t80 = yaw.findIndex((y) => y >= 0.8 * steady) * STEP;
    let jerk = 0;
    for (let i = 1; i < 60; i++) jerk = Math.max(jerk, Math.abs(yaw[i] - yaw[i - 1]) / STEP);
    row.push(`${kmh} km/h: R_end=${(spd / Math.max(steady, 1e-3)).toFixed(1)} m, 80% yaw in ${t80.toFixed(2)} s, overshoot x${(peak / Math.max(steady, 1e-3)).toFixed(2)}, max yaw accel ${jerk.toFixed(1)} rad/s2, speed ${(v0 * 3.6).toFixed(0)}->${(spd * 3.6).toFixed(0)} km/h, upY ${v.upY.toFixed(2)}`);
    v.body.setEnabled(false);
  }
  console.log(id.padEnd(10) + '\n   ' + row.join('\n   '));
}
process.exit(0);
