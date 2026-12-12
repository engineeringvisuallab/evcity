// Headless roll-over test (real Rapier, flat ground): a vehicle that lies on its roof must rest ON the roof (the drawn top of the cabin touches the
// ground), not sink into it. npx tsx scripts/rollover-roof-test.ts
const ctxStub: any = new Proxy({}, { get: (_t, k) => (k === 'canvas' ? {} : k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => ctxStub), set: () => true });
if (typeof (globalThis as any).document === 'undefined') (globalThis as any).document = { createElement: () => ({ width: 8, height: 8, style: {}, getContext: () => ctxStub, addEventListener() {}, toDataURL: () => '' }) };
import * as THREE from 'three';
import { EventBus, type EngineEvents } from '../src/core/EventBus';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { FloatingOrigin } from '../src/world/FloatingOrigin';
import { Vehicle, type DriveInput } from '../src/vehicles/Vehicle';
import { roofBoxFor } from '../src/vehicles/RoofCollider';
import { SPECS } from '../src/vehicles/VehicleSpec';

let fails = 0;
const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const bus = new EventBus<EngineEvents>();
const physics = await PhysicsWorld.create(bus);
const R = physics.RAPIER;
const origin = new FloatingOrigin(new THREE.Group(), bus);
const scene = new THREE.Scene();
physics.world.createCollider(R.ColliderDesc.cuboid(2000, 0.5, 2000).setTranslation(0, -0.5, 0).setFriction(1));
const terrain = { heightAt: () => 0, roads: { surfaceAt: () => 1 }, sample: (_x: number, _z: number, o: { h: number; water: number; fx: number; fz: number }) => { o.h = 0; o.water = NaN; o.fx = 0; o.fz = 0; } } as never;
const deps = { physics, terrain, origin, scene, bus };
const none: DriveInput = { throttle: false, brake: false, steer: 0, handbrake: false };
const STEP = 1 / 60;

let n = 0;
for (const [id, spec] of Object.entries(SPECS)) {
  if (spec.balance) continue; // the bike falls on its side by its own rules
  const v = new Vehicle(deps, spec, new THREE.Vector3(n++ * 40, 3, 0), 0);
  v.setEnabled(true);
  // flip it over (roll 180 degrees about the nose axis) and drop it
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI);
  v.body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
  for (let i = 0; i < 60 * 5; i++) { v.fixedUpdate(STEP, none); physics.step(); v.afterStep(); }
  const roof = roofBoxFor(v.model.root, spec);
  const t = v.body.translation(), r = v.body.rotation();
  const rq = new THREE.Quaternion(r.x, r.y, r.z, r.w);
  const upside = new THREE.Vector3(0, 1, 0).applyQuaternion(rq).y < -0.5;
  if (!roof) { console.log(`SKIP ${id} (no part of the body sticks out above the chassis box)`); continue; }
  // the highest drawn point of the body (chassis-local) -> world height when upside down = how far the roof is from the ground
  const top = new THREE.Vector3(roof.cx, roof.cy + roof.hy, roof.cz).applyQuaternion(rq).add(new THREE.Vector3(t.x, t.y, t.z));
  console.log(`${id}: upside ${upside}, roof top at ${top.y.toFixed(3)} m above ground`);
  ok(upside, `${id} stays on its roof (flipped)`);
  ok(top.y > -0.06 && top.y < 0.25, `${id}: the roof rests on the ground, it does not sink (${top.y.toFixed(2)} m)`);
}
console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);
