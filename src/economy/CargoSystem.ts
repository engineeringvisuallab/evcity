// CARGO SYSTEM (2026-12-19): which vehicle carries what. A pickup / truck keeps a CargoBed (the fish and hunted animals on its bed); the player must bring one near
// (N menu) BEFORE he fishes or picks up a carcass, and must drive it into a market / hub to sell (H panel, FishingUI.ts). Also the small HUD chip that shows the load
// and the way to the nearest hub.
import * as THREE from 'three';
import type { Vehicle, VehicleManager } from '../vehicles';
import { UI_FONT } from '../ui/theme';
import { bnDigits } from '../i18n';
import { marketAt, nearestMarket } from '../hunting/FishMarket';
import { CARGO_CAP, CargoBed, LOAD_RANGE } from './CargoBed';

export interface CargoDeps {
  parent: HTMLElement;
  vehicles: VehicleManager;
  now: () => number;
  toast: (t: string) => void;
  /** The ice box (bought in the tackle shop) slows the spoiling of the load. */
  ice: () => boolean;
}

export interface NearLoad { v: Vehicle; bed: CargoBed; name: string; x: number; z: number }
export type StowResult = { r: 'ok' | 'none' | 'full'; info: string };

const kgText = (n: number): string => bnDigits(String(Math.round(n * 10) / 10));

export class CargoSystem {
  private readonly beds = new WeakMap<Vehicle, CargoBed>();
  private readonly tmp = new THREE.Vector3();
  private readonly fwd = new THREE.Vector3();
  private readonly panel = document.createElement('div');
  private readonly arrow = document.createElement('div');
  private readonly text = document.createElement('div');
  private hudT = 0;
  private wreckT = 0;

  constructor(private readonly d: CargoDeps) {
    Object.assign(this.panel.style, {
      position: 'fixed', left: '14px', top: '292px', minWidth: '230px', maxWidth: '330px', padding: '8px 12px', borderRadius: '10px',
      background: 'rgba(0,0,0,0.62)', border: '1px solid rgba(255,190,60,0.8)', color: '#fff', font: `600 13px ${UI_FONT}`,
      pointerEvents: 'none', zIndex: '12', display: 'none', gap: '10px', alignItems: 'center',
    } satisfies Partial<CSSStyleDeclaration>);
    Object.assign(this.arrow.style, { font: '700 30px sans-serif', color: '#ffc04d', width: '34px', textAlign: 'center', display: 'none' } satisfies Partial<CSSStyleDeclaration>);
    this.arrow.textContent = '↑';
    this.panel.append(this.arrow, this.text);
    d.parent.append(this.panel);
  }

  dispose(): void { this.panel.remove(); }

  capOf(v: Vehicle): number { return CARGO_CAP[v.spec.id] ?? 0; }
  /** The bed of a vehicle (made when first needed); null for a vehicle with no open bed. */
  bedOf(v: Vehicle): CargoBed | null {
    const cap = this.capOf(v);
    if (cap <= 0) return null;
    let b = this.beds.get(v);
    if (!b) { b = new CargoBed(cap); this.beds.set(v, b); }
    return b;
  }
  vehicleXZ(v: Vehicle): { x: number; z: number } {
    v.physWorld(this.tmp);
    return { x: this.tmp.x, z: this.tmp.z };
  }

  /** The nearest vehicle with an open bed within `range` m of (x, z). It prefers one that still has room for `kg`. */
  find(x: number, z: number, range: number, kg = 0): Vehicle | null {
    let best: Vehicle | null = null, bd = Infinity, bestFits = false;
    for (const v of this.d.vehicles.vehicles) {
      if (this.capOf(v) <= 0 || v.state === 'wrecked') continue;
      const p = this.vehicleXZ(v);
      const dist = Math.hypot(p.x - x, p.z - z);
      if (dist > range) continue;
      const fits = this.bedOf(v)!.fits(kg);
      if ((fits && !bestFits) || (fits === bestFits && dist < bd)) { best = v; bd = dist; bestFits = fits; }
    }
    return best;
  }

  /** null = the player may start fishing here; text = why not (Bangla). */
  fishGate(x: number, z: number): string | null {
    const v = this.find(x, z, LOAD_RANGE, 1);
    if (!v) return '🎣 আগে N চেপে পিকআপ ডাকুন (কাছে রাখুন) — ধরা মাছ শুধু গাড়িতে রাখা যায়, হাতে বা ঝুড়িতে না';
    if (this.bedOf(v)!.freeKg() < 1) return '🚚 গাড়ি ভর্তি — আগে বাজারে গিয়ে মাল বেচুন';
    return null;
  }

  /** A landed fish goes onto the bed of the vehicle near (x, z). */
  stowFish(x: number, z: number, sp: string, kg: number): StowResult {
    const v = this.find(x, z, LOAD_RANGE, kg);
    if (!v) return { r: 'none', info: '' };
    const bed = this.bedOf(v)!;
    if (!bed.addFish(sp, kg, this.d.now())) return { r: 'full', info: `${v.spec.nameBn}: ${kgText(bed.totalKg())}/${kgText(bed.capKg)} কেজি` };
    return { r: 'ok', info: `${v.spec.nameBn}: ${kgText(bed.totalKg())}/${kgText(bed.capKg)} কেজি` };
  }

  /** Would a load of `kg` near (x, z) fit? (nothing is changed) `free` = kg of room left on the nearest bed. */
  peek(x: number, z: number, range: number, kg: number): { r: 'ok' | 'none' | 'full'; free: number } {
    const v = this.find(x, z, range, kg);
    if (!v) return { r: 'none', free: 0 };
    const bed = this.bedOf(v)!;
    return { r: bed.fits(kg) ? 'ok' : 'full', free: bed.freeKg() };
  }

  /** A hunted animal / bird goes onto the bed of the vehicle near (x, z). `free` = kg of room left on the nearest bed (for the message). */
  stowMeat(x: number, z: number, range: number, name: string, kg: number, kind: 'animal' | 'bird', sp?: string): StowResult & { free: number } {
    const v = this.find(x, z, range, kg);
    if (!v) return { r: 'none', info: '', free: 0 };
    const bed = this.bedOf(v)!;
    if (!bed.addMeat(name, kg, kind, this.d.now(), sp)) return { r: 'full', info: `${v.spec.nameBn}: ${kgText(bed.totalKg())}/${kgText(bed.capKg)} কেজি`, free: bed.freeKg() };
    return { r: 'ok', info: `${v.spec.nameBn}: ${kgText(bed.totalKg())}/${kgText(bed.capKg)} কেজি`, free: bed.freeKg() };
  }

  /** The nearest vehicle with an open bed within `range` m of the player, for the H panel. A loaded one wins over an empty one. */
  near(x: number, z: number, range: number): NearLoad | null {
    let best: NearLoad | null = null, bd = Infinity, bestLoaded = false;
    for (const v of this.d.vehicles.vehicles) {
      if (this.capOf(v) <= 0 || v.state === 'wrecked') continue;
      const p = this.vehicleXZ(v);
      const dist = Math.hypot(p.x - x, p.z - z);
      if (dist > range) continue;
      const bed = this.bedOf(v)!;
      const loaded = !bed.isEmpty();
      if ((loaded && !bestLoaded) || (loaded === bestLoaded && dist < bd)) { best = { v, bed, name: v.spec.nameBn, x: p.x, z: p.z }; bd = dist; bestLoaded = loaded; }
    }
    return best;
  }

  /** The line for the fishing chip. */
  loadChip(x: number, z: number): string {
    const v = this.find(x, z, LOAD_RANGE);
    if (!v) return 'গাড়ি নেই (N চেপে পিকআপ ডাকুন)';
    const bed = this.bedOf(v)!;
    return `${v.spec.nameBn} ${kgText(bed.totalKg())}/${kgText(bed.capKg)} কেজি`;
  }

  /** Every frame. `drv` = the vehicle the player drives. */
  update(dt: number, px: number, pz: number, drv: Vehicle | null): void {
    this.wreckT -= dt;
    if (this.wreckT <= 0) {
      this.wreckT = 1;
      for (const v of this.d.vehicles.vehicles) {
        if (v.state !== 'wrecked') continue;
        const b = this.beds.get(v);
        if (b && !b.isEmpty()) { b.clear(); this.d.toast('🚚 গাড়ি নষ্ট হয়ে গেছে — গাড়ির সব মাল নষ্ট'); }
      }
    }
    this.hudT -= dt;
    if (this.hudT > 0) { if (this.panel.style.display !== 'none' && drv) this.turnArrow(drv); return; }
    this.hudT = 0.25;
    let v: Vehicle | null = drv && this.capOf(drv) > 0 ? drv : null;
    let bed = v ? this.bedOf(v) : null;
    if (!bed || bed.isEmpty()) {
      const n = this.near(px, pz, 40);
      if (n && !n.bed.isEmpty()) { v = n.v; bed = n.bed; } else { v = null; bed = null; }
    }
    if (!v || !bed || bed.isEmpty()) { this.panel.style.display = 'none'; return; }
    const p = this.vehicleXZ(v);
    const here = marketAt(p.x, p.z);
    const { m, dist } = nearestMarket(p.x, p.z);
    const fresh = bed.avgFresh(this.d.now(), this.d.ice());
    const head = `🚚 ${v.spec.nameBn}: ${kgText(bed.totalKg())}/${kgText(bed.capKg)} কেজি · ${bnDigits(String(bed.count()))}টা · টাটকা ${bnDigits(String(Math.round(fresh * 100)))}%`;
    const sub = here
      ? `🏪 ${here.bn} — গাড়ি থেকে নেমে (F) H চেপে মাল বেচুন`
      : `বিক্রির জায়গা: ${m.bn} · ${dist >= 1000 ? bnDigits((dist / 1000).toFixed(1)) + ' কিমি' : bnDigits(String(Math.round(dist))) + ' মি'}`;
    this.text.innerHTML = `<div style="font-weight:700">${head}</div><div style="font-weight:500;opacity:.92">${sub}</div>`;
    this.panel.style.display = 'flex';
    if (drv && v === drv && !here) { this.arrow.style.display = 'block'; this.target = [m.x, m.z]; this.turnArrow(drv); } else { this.arrow.style.display = 'none'; this.target = null; }
  }

  private target: [number, number] | null = null;
  private turnArrow(drv: Vehicle): void {
    if (!this.target) return;
    drv.physWorld(this.tmp);
    drv.forwardVector(this.fwd);
    const l = Math.hypot(this.fwd.x, this.fwd.z) || 1, fx = this.fwd.x / l, fz = this.fwd.z / l, dx = this.target[0] - this.tmp.x, dz = this.target[1] - this.tmp.z;
    this.arrow.style.transform = `rotate(${Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz)}rad)`;
  }
}
