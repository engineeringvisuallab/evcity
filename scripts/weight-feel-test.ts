// Weight-feel measurement (real Rapier, flat ground): npx tsx --import ./scripts/_dom-stub.ts scripts/weight-feel-test.ts [ids]
// Per vehicle: yaw inertia vs a real-car estimate, brake nose-dive (pitch), throttle squat (pitch), roll in a bend, yaw response.
import './_dom-stub';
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
  if (process.env.AI) v.ai = { update() {} } as never; // AI-traffic mode: raw (non-smooth) steering path, same body physics
  return v;
}
function step(v: Vehicle, inp: Partial<DriveInput>): void {
  v.fixedUpdate(STEP, { ...none, ...inp });
  physics.step();
  v.afterStep();
}
const DEG = 180 / Math.PI;
const q = new THREE.Quaternion();
const f = new THREE.Vector3();
const u = new THREE.Vector3();
const r = new THREE.Vector3();
/** body pitch (+ = nose down) and roll (+ = leans to the right side) in degrees */
function attitude(v: Vehicle): { pitch: number; roll: number } {
  const o = v.body.rotation();
  q.set(o.x, o.y, o.z, o.w);
  f.set(0, 0, 1).applyQuaternion(q);
  u.set(0, 1, 0).applyQuaternion(q);
  r.set(-1, 0, 0).applyQuaternion(q);
  // pitch: nose-down angle of the nose vector; roll: lean to the right = the right-hand vector tilting down (world y)
  return { pitch: -Math.asin(Math.max(-1, Math.min(1, f.y))) * DEG, roll: -Math.asin(Math.max(-1, Math.min(1, r.y))) * DEG };
}
function settle(v: Vehicle): void { for (let i = 0; i < 120; i++) step(v, {}); }
function hold(v: Vehicle, kmh: number): boolean {
  const t = kmh / 3.6;
  for (let i = 0; i < 60 * 40 && v.forwardSpeed < t * 0.995; i++) step(v, { throttle: true });
  for (let i = 0; i < 120; i++) step(v, { throttle: v.forwardSpeed < t, brake: v.forwardSpeed > t + 0.5 });
  return Math.abs(v.forwardSpeed - t) < 2.5;
}
const only = process.argv.slice(2);
const kmh = Number(process.env.KMH ?? 60);
console.log(`id | mass | yaw inertia Iy (kg m2) vs real-car est | brake from ${kmh}: pitch, decel | full throttle from rest: pitch, a | bend @${kmh}: roll, lat g, yaw accel peak`);
for (const [id, spec] of Object.entries(SPECS)) {
  if (only.length && !only.includes(id)) continue;
  if (spec.skid || spec.id === 'tank' || spec.maxSteer === 0 || spec.amphibious || (spec as { fly?: unknown }).fly) continue;
  const L = spec.half.z * 2;
  const W = spec.half.x * 2;
  const Iy = (spec.mass / 12) * (W * W + L * L);
  // real-car range: yaw radius of gyration k = 0.25..0.30 x body length  (sedan 4.3 m: k 1.1..1.3 m => 1500..2100 kg m2; published sedans 1250-1500 kg: ~2000-2800)
  const IyReal = `${(spec.mass * Math.pow(0.25 * L, 2)).toFixed(0)}..${(spec.mass * Math.pow(0.30 * L, 2)).toFixed(0)}`;
  // 1) brake dive
  let line = `${id.padEnd(10)} ${String(spec.mass).padStart(6)} | ${Iy.toFixed(0)} vs ${IyReal}`;
  let v = make(spec);
  if (hold(v, kmh)) {
    const base = attitude(v).pitch;
    let maxP = 0; let t0 = v.forwardSpeed; let n = 0;
    for (let i = 0; i < 60 * 3 && v.forwardSpeed > 2; i++) { step(v, { brake: true }); maxP = Math.max(maxP, attitude(v).pitch - base); n++; }
    line += ` | dive ${maxP.toFixed(2)} deg, ${((t0 - v.forwardSpeed) / (n * STEP)).toFixed(1)} m/s2`;
  } else line += ' | cannot reach';
  v.body.setEnabled(false);
  // 2) squat
  v = make(spec); settle(v);
  { const base = attitude(v).pitch; let minP = 0; let s0 = v.forwardSpeed;
    for (let i = 0; i < 90; i++) { step(v, { throttle: true }); minP = Math.min(minP, attitude(v).pitch - base); }
    line += ` | squat ${(-minP).toFixed(2)} deg, ${((v.forwardSpeed - s0) / 1.5).toFixed(1)} m/s2`; }
  v.body.setEnabled(false);
  // 3) bend roll
  v = make(spec);
  if (hold(v, kmh)) {
    const base = attitude(v).roll; let maxR = 0; let endR = 0; let nEnd = 0; let maxYA = 0; let latG = 0; let prev = 0;
    for (let i = 0; i < 60 * 3; i++) {
      step(v, { throttle: v.forwardSpeed > 0 && v.forwardSpeed < kmh / 3.6, steer: 1 });
      const w = v.body.angvel().y; if (i > 0) maxYA = Math.max(maxYA, Math.abs(w - prev) / STEP); prev = w;
      maxR = Math.max(maxR, Math.abs(attitude(v).roll - base)); if (process.env.DBG && i % 30 === 0) console.log("   dbg pitch", attitude(v).pitch.toFixed(2), "roll", attitude(v).roll.toFixed(3), "base", base.toFixed(3), "upY", v.upY.toFixed(3));
      latG = Math.abs(w * v.forwardSpeed) / 9.81;
      if (i >= 60 * 2) { endR += Math.abs(attitude(v).roll - base); nEnd++; }
    }
    line += ` | roll steady ${(endR / Math.max(1, nEnd)).toFixed(2)} peak ${maxR.toFixed(2)} deg, ${latG.toFixed(2)} g, ${maxYA.toFixed(1)} rad/s2`;
  } else line += ' | cannot reach';
  v.body.setEnabled(false);
  console.log(line);
}
process.exit(0);
