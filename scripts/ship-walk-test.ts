// SH-3b headless test (real Rapier): npx tsx scripts/ship-walk-test.ts
// A capsule with the player's controller settings walks from the quay over the gangway into the ferry, through the lobby and up the stair to deck 1;
// then the ferry moves (sidestep) with the player standing on it and the carry keeps the player at the same place on the ship.
import * as THREE from 'three';
import { EventBus, type EngineEvents } from '../src/core/EventBus';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { Config } from '../src/core/Config';
import { ShipModel } from '../src/ships/ShipModel';
import { SHIPS } from '../src/ships/ShipSpec';
import { ShipBody } from '../src/ships/ShipPhysics';
import { ferryGangway, ferryRoute } from '../src/ships/ShipRoutes';
import { ZQ_CONT } from '../src/port/PortPlan';
import { moveWithStallRetry } from '../src/characters/ControllerStall';

let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const bus = new EventBus<EngineEvents>();
const physics = await PhysicsWorld.create(bus);
const R = physics.RAPIER;
const W = physics.world;

const route = ferryRoute();
const model = new ShipModel(SHIPS.ferry, { hollow: true });
const gang = ferryGangway(model, route);
const ship = new ShipBody(R, W, model, gang);
const berth = { x: route.side.x1, z: route.side.z1, yaw: route.inPath.pts[route.inPath.pts.length - 1].yaw };
ship.place(berth.x, berth.z, berth.yaw, 0, 0);
ship.setGangway(true);
console.log(`ship colliders ${ship.colliders}, yaw ${(berth.yaw * 180 / Math.PI).toFixed(0)} deg, quay face z ${ZQ_CONT.toFixed(2)}, ship z ${berth.z.toFixed(2)}`);
// the quay: a fixed slab, top at +5.0
W.createCollider(R.ColliderDesc.cuboid(300, 2.5, 60).setTranslation(2000, 2.5, ZQ_CONT - 60), W.createRigidBody(R.RigidBodyDesc.fixed()));

const toWorld = (lx: number, lz: number, st = berth): [number, number] => [st.x + lx * Math.cos(st.yaw) + lz * Math.sin(st.yaw), st.z - lx * Math.sin(st.yaw) + lz * Math.cos(st.yaw)];
const toLocal = (wx: number, wz: number, st = berth): [number, number] => { const ox = wx - st.x, oz = wz - st.z; return [ox * Math.cos(st.yaw) - oz * Math.sin(st.yaw), ox * Math.sin(st.yaw) + oz * Math.cos(st.yaw)]; };

// the walker (same settings as Player)
const P = Config.player;
const HALF = P.height / 2;
const [sx, sz] = toWorld(gang.toX - 3, gang.z);
const body = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(sx, 5 + HALF + 0.05, sz));
const col = W.createCollider(R.ColliderDesc.capsule(HALF - P.radius, P.radius), body);
const kcc = W.createCharacterController(0.02);
kcc.setUp({ x: 0, y: 1, z: 0 });
kcc.setSlideEnabled(true);
kcc.enableAutostep(P.stepHeight, 0.2, false);
kcc.enableSnapToGround(0.5);
kcc.setMaxSlopeClimbAngle((P.maxSlopeDeg * Math.PI) / 180);
kcc.setMinSlopeSlideAngle(((P.maxSlopeDeg + 5) * Math.PI) / 180);
let vy = 0;
const step = (wx: number, wz: number, speed = 3.5, dt = 1 / 60): number => {
  const t = body.translation();
  const dx = wx - t.x, dz = wz - t.z, d = Math.hypot(dx, dz);
  const v = Math.min(speed, d / dt);
  vy = Math.max(vy - 9.81 * dt, -20);
  const m = moveWithStallRetry(kcc, col, { x: d > 1e-6 ? (dx / d) * v * dt : 0, y: vy * dt, z: d > 1e-6 ? (dz / d) * v * dt : 0 });
  if (kcc.computedGrounded() && vy < 0) vy = 0;
  body.setNextKinematicTranslation({ x: t.x + m.x, y: t.y + m.y, z: t.z + m.z });
  W.step();
  return d;
};
const walkTo = (wx: number, wz: number, label: string, maxS = 25): boolean => {
  for (let i = 0; i < maxS * 60; i++) { if (step(wx, wz) < 0.25) { const t = body.translation(); console.log(`  reached ${label}: feet y ${(t.y - HALF).toFixed(2)}`); return true; } }
  const t = body.translation(); const [lx, lz] = toLocal(t.x, t.z);
  console.log(`  STUCK at ${label}: local (${lx.toFixed(1)}, ${lz.toFixed(1)}) y ${(t.y - HALF).toFixed(2)}`);
  return false;
};
for (let i = 0; i < 30; i++) step(sx, sz); // settle on the quay

const it = model.interior!;
const feet = (): number => body.translation().y - HALF;
// 1. quay -> gangway -> door -> lobby
const pts: [string, number, number][] = [
  ['gangway quay end', gang.toX + 0.6, gang.z],
  ['gangway door end', gang.fromX - 0.3, gang.z],
  ['lobby (inside door)', gang.fromX + 3, gang.z],
];
let all = true;
for (const [n, lx, lz] of pts) { const [wx, wz] = toWorld(lx, lz); all = walkTo(wx, wz, n) && all; }
ok(all && Math.abs(feet() - it.floorY(0)) < 0.15, `quay -> gangway -> lobby (feet y ${feet().toFixed(2)}, deck 0 floor ${it.floorY(0).toFixed(2)})`);
// 2. lobby -> stair 0 low end -> up the ramp -> deck 1
const st = it.stairs[0];
const wp: [string, number, number][] = [
  ['stair 0 approach', -3.5, st.z0 - 0.9],
  ['stair 0 low end', 0, st.z0 - 0.6],
  ['stair 0 top', 0, st.z1 + 1.0],
];
let up = true;
for (const [n, lx, lz] of wp) { const [wx, wz] = toWorld(lx, lz); up = walkTo(wx, wz, n, 40) && up; }
ok(up && Math.abs(feet() - it.floorY(1)) < 0.2, `up the stair to deck 1 (feet y ${feet().toFixed(2)}, deck 1 floor ${it.floorY(1).toFixed(2)})`);
// 3. the ship moves sideways with the player aboard: simulate the manager's carry
{
  const before = toLocal(body.translation().x, body.translation().z);
  let cur = { ...berth };
  for (let i = 0; i < 600; i++) {
    const nx = cur.x, nz = cur.z - 0.8 / 60; // 0.8 m/s towards the north
    const lx = toLocal(body.translation().x, body.translation().z, cur);
    const ncs = Math.cos(cur.yaw), nsn = Math.sin(cur.yaw);
    const wx = nx + lx[0] * ncs + lx[1] * nsn, wz = nz - lx[0] * nsn + lx[1] * ncs;
    const t = body.translation();
    ship.setPose(nx, nz, cur.yaw, 0, 0);
    body.setTranslation({ x: wx, y: t.y, z: wz }, true);
    cur = { x: nx, z: nz, yaw: cur.yaw };
    step(wx, wz, 0);
  }
  const after = toLocal(body.translation().x, body.translation().z, cur);
  ok(Math.hypot(after[0] - before[0], after[1] - before[1]) < 0.3 && Math.abs(feet() - it.floorY(1)) < 0.2, `carried 8 m with the ship: local position changed by ${Math.hypot(after[0] - before[0], after[1] - before[1]).toFixed(2)} m`);
}
// 4. the ferry turns round in the basin (pivot, 0.06 rad/s) with the player aboard: the carry keeps the player at the same place on the ship
{
  const before = toLocal(body.translation().x, body.translation().z, { x: berth.x, z: berth.z - 8, yaw: berth.yaw });
  let cur = { x: berth.x, z: berth.z - 8, yaw: berth.yaw };
  for (let i = 0; i < 480; i++) {
    const nyaw = cur.yaw + 0.06 / 60;
    const l = toLocal(body.translation().x, body.translation().z, cur);
    const wx = cur.x + l[0] * Math.cos(nyaw) + l[1] * Math.sin(nyaw), wz = cur.z - l[0] * Math.sin(nyaw) + l[1] * Math.cos(nyaw);
    const t0 = body.translation();
    ship.setPose(cur.x, cur.z, nyaw, 0, 0);
    body.setTranslation({ x: wx, y: t0.y, z: wz }, true);
    cur = { x: cur.x, z: cur.z, yaw: nyaw };
    step(wx, wz, 0);
  }
  const after = toLocal(body.translation().x, body.translation().z, cur);
  ok(Math.hypot(after[0] - before[0], after[1] - before[1]) < 0.3, `turned ${((0.06 * 8 * 180) / Math.PI).toFixed(0)} deg with the ship: local position changed by ${Math.hypot(after[0] - before[0], after[1] - before[1]).toFixed(2)} m`);
}
// 5. a cabin wall / the ceiling stops the walker (no walking through the hull)
void THREE;
process.exit(fails ? 1 : 0);
