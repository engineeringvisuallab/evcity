import type { CameraController } from './CameraController';
import type { VehicleCamera, VehicleViewMode } from './VehicleCamera';
import type { Vehicle } from '../vehicles/Vehicle';

/** Slow-motion speed (1 = real time). */
const SLOW = 0.25;
/** The car must be this high (m) above the ground, all wheels in the air, before the shot starts. 2026-12-12: 3 -> 6 m (Roktim: no slow motion at a low height, only a bit higher up; the runway ramps send a fast car to ~7 m, so they still trigger it). */
const MIN_HEIGHT = 6;
/** ... and stay so for this long (s), so a small bump does not trigger it. */
const MIN_AIR = 0.12;
/** Seconds of real time: ease into slow motion, ease back out after landing, the longest a shot lasts, the pause before the next one. */
const T_IN = 0.2;
const T_OUT = 0.9;
const T_MAX = 8;
const COOLDOWN = 5;

/**
 * REELS SLOW-MOTION (Roktim 2026-12-11: "gari kono karone ground theke besi upore urbe tokhon slowmotion a cenemetric shoot hobe"):
 * when a car flies well above the ground, time slows down and the camera cuts to a tripod shot on the ground beside the car's path.
 * After the landing time eases back to normal and the camera returns to the view the player had. M is sound and U the map, so the on / off switch is J (while driving).
 */
export class AirCinematic {
  enabled = true;
  private active = false;
  private t = 0;
  private outT = -1;
  private airT = 0;
  private cool = 0;
  private side = 1;
  private prev: VehicleViewMode | null = null;

  constructor(
    private ctl: CameraController,
    private cam: VehicleCamera,
    private say: (msg: string) => void,
  ) {}

  get isActive(): boolean {
    return this.active;
  }

  /** The player pressed C (or left the car): end the shot at once without touching the camera mode again. */
  cancel(): void {
    this.active = false;
    this.outT = -1;
    this.airT = 0;
    this.cool = COOLDOWN;
  }

  toggle(): void {
    this.enabled = !this.enabled;
    if (!this.enabled && this.active) this.stop();
    this.say(this.enabled ? '🎬 এয়ার স্লো-মোশন চালু (J বন্ধ)' : '🎬 এয়ার স্লো-মোশন বন্ধ (J চালু)');
  }

  /** Once per rendered frame with the REAL frame time; returns the time scale for the next frame. `blocked` = driver (P) view, free-fly, other vehicles. */
  update(dt: number, v: Vehicle | null, blocked: boolean): number {
    if (this.cool > 0) this.cool -= dt;
    if (!this.active) {
      const h = v && !blocked && this.enabled && this.cool <= 0 ? v.airHeight() : 0;
      if (h > MIN_HEIGHT) this.airT += dt;
      else this.airT = 0;
      if (this.airT >= MIN_AIR && v) this.start(v);
      return 1;
    }
    this.t += dt;
    // the shot ends by itself: landed (2+ wheels down), too long, the car is gone, or the player took another camera
    const lost = !v || blocked || !this.ctl.isVehicleView || this.cam.view !== 'air';
    if (lost) { this.cancel(); return 1; }
    if (this.outT < 0 && (v.wheelsDown >= 2 || this.t > T_MAX)) this.outT = 0;
    let target: number;
    if (this.outT >= 0) {
      this.outT += dt;
      const k = Math.min(1, this.outT / T_OUT);
      target = SLOW + (1 - SLOW) * k * k * (3 - 2 * k);
      if (k >= 1) { this.stop(); return 1; }
    } else {
      const k = Math.min(1, this.t / T_IN);
      target = 1 + (SLOW - 1) * k * k * (3 - 2 * k);
    }
    return target;
  }

  private start(v: Vehicle): void {
    void v;
    const wasVehicle = this.ctl.isVehicleView;
    this.prev = wasVehicle ? this.cam.view : null;
    if (!wasVehicle && !this.ctl.enterVehicleView()) return;
    this.side = -this.side;
    this.cam.setView('air');
    if (!this.cam.placeAirShot(this.side)) return;
    this.active = true;
    this.t = 0;
    this.outT = -1;
    this.airT = 0;
    this.say('🎬 স্লো-মোশন শট');
  }

  /** Normal end: back to the view the player had. */
  private stop(): void {
    if (this.prev) this.cam.setView(this.prev);
    else if (this.ctl.isVehicleView) this.ctl.exitVehicleView();
    this.prev = null;
    this.cancel();
  }
}
