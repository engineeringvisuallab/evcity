import * as THREE from 'three';
import type { PeopleManager } from '../people';
import type { Person } from '../people/Person';
import type { TerrainGenerator } from '../terrain';
import type { Vehicle } from '../vehicles/Vehicle';
import type { DriveInput } from '../vehicles/Vehicle';
import type { VehicleManager } from '../vehicles/VehicleManager';
import { AMBULANCE, FIRETRUCK } from '../vehicles/VehicleSpec';

/**
 * EMERGENCY SERVICES (Roktim 2026-12-07: "keu morle ambulance a kore hospital a niye jabe. fire gari banaw. agun lagle fire gari ase agun nivabe").
 *  - AMBULANCE: somebody dies near the player -> an ambulance comes (siren, lights), stops next to the body, the paramedics load it (the body
 *    goes), then it drives off towards the hospital (Shaheed Ziaur Rahman Medical College) and leaves the scene.
 *  - FIRE SERVICE: a vehicle burns near the player -> a fire engine comes, stops 12 m from the fire, sprays water from its cannon (a real
 *    arcing water jet with spray) until the fire is out, then drives off.
 * The vehicles drive themselves with the normal vehicle physics (Vehicle.tourInput): steer at the target, slow down near it.
 */
export interface EmergencyDeps {
  vehicles: VehicleManager;
  people: PeopleManager;
  terrain: TerrainGenerator;
  root: THREE.Object3D; // world.root: children use ABSOLUTE world coordinates
  playerWorld: (out: THREE.Vector3) => THREE.Vector3;
  toast: (text: string, ms?: number) => void;
  hospital: { x: number; z: number };
  /** Way by road from (ax, az) to (bx, bz); the third number is the road height (missing off the road). */
  route: (ax: number, az: number, bx: number, bz: number) => [number, number, number?][];
  /** Where ambulances / fire engines start from. */
  ambulanceBases: { x: number; z: number }[];
  fireBases: { x: number; z: number }[];
  /** The floating origin (world position of the physics / scene zero). */
  origin: () => { x: number; z: number };
}

type Phase = 'go' | 'work' | 'leave';
interface Job {
  kind: 'ambulance' | 'fire';
  v: Vehicle;
  input: DriveInput;
  phase: Phase;
  t: number;
  /** The body to collect / the burning vehicle. */
  body: Person | null;
  burning: Vehicle | null;
  tx: number;
  tz: number;
  /** The way being driven, the next point of it, and where the vehicle is now (world). */
  path: [number, number, number?][];
  i: number;
  x: number;
  y: number;
  z: number;
  base: { x: number; z: number };
}

const SEARCH = 230;
/** Road speed (m/s), about 50 km/h. */
const SPEED = 14;

export class EmergencyServices {
  private jobs: Job[] = [];
  private claimed = new WeakSet<object>();
  private scanT = 0;
  private tmp = new THREE.Vector3();
  private tmp2 = new THREE.Vector3();
  private fwd = new THREE.Vector3();
  private siren = new Siren();
  private jet: WaterJet;

  constructor(private d: EmergencyDeps) {
    this.jet = new WaterJet(d.root);
  }

  update(dt: number): void {
    this.scanT -= dt;
    if (this.scanT <= 0) {
      this.scanT = 1.5;
      this.scan();
    }
    for (const j of this.jobs) this.step(j, dt);
    this.jet.tick(dt);
    this.jobs = this.jobs.filter((j) => this.d.vehicles.vehicles.includes(j.v));
    // siren: the loudest (nearest) emergency vehicle that is still on its way
    this.d.playerWorld(this.tmp);
    let near = Infinity;
    for (const j of this.jobs) if (j.phase !== 'leave' || j.t < 12) { j.v.physWorld(this.tmp2); near = Math.min(near, this.tmp.distanceTo(this.tmp2)); }
    this.siren.update(dt, near);
  }

  private scan(): void {
    const P = this.d.playerWorld(this.tmp);
    const coming = (kind: Job['kind']): number => this.jobs.filter((j) => j.kind === kind && j.phase !== 'leave').length;
    // a dead person near the player, nobody coming for him yet
    for (const p of this.d.people.onFoot) {
      if (coming('ambulance') >= 2) break;
      if (!p.dead || p.onHit || this.claimed.has(p) || p.deadT < 3) continue;
      if (Math.hypot(p.world.x - P.x, p.world.z - P.z) > SEARCH) continue;
      const sec = this.dispatch('ambulance', p.world.x, p.world.z, p, null);
      // the same crew takes everybody lying close by; the bodies wait for them
      for (const q of this.d.people.onFoot) if (q.dead && Math.hypot(q.world.x - p.world.x, q.world.z - p.world.z) < 12) { this.claimed.add(q); q.deadT = -1e6; }
      this.d.toast(`🚑 হাসপাতাল থেকে অ্যাম্বুলেন্স রওনা হয়েছে (~${sec} সে.)`, 3400);
    }
    // a burning (or just blown up) vehicle near the player
    for (const v of this.d.vehicles.vehicles) {
      if (coming('fire') >= 2) break;
      const fire = v.state === 'burning' || (v.state === 'wrecked' && v.wreckedFor < 8);
      if (!fire || this.claimed.has(v)) continue;
      v.physWorld(this.tmp2);
      if (Math.hypot(this.tmp2.x - P.x, this.tmp2.z - P.z) > SEARCH) continue;
      this.claimed.add(v);
      const sec = this.dispatch('fire', this.tmp2.x, this.tmp2.z, null, v);
      this.d.toast(`🚒 ফায়ার স্টেশন থেকে গাড়ি রওনা হয়েছে (~${sec} সে.)`, 3400);
    }
  }

  /** Start a vehicle at the nearest station and send it by road; returns the expected seconds. */
  private dispatch(kind: Job['kind'], tx: number, tz: number, body: Person | null, burning: Vehicle | null): number {
    const bases = kind === 'ambulance' ? this.d.ambulanceBases : this.d.fireBases;
    let base = this.d.hospital, bd = Infinity;
    for (const b of bases) {
      const d = Math.hypot(b.x - tx, b.z - tz);
      if (d < bd) { bd = d; base = b; }
    }
    const path = this.d.route(base.x, base.z, tx, tz);
    const yaw = Math.atan2(path[1][0] - base.x, path[1][1] - base.z);
    const v = this.d.vehicles.park(kind === 'ambulance' ? AMBULANCE : FIRETRUCK, base.x, base.z, yaw);
    v.scripted = true;
    const input: DriveInput = { throttle: false, brake: false, steer: 0, handbrake: false, throttleAmt: 0, brakeAmt: 0 };
    const y = this.d.terrain.heightAt(base.x, base.z);
    this.jobs.push({ kind, v, input, phase: 'go', t: 0, body, burning, tx, tz, path, i: 1, x: base.x, y, z: base.z, base });
    let len = 0;
    for (let i = 1; i < path.length; i++) len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    return Math.ceil(len / SPEED);
  }

  /** Move along the path; true = at its end. */
  private follow(j: Job, dt: number): boolean {
    let left = SPEED * dt, yaw: number | null = null;
    while (left > 0 && j.i < j.path.length) {
      const [px, pz, py] = j.path[j.i];
      const dx = px - j.x, dz = pz - j.z, d = Math.hypot(dx, dz);
      const gy = py ?? this.d.terrain.heightAt(px, pz);
      if (d > 0.01) yaw = Math.atan2(dx, dz);
      if (d <= left) { j.x = px; j.z = pz; j.y = gy; left -= d; j.i++; continue; }
      const f = left / d;
      j.x += dx * f; j.z += dz * f; j.y += (gy - j.y) * f;
      left = 0;
    }
    const s = j.v.spec;
    const ride = s.wheelRadius + s.susp.rest - 9.81 / (4 * s.susp.stiffness) - s.connY;
    j.v.place(j.x - this.d.origin().x, j.y + ride, j.z - this.d.origin().z, yaw);
    return j.i >= j.path.length;
  }

  /** Steer the vehicle at (x, z) and hold `speed` m/s (0 = stop). Returns the distance. */
  private drive(j: Job, x: number, z: number, speed: number): number {
    const v = j.v;
    v.physWorld(this.tmp);
    v.forwardVector(this.fwd);
    const dx = x - this.tmp.x, dz = z - this.tmp.z, dist = Math.hypot(dx, dz) || 1;
    const fx = this.fwd.x, fz = this.fwd.z;
    const lx = fz, lz = -fx; // left of the vehicle
    const ang = Math.atan2((dx * lx + dz * lz) / dist, (dx * fx + dz * fz) / dist);
    const inp = j.input;
    inp.steer = Math.max(-1, Math.min(1, ang * 1.8));
    const want = Math.min(speed, 2 + dist * 0.45) * (Math.abs(ang) > 1.2 ? 0.5 : 1);
    const sp = v.forwardSpeed;
    inp.throttle = sp < want - 0.5;
    inp.throttleAmt = Math.min(1, Math.max(0.25, (want - sp) * 0.25));
    inp.brake = sp > want + 1.5 || speed === 0;
    inp.brakeAmt = speed === 0 ? 1 : 0.6;
    inp.handbrake = speed === 0 && Math.abs(sp) < 0.5;
    return dist;
  }

  private step(j: Job, dt: number): void {
    j.t += dt;
    const v = j.v;
    if (v.state !== 'ok') { v.scripted = false; v.tourInput = null; return; } // the ambulance itself got hit / burnt: it stays as a wreck
    // the fire is still there when the engine arrives
    const b = j.burning;
    if (b && j.phase === 'go') {
      if (b.state === 'burning') b.holdFire();
      else if (b.state === 'wrecked') b.wreckedFor = Math.min(b.wreckedFor, 5);
    }
    if (j.phase === 'go') {
      const stopAt = j.kind === 'fire' ? 12 : 6;
      const end = this.follow(j, dt);
      if (end || Math.hypot(j.tx - j.x, j.tz - j.z) < stopAt) {
        v.scripted = false;
        v.tourInput = j.input;
        j.phase = 'work';
        j.t = 0;
        if (j.kind === 'ambulance') this.d.toast('🚑 প্যারামেডিকরা লাশ তুলছে', 2400);
        else this.d.toast('🚒 পানি দিয়ে আগুন নেভানো হচ্ছে', 2400);
      }
      return;
    }
    if (j.phase === 'work') {
      this.drive(j, j.tx, j.tz, 0);
      if (j.kind === 'ambulance') {
        if (j.t > 5) {
          if (j.body) j.body.deadT = 1e9; // loaded: the body is taken away (PeopleManager removes it)
          for (const q of this.d.people.onFoot) if (q.dead && !q.onHit && Math.hypot(q.world.x - j.tx, q.world.z - j.tz) < 12) q.deadT = 1e9;
          this.goHome(j);
          j.phase = 'leave';
          j.t = 0;
          this.d.toast('🚑 অ্যাম্বুলেন্স হাসপাতালে যাচ্ছে', 2600);
        }
      } else {
        const burning = !!b && this.d.vehicles.vehicles.includes(b) && (b.state === 'burning' || (b.state === 'wrecked' && b.wreckedFor < 22));
        if (burning && b!.state === 'burning') b!.holdFire();
        if (burning) {
          v.physWorld(this.tmp);
          v.forwardVector(this.fwd);
          b!.physWorld(this.tmp2);
          this.jet.spray(this.tmp.x + this.fwd.x * 0.2, this.tmp.y + 2.4, this.tmp.z + this.fwd.z * 0.2, this.tmp2.x, this.tmp2.y + 0.8, this.tmp2.z, dt);
        }
        if (burning && j.t > 6) { b!.extinguish(); b!.wreckedFor = 30; this.d.toast('🚒 আগুন নিভে গেছে', 2400); }
        if (!burning || j.t > 6) {
          this.goHome(j);
          j.phase = 'leave';
          j.t = 0;
        }
      }
      return;
    }
    // leave: back to the station by road; gone there, or once far from the player
    const home = this.follow(j, dt);
    const P = this.d.playerWorld(this.tmp2);
    if (home || Math.hypot(j.x - P.x, j.z - P.z) > 320) {
      v.scripted = false;
      v.tourInput = null;
      this.d.vehicles.remove(v);
    }
  }

  private goHome(j: Job): void {
    j.path = this.d.route(j.x, j.z, j.base.x, j.base.z);
    j.i = 1;
    j.v.scripted = true;
  }

  dispose(): void {
    this.siren.dispose();
    this.jet.dispose();
    for (const j of this.jobs) this.d.vehicles.remove(j.v);
    this.jobs = [];
  }
}

/** The two-tone siren (Web Audio, no sound files): volume by the distance of the nearest emergency vehicle. */
class Siren {
  private ctx: AudioContext | null = null;
  private osc: OscillatorNode | null = null;
  private gain: GainNode | null = null;
  private t = 0;

  update(dt: number, dist: number): void {
    const vol = dist < 400 ? Math.min(0.12, 9 / Math.max(dist, 20)) : 0;
    if (vol <= 0 && !this.osc) return;
    if (!this.ctx) {
      try { this.ctx = new AudioContext(); } catch { return; }
      this.osc = this.ctx.createOscillator();
      this.osc.type = 'sawtooth';
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      this.gain = this.ctx.createGain();
      this.gain.gain.value = 0;
      this.osc.connect(lp).connect(this.gain).connect(this.ctx.destination);
      this.osc.start();
    }
    this.t += dt;
    const hi = Math.floor(this.t / 0.55) % 2 === 0; // Bangladeshi ambulance / fire service: hi-lo two-tone
    this.osc!.frequency.setTargetAtTime(hi ? 960 : 720, this.ctx.currentTime, 0.02);
    this.gain!.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.1);
  }

  dispose(): void {
    try { this.osc?.stop(); void this.ctx?.close(); } catch { /* already closed */ }
  }
}

/** The fire engine's water jet: drops on a ballistic arc from the cannon to the fire, with spray where they land. */
class WaterJet {
  private readonly N = 260;
  private pts: THREE.Points;
  private pos: Float32Array;
  private vel: Float32Array;
  private life: Float32Array;
  private next = 0;

  constructor(private root: THREE.Object3D) {
    this.pos = new Float32Array(this.N * 3);
    this.vel = new Float32Array(this.N * 3);
    this.life = new Float32Array(this.N);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    const m = new THREE.PointsMaterial({ color: 0xdcecff, size: 0.45, transparent: true, opacity: 0.75, depthWrite: false });
    this.pts = new THREE.Points(g, m);
    this.pts.frustumCulled = false;
    this.pts.visible = false;
    root.add(this.pts);
  }

  /** One frame of spraying from (x0, y0, z0) at (x1, y1, z1). */
  spray(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, dt: number): void {
    this.pts.visible = true;
    const g = 9.81, T = 1.1; // time of flight
    const vx = (x1 - x0) / T, vz = (z1 - z0) / T, vy = (y1 - y0 + 0.5 * g * T * T) / T;
    for (let k = 0; k < 8; k++) {
      const i = this.next++ % this.N;
      this.pos[i * 3] = x0; this.pos[i * 3 + 1] = y0; this.pos[i * 3 + 2] = z0;
      const j = 0.06;
      this.vel[i * 3] = vx * (1 + (Math.random() - 0.5) * j); this.vel[i * 3 + 1] = vy * (1 + (Math.random() - 0.5) * j); this.vel[i * 3 + 2] = vz * (1 + (Math.random() - 0.5) * j);
      this.life[i] = T + 0.25 + Math.random() * 0.2;
    }
    for (let i = 0; i < this.N; i++) {
      if (this.life[i] <= 0) { this.pos[i * 3 + 1] = -1e5; continue; }
      this.life[i] -= dt;
      this.vel[i * 3 + 1] -= g * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      if (this.life[i] < 0.3) { this.vel[i * 3] *= 0.9; this.vel[i * 3 + 2] *= 0.9; this.vel[i * 3 + 1] = Math.max(this.vel[i * 3 + 1], -2); } // spray where it hits
    }
    (this.pts.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.idleT = 0;
  }
  private idleT = 0;

  /** Every frame: the jet disappears a moment after the spraying stops. */
  tick(dt: number): void {
    this.idleT += dt;
    if (this.idleT > 1.5) this.pts.visible = false;
  }

  dispose(): void {
    this.root.remove(this.pts);
    this.pts.geometry.dispose();
    (this.pts.material as THREE.Material).dispose();
  }
}
