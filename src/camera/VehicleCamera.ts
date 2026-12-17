import * as THREE from 'three';
import type { InputManager } from '../input/InputManager';
import type { TerrainGenerator } from '../terrain';
import { clamp } from '../utils/math';
import type { FloatingOrigin } from '../world/FloatingOrigin';
import type { CameraMode } from './CameraController';

/**
 * REELS CAMERA for cars (C while driving, like the train's C): the chase camera is view 0 (the OrbitCamera, not this class);
 * C then steps through these views, and back to the chase camera.
 *   low    low and close behind, long road in front (speed feel)
 *   hood   on the bonnet, rides with the car (rolls and pitches with it)
 *   side   tracking shot from the side
 *   front  in front of the car, looking back at it (the classic reel shot)
 *   drone  high behind, looking down on the car
 *   cine   slowly circling, low, long lens
 * Mouse = look around the car (eases back when the mouse rests), wheel = zoom.
 */
export type VehicleViewMode = 'low' | 'hood' | 'side' | 'front' | 'drone' | 'cine' | 'air';
export const VEHICLE_VIEWS: readonly VehicleViewMode[] = ['low', 'hood', 'side', 'front', 'drone', 'cine'];
export const VEHICLE_VIEW_NAMES: Record<VehicleViewMode, string> = {
  low: 'নিচু চেজ ক্যামেরা',
  hood: 'বনেট ক্যামেরা',
  side: 'সাইড ট্র্যাকিং',
  front: 'সামনে থেকে (রিলস শট)',
  drone: 'ড্রোন ভিউ',
  cine: 'সিনেমাটিক ঘূর্ণি',
  air: 'স্লো-মোশন শট',
};

/** What this camera needs from a vehicle. */
export interface VehicleCamSource {
  /** Car centre (floating-origin local), interpolated for rendering. */
  getFocus(out: THREE.Vector3): THREE.Vector3;
  chaseSpeed(): number;
  readonly spec: { half: { x: number; y: number; z: number } };
  readonly model: { root: THREE.Object3D };
}

const LENS: Record<VehicleViewMode, { near: number; fov: number }> = {
  low: { near: 0.3, fov: 70 },
  hood: { near: 0.2, fov: 80 },
  side: { near: 0.3, fov: 55 },
  front: { near: 0.3, fov: 62 },
  drone: { near: 0.5, fov: 56 },
  cine: { near: 0.4, fov: 38 },
  air: { near: 0.4, fov: 42 },
};

const UP = new THREE.Vector3(0, 1, 0);

export class VehicleCamera implements CameraMode {
  view: VehicleViewMode = 'low';
  /** Mouse offset from the view's own angle (radians) and the zoom factor (wheel). */
  private oyaw = 0;
  private opitch = 0;
  private zoom = 1;
  private idle = 0;
  /** Smoothed heading of the car (radians, nose = (sin h, cos h)) so the views do not shake with every wobble. */
  private heading = 0;
  private headingInit = false;
  private spin = 0;
  private fov = 60;
  private pos = new THREE.Vector3();
  private focus = new THREE.Vector3();
  /** Set by the Engine: is a world point inside a tunnel tube? (the "never under the ground" rule is off there) */
  inTunnel: ((x: number, y: number, z: number) => boolean) | null = null;
  private fwd = new THREE.Vector3();
  private q = new THREE.Quaternion();
  private flip = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI);
  private tmp = new THREE.Vector3();
  private sc;
  /** Slow-motion shot: a fixed (tripod) camera on the ground beside the car's path, always looking at the car. */
  private tripod = new THREE.Vector3();

  constructor(
    private camera: THREE.PerspectiveCamera,
    private input: InputManager,
    private source: () => VehicleCamSource | null,
    private origin: FloatingOrigin,
    private terrain: TerrainGenerator,
  ) {
    this.sc = terrain.makeSample();
  }

  /** Start with a view (the heading is re-read from the car on the first frame). */
  setView(v: VehicleViewMode): void {
    this.view = v;
    this.oyaw = 0;
    this.opitch = 0;
    this.zoom = 1;
    this.idle = 0;
    this.headingInit = false;
    this.fov = LENS[v].fov;
    this.camera.near = LENS[v].near;
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
  }

  /** Slow-motion shot: put the tripod on the ground `side` (+1 right, -1 left) of the car and a little ahead of it. */
  placeAirShot(side: number): boolean {
    const v = this.source();
    if (!v) return false;
    const root = v.model.root;
    root.updateWorldMatrix(true, false);
    root.getWorldQuaternion(this.q);
    this.fwd.set(0, 0, 1).applyQuaternion(this.q);
    const hx = this.fwd.x, hz = this.fwd.z;
    const hl = Math.hypot(hx, hz) || 1;
    const fx = hx / hl, fz = hz / hl;
    v.getFocus(this.focus);
    const k = clamp(v.spec.half.z / 2.2, 0.6, 3.2);
    const rx = -fz, rz = fx; // right of the nose (nose = +Z, left = +X)
    const px = this.focus.x + fx * 9 * k + rx * side * 13 * k;
    const pz = this.focus.z + fz * 9 * k + rz * side * 13 * k;
    this.terrain.sample(px + this.origin.origin.x, pz + this.origin.origin.z, this.sc);
    const water = Number.isNaN(this.sc.water) ? -Infinity : this.sc.water;
    this.tripod.set(px, Math.max(this.sc.h, water) + 1.3, pz);
    return true;
  }

  /** Next view of the cycle, or null after the last one (= back to the chase camera). */
  next(): VehicleViewMode | null {
    const i = VEHICLE_VIEWS.indexOf(this.view);
    if (i >= VEHICLE_VIEWS.length - 1) return null;
    this.setView(VEHICLE_VIEWS[i + 1]);
    return this.view;
  }

  update(dt: number): void {
    const m = this.input.consumeMouseDelta();
    const w = this.input.consumeWheel();
    const v = this.source();
    if (!v) return;
    this.oyaw -= m.x * 0.0035;
    this.opitch = clamp(this.opitch + m.y * 0.0035, -0.5, 0.9);
    if (w !== 0) this.zoom = clamp(this.zoom * Math.exp(w * 0.0012), 0.5, 2.5);
    if (Math.abs(m.x) + Math.abs(m.y) > 0.5) this.idle = 0;
    else this.idle += dt;
    if (this.idle > 2) {
      const e = 1 - Math.exp(-1.6 * dt);
      this.oyaw -= this.oyaw * e;
      this.opitch -= this.opitch * e;
    }

    if (this.view === 'air') {
      v.getFocus(this.focus);
      this.camera.position.copy(this.tripod);
      this.camera.lookAt(this.focus);
      const d = this.camera.position.distanceTo(this.focus);
      const want = clamp(LENS.air.fov - (d - 12) * 0.6, 26, 48); // a little zoom when the car is far
      this.fov += (want - this.fov) * (1 - Math.exp(-3 * dt));
      if (Math.abs(this.camera.fov - this.fov) > 0.01) { this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); }
      return;
    }
    const root = v.model.root;
    root.updateWorldMatrix(true, false);
    root.getWorldQuaternion(this.q);
    this.fwd.set(0, 0, 1).applyQuaternion(this.q);
    const carHeading = Math.atan2(this.fwd.x, this.fwd.z);
    if (!this.headingInit) { this.heading = carHeading; this.headingInit = true; }
    const rate = this.view === 'side' ? 3.5 : 5.5; // 2026-12-17: was 2.2 / 3.2 - the view followed the car's turn too slowly ("turn nite time lage")
    const dh = Math.atan2(Math.sin(carHeading - this.heading), Math.cos(carHeading - this.heading));
    this.heading += dh * (1 - Math.exp(-rate * dt));

    v.getFocus(this.focus);
    const k = clamp(v.spec.half.z / 2.2, 0.6, 3.2); // car size: bike ~0.6, saloon ~1, truck ~3
    const speed = Math.abs(v.chaseSpeed());
    const h = this.heading + this.oyaw;
    const sx = Math.sin(h), cz = Math.cos(h);
    let wantFov = LENS[this.view].fov + Math.min(10, speed * 0.2);

    if (this.view === 'hood') {
      // rigid on the car: a point over the bonnet, looking along the nose
      this.tmp.set(0, v.spec.half.y + 0.55 * k, v.spec.half.z * 0.35);
      root.localToWorld(this.pos.copy(this.tmp));
      this.camera.position.copy(this.pos);
      const look = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.opitch * 0.6, this.oyaw, 0, 'YXZ'));
      this.camera.quaternion.copy(this.q).multiply(this.flip).multiply(look);
      wantFov += 6;
    } else {
      let dist: number, up: number, ang: number, ahead = 0;
      switch (this.view) {
        case 'low':   dist = 6.5 * k * this.zoom; up = 0.9 * k; ang = 0; ahead = Math.min(4, speed * 0.09); break;
        case 'side':  dist = 6.0 * k * this.zoom; up = 1.5 * k; ang = -Math.PI / 2; ahead = Math.min(3, speed * 0.06); break;
        case 'front': dist = 7.0 * k * this.zoom; up = 1.2 * k; ang = Math.PI; break;
        case 'drone': dist = 12 * k * this.zoom;  up = 8 * k;   ang = 0; break;
        default:      // cine: slow circle round the car, faster when the car is quick
          this.spin += dt * (0.22 + Math.min(0.3, speed * 0.004));
          dist = 9 * k * this.zoom; up = 1.5 * k; ang = this.spin; break;
      }
      const a = h + Math.PI + ang; // 0 = straight behind
      const ex = Math.sin(a), ez = Math.cos(a);
      this.pos.set(this.focus.x + ex * dist, this.focus.y - 1.3 + up + dist * Math.sin(this.opitch) * 0.6, this.focus.z + ez * dist);
      // never under the ground (2026-12-12: except inside a tunnel - there the camera stays in the tube instead of jumping up onto the hill)
      const wx = this.pos.x + this.origin.origin.x, wz = this.pos.z + this.origin.origin.z;
      const inTun = !!this.inTunnel && (this.inTunnel(wx, this.pos.y, wz) || this.inTunnel(this.focus.x + this.origin.origin.x, this.focus.y, this.focus.z + this.origin.origin.z));
      this.terrain.sample(wx, wz, this.sc);
      const minY = this.sc.h + 0.5;
      if (!inTun && this.pos.y < minY) this.pos.y = minY;
      this.camera.position.copy(this.pos);
      this.tmp.copy(this.focus);
      if (ahead > 0) { this.tmp.x += sx * ahead; this.tmp.z += cz * ahead; }
      this.camera.lookAt(this.tmp);
    }

    this.fov += (wantFov - this.fov) * (1 - Math.exp(-3 * dt));
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }
  }
}
