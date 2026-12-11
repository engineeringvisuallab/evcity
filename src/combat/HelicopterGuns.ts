import * as THREE from 'three';
import type { InputManager } from '../input/InputManager';
import type { FloatingOrigin } from '../world/FloatingOrigin';
import type { PeopleManager } from '../people';
import type { VehicleManager } from '../vehicles';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import type { Helicopter } from '../aircraft/Helicopter';
import type { CombatEffects } from './CombatEffects';
import type { GunAudio } from './GunAudio';

/**
 * HELICOPTER GUNS (2026-12-11, Roktim: "helicopter theke only guli ber hobe, bom na"). The helicopter fires BULLETS only: no bombs, no rockets.
 * Hold the left mouse button (or G / Z, or the 🔫 button on a phone): two nose guns fire in turn, ~13 shots a second, where the crosshair points.
 * Each bullet is a ray (like the player's gun): it hurts a person, dents / sparks a vehicle, leaves a hole and dust in the ground. Nothing explodes.
 */
const DAMAGE = 20;
const PLAYER_DAMAGE_SCALE = 1.4;
const INTERVAL = 0.075; // s between shots
const SPREAD = 0.012; // rad, cone half-angle
const RANGE = 500;

const WORLD = new THREE.Vector3();
const AIM = new THREE.Vector3();

export interface HelicopterGunDeps {
  input: InputManager;
  origin: FloatingOrigin;
  physics: PhysicsWorld;
  people: PeopleManager;
  vehicles: VehicleManager;
  effects: CombatEffects;
  audio: GunAudio;
  getPilot: () => Helicopter | null;
  /** the view camera: the guns shoot where the crosshair points */
  camera: THREE.Camera;
}

export class HelicopterGuns {
  private cooldown = 0;
  private side = 1;
  private warmed = false;
  private dir = new THREE.Vector3();
  private cam = new THREE.Vector3();
  private muzzle = new THREE.Vector3();
  private end = new THREE.Vector3();
  private d2 = new THREE.Vector3();
  private right = new THREE.Vector3();
  private up2 = new THREE.Vector3();

  constructor(private d: HelicopterGunDeps) {}

  update(dt: number): void {
    this.cooldown = Math.max(0, this.cooldown - dt);
    const pilot = this.d.getPilot();
    if (!pilot) {
      this.warmed = false;
      return;
    }
    if (!this.warmed) {
      this.warmed = true;
      this.d.audio.prepare('ak47'); // the gun sound is built in the background before the first burst
    }
    const inp = this.d.input;
    const fire = inp.isDown('Mouse0') || inp.isDown('KeyG') || inp.isDown('KeyZ');
    if (!fire || this.cooldown > 0) return;
    this.cooldown = INTERVAL;
    this.shoot(pilot);
  }

  private shoot(heli: Helicopter): void {
    const { camera, physics, origin, people, vehicles, effects, audio } = this.d;
    const R = physics.RAPIER;
    // where the crosshair points: first find that point (ray from the camera), then fire from the gun to it
    camera.getWorldDirection(this.dir);
    this.cam.copy(camera.position);
    const aimHit = physics.world.castRay(new R.Ray(this.cam, this.dir), RANGE, true, undefined, undefined, undefined, heli.body);
    const aimT = aimHit ? aimHit.timeOfImpact : RANGE;
    AIM.copy(this.cam).addScaledVector(this.dir, aimT);

    // the gun: ahead of the nose, left / right in turn
    heli.getWorldPosition(WORLD);
    origin.toLocal(WORLD, this.muzzle);
    this.right.set(-this.dir.z, 0, this.dir.x).normalize();
    this.side = -this.side;
    this.muzzle.addScaledVector(this.dir, 3).addScaledVector(this.right, 1.1 * this.side);
    this.muzzle.y -= 0.7;

    // bullet direction: muzzle -> aim point, with a little random spread
    this.d2.copy(AIM).sub(this.muzzle);
    if (this.d2.lengthSq() < 4) this.d2.copy(this.dir);
    this.d2.normalize();
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * SPREAD;
    this.right.crossVectors(this.d2, THREE.Object3D.DEFAULT_UP).normalize();
    this.up2.crossVectors(this.right, this.d2);
    this.d2.addScaledVector(this.right, Math.cos(a) * r).addScaledVector(this.up2, Math.sin(a) * r).normalize();
    const d = this.d2;

    const ray = new R.Ray(this.muzzle, d);
    const wh = physics.world.castRayAndGetNormal(ray, RANGE, true, undefined, undefined, undefined, heli.body);
    const blockT = wh ? wh.timeOfImpact : RANGE;
    const hv = wh && vehicles ? vehicles.byCollider(wh.collider.handle) : null;
    const ph = people.rayHit(this.muzzle.x, this.muzzle.y, this.muzzle.z, d.x, d.y, d.z, blockT);
    const t = ph ? Math.min(ph.t, blockT) : blockT;
    this.end.copy(this.muzzle).addScaledVector(d, t);

    if (ph) {
      effects.hitPuff(this.end, d);
      people.damage(ph.person, DAMAGE * PLAYER_DAMAGE_SCALE, ph.head, true, d);
    } else if (wh) {
      effects.impact(this.end, hv ? 0xffd27a : undefined);
      effects.bulletHole(this.end, wh.normal);
      if (hv) hv.shot(DAMAGE, true);
    }
    effects.muzzleFlash(this.muzzle, 1.5);
    audio.shot('ak47', 3);
    origin.toWorld(this.muzzle, WORLD);
    people.alarmAt(WORLD);
  }
}
