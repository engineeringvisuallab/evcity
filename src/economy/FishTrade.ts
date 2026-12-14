import * as THREE from 'three';
import { PersonModel, randomAppearance } from '../people/PersonModel';
import { FISH_BY_ID } from '../hunting/FishSpecies';
import { FISH_MARKETS, MarketLedger, dayRate, type FishMarketSpot } from '../hunting/FishMarket';
import { SITE } from '../fishing/site';
import { UI_FONT } from '../ui/theme';
import { bnDigits } from '../i18n';
import type { Vehicle, VehicleManager } from '../vehicles';
import type { VehicleId } from '../vehicles/VehicleSpec';
import type { Economy } from './Economy';

/**
 * FISH TRADE (2026-12-13).
 *  - Real fishermen (people with rods) stand at the fishing landings (ghat) on the river and the sea and catch fish all day.
 *  - A fish van (AI, one per landing) waits at its landing while the crates fill, then drives along the roads to a fish market, sells, and comes back.
 *  - The PLAYER can do the same work as a repeating mission, like the fuel tanker: drive a pickup / truck to a landing, stand still to FILL the load,
 *    drive to a fish market (an arrow shows the way), stand still to EMPTY it: you get the sale price + a BONUS. Fresh fish pay more (fish spoil without ice),
 *    and every trip in a row (streak) raises the bonus. Then the next landing is offered: the mission goes on.
 */
const STAND_STILL = 1.5; // m/s
const LOAD_SECONDS = 9;
const UNLOAD_SECONDS = 6;
const LANDING_RADIUS = 45;
/** The player's wholesale sale pays this share of the market price (fish are valuable: tuned so a full pickup earns about the same as a fuel tanker delivery + bonus). */
const WHOLESALE = 0.2;
const BONUS_SHARE = 0.3; // bonus = this share of the sale, x (1 + 0.1 x streak)
const MAX_STREAK = 10;
const SPOIL_PER_MIN = 0.032;
const FRESH_MIN = 0.45;
/** kg of fish each vehicle can carry. */
export const FISH_CAP: Partial<Record<VehicleId, number>> = { rickshaw: 60, auto: 120, sedan: 80, jeep: 150, pickup: 400, truck: 1500 };

type Mix = [string, number][];
const SEA_MIX: Mix = [['ilish', 0.25], ['loitta', 0.3], ['rupchanda', 0.15], ['koral', 0.15], ['surmai', 0.15]];
const RIVER_MIX: Mix = [['rui', 0.25], ['katla', 0.2], ['pangas', 0.2], ['puti', 0.1], ['ilish', 0.1], ['boal', 0.05], ['chitol', 0.1]];

export interface Landing {
  id: string; bn: string; kind: 'sea' | 'river';
  /** where the fishermen stand and the water point they fish (world x, z) */
  bank: [number, number]; water: [number, number];
  /** loading point; when not given it is the nearest road point */
  pickup?: [number, number];
  /** where the van / the player's vehicle loads (snapped to the nearest road at start) */
  x: number; z: number;
  people: boolean;
  /** kg of fish the fishermen catch per minute (all of them together) */
  kgMin: number;
}
const LANDING_DEFS: Omit<Landing, 'x' | 'z'>[] = [
  { id: 'harbour', bn: 'ফিশিং হারবার ঘাট', kind: 'sea', bank: [1215, 2934], water: [1215, 2960], pickup: [1215, 2905], people: true, kgMin: 14 },
  { id: 'bridge', bn: 'ফিশিং ব্রিজ ঘাট', kind: 'sea', bank: [SITE.x, SITE.z0 - 22], water: [SITE.x, SITE.z0 + 40], people: false, kgMin: 10 },
  { id: 'south-river', bn: 'দক্ষিণ নদীর মাছের ঘাট', kind: 'river', bank: [103, 1007], water: [115, 1010], people: true, kgMin: 8 },
  { id: 'old-river', bn: 'পুরান বাজার নদীর ঘাট', kind: 'river', bank: [503, 410], water: [515, 410], people: true, kgMin: 8 },
  { id: 'village-river', bn: 'গ্রামের নদীর ঘাট', kind: 'river', bank: [2834, -1072], water: [2829, -1083], people: true, kgMin: 6 },
];

interface Cargo { kg: number; from: string; t0: number; mix: Mix }

export interface FishTradeDeps {
  parent: HTMLElement;
  root: THREE.Object3D; // world.root (absolute world coordinates)
  economy: Economy;
  vehicles: VehicleManager;
  roads: { xs: ArrayLike<number>; zs: ArrayLike<number> }[];
  route: (ax: number, az: number, bx: number, bz: number) => [number, number, number?][];
  heightAt: (x: number, z: number) => number;
  now: () => number;
}

const hash01 = (a: number): number => { const s = Math.sin(a * 127.1) * 43758.5453; return s - Math.floor(s); };

interface Fisher { m: PersonModel; x: number; z: number; bob: THREE.Mesh; fish: THREE.Mesh; wx: number; wz: number; phase: 0 | 1 | 2; t: number; basket: THREE.Mesh }

interface Van {
  landing: Landing; mesh: THREE.Group; crates: THREE.Mesh[];
  state: 'load' | 'go' | 'sell' | 'back';
  kg: number; t: number; path: [number, number, number?][]; i: number; x: number; z: number; y: number; heading: number;
  market: FishMarketSpot | null;
}

export class FishTrade {
  readonly landings: Landing[];
  private readonly ledger = new MarketLedger();
  private readonly cargo = new WeakMap<Vehicle, Cargo>();
  private readonly fishers = new Map<string, Fisher[]>();
  private readonly fisherGroups = new Map<string, THREE.Group>();
  private readonly vans: Van[] = [];
  private readonly group = new THREE.Group();
  private streak = 0;
  private totalSold = 0;
  private sale = { kg: 0, gold: 0, from: '', fresh: 1, market: '' };
  private nextLanding: Landing | null = null;
  private readonly panel = document.createElement('div');
  private readonly arrow = document.createElement('div');
  private readonly text = document.createElement('div');
  private readonly bar = document.createElement('div');
  private readonly barFill = document.createElement('div');
  private readonly pos = new THREE.Vector3();
  private readonly fwd = new THREE.Vector3();
  private msgT = 0;

  constructor(private readonly d: FishTradeDeps) {
    this.landings = LANDING_DEFS.map((l) => ({ ...l, ...(l.pickup ? { x: l.pickup[0], z: l.pickup[1] } : this.snapToRoad(l.bank[0], l.bank[1])) }));
    d.root.add(this.group);
    for (const l of this.landings) this.vans.push(this.makeVan(l));
    Object.assign(this.panel.style, {
      position: 'fixed', left: '14px', top: '215px', minWidth: '230px', padding: '8px 12px', borderRadius: '10px',
      background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(0,170,255,0.7)', color: '#fff', font: `600 13px ${UI_FONT}`,
      pointerEvents: 'none', zIndex: '12', display: 'none', gap: '10px', alignItems: 'center',
    } satisfies Partial<CSSStyleDeclaration>);
    Object.assign(this.arrow.style, { font: '700 30px sans-serif', color: '#4fc3f7', width: '34px', textAlign: 'center', display: 'none' } satisfies Partial<CSSStyleDeclaration>);
    this.arrow.textContent = '↑';
    Object.assign(this.bar.style, { height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.2)', marginTop: '5px', overflow: 'hidden' } satisfies Partial<CSSStyleDeclaration>);
    Object.assign(this.barFill.style, { height: '100%', width: '0%', background: '#29b6f6' } satisfies Partial<CSSStyleDeclaration>);
    this.bar.append(this.barFill);
    const col = document.createElement('div');
    col.append(this.text, this.bar);
    this.panel.append(this.arrow, col);
    d.parent.append(this.panel);
  }

  dispose(): void {
    this.panel.remove();
    this.group.removeFromParent();
  }

  /** The nearest road point to a spot (the fishermen are on a bank, the vehicles load on the road). */
  private snapToRoad(x: number, z: number): { x: number; z: number } {
    let bx = x, bz = z, bd = Infinity;
    for (const r of this.d.roads) for (let i = 0; i < r.xs.length; i++) {
      const dd = (r.xs[i] - x) ** 2 + (r.zs[i] - z) ** 2;
      if (dd < bd) { bd = dd; bx = r.xs[i]; bz = r.zs[i]; }
    }
    return Math.sqrt(bd) < 400 ? { x: bx, z: bz } : { x, z };
  }

  // ------------------------------------------------------------------ the AI fish vans
  private makeVan(l: Landing): Van {
    const g = new THREE.Group();
    const body = new THREE.MeshLambertMaterial({ color: 0xf2f2ee }), blue = new THREE.MeshLambertMaterial({ color: 0x1565c0 }), dark = new THREE.MeshLambertMaterial({ color: 0x222222 }), glass = new THREE.MeshLambertMaterial({ color: 0x78909c });
    const add = (w: number, h: number, dd: number, m: THREE.Material, x: number, y: number, z: number): THREE.Mesh => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), m); k.position.set(x, y, z); g.add(k); return k; };
    add(2, 0.7, 5.6, body, 0, 0.75, 0); // chassis
    add(2, 1.3, 1.7, blue, 0, 1.45, 1.9); // cab
    add(1.8, 0.5, 0.1, glass, 0, 1.7, 2.78);
    add(2.1, 0.12, 3.6, blue, 0, 1.15, -0.9); // bed floor
    for (const sx of [-1, 1]) for (const z of [-1.8, 1.9]) { const w = add(0.3, 0.8, 0.8, dark, sx * 1.0, 0.4, z); w.rotation.x = 0; }
    const crates: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) { const c = add(0.9, 0.5, 0.9, new THREE.MeshLambertMaterial({ color: i % 2 ? 0x4fc3f7 : 0x81d4fa }), (i % 2 ? 0.5 : -0.5), 1.5 + Math.floor(i / 4) * 0.5, -2.1 + Math.floor((i % 4) / 2) * 1.1 + (i >= 4 ? 0.55 : 0)); c.visible = false; crates.push(c); }
    this.group.add(g);
    const y = this.d.heightAt(l.x, l.z);
    return { landing: l, mesh: g, crates, state: 'load', kg: 0, t: 5 + hash01(l.x) * 20, path: [], i: 0, x: l.x, z: l.z, y, heading: 0, market: null };
  }

  private pickMarket(l: Landing): FishMarketSpot {
    const far = FISH_MARKETS.filter((m) => Math.hypot(m.x - l.x, m.z - l.z) > 400 && !(l.id === 'harbour' && m.id === 'harbour'));
    const pool = far.length ? far : FISH_MARKETS;
    return pool.slice().sort((a, b) => Math.hypot(a.x - l.x, a.z - l.z) - Math.hypot(b.x - l.x, b.z - l.z))[Math.floor(hash01(this.d.now() * 0.01 + l.x) * Math.min(2, pool.length))];
  }

  private updateVan(v: Van, dt: number): void {
    const l = v.landing;
    if (v.state === 'load') {
      v.kg = Math.min(FISH_CAP.pickup! * 1.5, v.kg + (l.kgMin / 60) * dt * 3); // the crates fill (x3: the game day runs fast)
      v.t -= dt;
      if (v.kg >= 250 && v.t <= 0) {
        v.market = this.pickMarket(l);
        v.path = this.d.route(l.x, l.z, v.market.x, v.market.z);
        v.i = 0;
        v.state = 'go';
      }
    } else if (v.state === 'go' || v.state === 'back') {
      const p = v.path[v.i];
      if (!p) { this.arrive(v); } else {
        const dx = p[0] - v.x, dz = p[1] - v.z, dist = Math.hypot(dx, dz);
        const step = 12 * dt;
        if (dist <= step) { v.x = p[0]; v.z = p[1]; v.i++; } else { v.x += (dx / dist) * step; v.z += (dz / dist) * step; v.heading = Math.atan2(dx, dz); }
        const gy = p[2] !== undefined && Math.abs(p[2] - this.d.heightAt(v.x, v.z)) < 14 ? p[2] : this.d.heightAt(v.x, v.z);
        v.y += (gy - v.y) * Math.min(1, dt * 8);
      }
    } else if (v.state === 'sell') {
      v.t -= dt;
      if (v.t <= 0) {
        const m = v.market!;
        const gold = this.priceFor(l.kind === 'sea' ? SEA_MIX : RIVER_MIX, v.kg, 0.85, m, this.d.now(), true);
        void gold; // the van's sale only moves the market price (the player's own trade is separate)
        v.kg = 0;
        v.path = this.d.route(m.x, m.z, l.x, l.z);
        v.i = 0;
        v.state = 'back';
      }
    }
    // the crates on the bed show the load
    const n = Math.min(6, Math.ceil(v.kg / 60));
    v.crates.forEach((c, i) => { c.visible = i < n; });
    v.mesh.position.set(v.x, v.y, v.z);
    v.mesh.rotation.y = v.heading;
  }

  private arrive(v: Van): void {
    if (v.state === 'go') { v.state = 'sell'; v.t = 10; } else { v.state = 'load'; v.t = 15 + hash01(this.d.now()) * 30; v.market = null; }
  }

  // ------------------------------------------------------------------ the real fishermen at a landing
  private populate(l: Landing): void {
    const list: Fisher[] = [];
    const grp = new THREE.Group();
    this.group.add(grp);
    this.fisherGroups.set(l.id, grp);
    const dx = l.water[0] - l.bank[0], dz = l.water[1] - l.bank[1], len = Math.hypot(dx, dz) || 1;
    const ux = dx / len, uz = dz / len, yaw = Math.atan2(ux, uz);
    for (let i = 0; i < 3; i++) {
      const off = (i - 1) * 4.5;
      const x = l.bank[0] - uz * off, z = l.bank[1] + ux * off;
      const y = this.d.heightAt(x, z);
      const m = new PersonModel(randomAppearance(Math.random));
      m.root.position.set(x, y, z);
      m.root.rotation.y = yaw;
      grp.add(m.root);
      const wx = x + ux * Math.min(7, len + 3), wz = z + uz * Math.min(7, len + 3);
      const wy = this.d.heightAt(wx, wz);
      const wlevel = Math.max(wy, y - 1.2);
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff5a1f }));
      bob.position.set(wx, wlevel + 0.1, wz);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 3, 5), new THREE.MeshLambertMaterial({ color: 0x4b3621 }));
      rod.position.set(x + ux * 1.2, y + 1.9, z + uz * 1.2);
      rod.rotation.set(Math.PI / 2 - 0.5, 0, 0);
      rod.rotation.order = 'YXZ';
      rod.rotation.y = yaw;
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x + ux * 2.4, y + 2.6, z + uz * 2.4), new THREE.Vector3(wx, wlevel + 0.1, wz)]), new THREE.LineBasicMaterial({ color: 0xffffff }));
      const fish = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshLambertMaterial({ color: 0xc9d3da }));
      fish.scale.set(0.8, 0.8, 2.4);
      fish.visible = false;
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.4, 8), new THREE.MeshLambertMaterial({ color: 0xa07a3a }));
      basket.position.set(x - uz * 0.7, y + 0.2, z + ux * 0.7);
      grp.add(bob, rod, line, fish, basket);
      list.push({ m, x, z, bob, fish, wx, wz, phase: 0, t: 2 + Math.random() * 10, basket });
    }
    this.fishers.set(l.id, list);
  }

  private clearPeople(id: string): void {
    this.fisherGroups.get(id)?.removeFromParent();
    this.fisherGroups.delete(id);
    this.fishers.delete(id);
  }

  private updateFishers(l: Landing, dt: number): void {
    const list = this.fishers.get(l.id)!;
    for (const f of list) {
      f.m.update(dt, 0, 'idle');
      f.t -= dt;
      const dxw = f.wx, dzw = f.wz;
      void dxw; void dzw;
      if (f.phase === 0) { if (f.t <= 0) { f.phase = 1; f.t = 1.1; } }
      else if (f.phase === 1) {
        f.bob.position.y += (Math.sin(f.t * 16) * 0.004);
        if (f.t <= 0) { f.phase = 2; f.t = 0.9; f.fish.visible = true; }
      } else {
        const u = 1 - Math.max(0, f.t) / 0.9;
        const bx = f.basket.position.x, bz = f.basket.position.z, by = f.basket.position.y + 0.3;
        f.fish.position.set(f.wx + (bx - f.wx) * u, f.bob.position.y + (by - f.bob.position.y) * u + 1.4 * Math.sin(u * Math.PI), f.wz + (bz - f.wz) * u);
        f.fish.rotation.set(0, Math.atan2(bx - f.wx, bz - f.wz), u * 6);
        if (f.t <= 0) { f.phase = 0; f.t = 5 + Math.random() * 10; f.fish.visible = false; }
      }
    }
  }

  // ------------------------------------------------------------------ prices
  /** Gold for `kg` of a mix at a market (all buyers average 0.95), `fresh` = freshness 0.45..1. `book` = also record it in the market ledger. */
  private priceFor(mix: Mix, kg: number, fresh: number, m: FishMarketSpot, now: number, book: boolean): number {
    let total = 0;
    for (const [id, share] of mix) {
      const sp = FISH_BY_ID[id];
      if (!sp) continue;
      const k = kg * share;
      const where = sp.habitats.length === 1 && sp.habitats[0] === 'sea' ? m.sea : sp.habitats.includes('sea') ? (m.sea + m.sweet) / 2 : m.sweet;
      const sat = this.ledger.saturation(m.id, id, now);
      total += sp.priceKg * k * fresh * 0.95 * where * dayRate(id, now) * sat * (book ? WHOLESALE : 1);
      if (book) this.ledger.add(m.id, id, k, now);
    }
    return Math.round(total);
  }

  private fresh(c: Cargo): number {
    return Math.max(FRESH_MIN, 1 - ((this.d.now() - c.t0) / 60) * SPOIL_PER_MIN);
  }

  // ------------------------------------------------------------------ player mission
  private landingAt(v: Vehicle): Landing | null {
    v.physWorld(this.pos);
    for (const l of this.landings) if (Math.hypot(l.x - this.pos.x, l.z - this.pos.z) < LANDING_RADIUS) return l;
    return null;
  }
  private marketHere(v: Vehicle): FishMarketSpot | null {
    v.physWorld(this.pos);
    for (const m of FISH_MARKETS) if (Math.hypot(m.x - this.pos.x, m.z - this.pos.z) <= m.r) return m;
    return null;
  }
  private nearestLanding(x: number, z: number): Landing {
    return this.landings.slice().sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  }
  private destination(c: Cargo, x: number, z: number): FishMarketSpot {
    const from = this.landings.find((q) => q.id === c.from)!;
    const far = FISH_MARKETS.filter((m) => Math.hypot(m.x - from.x, m.z - from.z) > 400);
    return (far.length ? far : FISH_MARKETS).slice().sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  }

  update(dt: number): void {
    const now = this.d.now();
    const drv = this.d.vehicles.driver;
    drv?.physWorld(this.pos);
    const px = this.pos.x, pz = this.pos.z;
    // vans, people
    for (const v of this.vans) this.updateVan(v, dt);
    for (const l of this.landings) {
      if (!l.people) continue;
      const dist = Math.hypot(l.bank[0] - px, l.bank[1] - pz);
      const has = this.fishers.has(l.id);
      if (dist < 350 && !has && drv) this.populate(l);
      else if (dist < 350 && !has && !drv) this.populate(l);
      else if (dist > 520 && has) this.clearPeople(l.id);
      if (this.fishers.has(l.id)) this.updateFishers(l, dt);
    }
    this.msgT = Math.max(0, this.msgT - dt);
    // the player's mission
    const cap = drv ? FISH_CAP[drv.spec.id] ?? 0 : 0;
    if (!drv || cap <= 0 || drv.state === 'wrecked') {
      if (drv && drv.state === 'wrecked' && this.cargo.get(drv)) { this.cargo.delete(drv); this.d.economy.say('🐟 গাড়ি নষ্ট, মাছ নষ্ট', 'fine'); }
      if (this.msgT <= 0) this.panel.style.display = 'none';
      return;
    }
    const c = this.cargo.get(drv);
    const still = Math.abs(drv.forwardSpeed) < STAND_STILL;
    const land = this.landingAt(drv);
    const mk = this.marketHere(drv);
    // fill at a landing (the fishermen hand the fish over)
    if (land && still && (!c || c.from === land.id) && (c?.kg ?? 0) < cap) {
      const cc = c ?? { kg: 0, from: land.id, t0: now, mix: land.kind === 'sea' ? SEA_MIX : RIVER_MIX };
      if (!c) this.cargo.set(drv, cc);
      cc.kg = Math.min(cap, cc.kg + (cap * dt) / LOAD_SECONDS);
      if (cc.kg >= cap - 1e-6 && this.msgT <= 0) { this.d.economy.say(`🐟 মাছ ভরা শেষ (${bnDigits(String(Math.round(cap)))} কেজি) → বাজারে যান`, 'income'); this.msgT = 3; }
    }
    const cur = this.cargo.get(drv);
    // empty at a market
    if (cur && cur.kg > 0 && mk && still && !(cur.from === 'harbour' && mk.id === 'harbour')) {
      const d = Math.min(cur.kg, (cap * dt) / UNLOAD_SECONDS);
      const fr = this.fresh(cur);
      const g = this.priceFor(cur.mix, d, fr, mk, now, true);
      cur.kg -= d;
      this.sale.kg += d; this.sale.gold += g; this.sale.from = cur.from; this.sale.fresh = fr; this.sale.market = mk.bn;
      if (cur.kg <= 1e-6) { cur.kg = 0; this.finishSale(cap); }
    }
    this.show(drv, cap, land, mk);
  }

  private finishSale(cap: number): void {
    const s = this.sale;
    const full = s.kg >= cap * 0.5;
    this.streak = full ? Math.min(MAX_STREAK, this.streak + 1) : this.streak;
    const bonus = full ? Math.round(s.gold * BONUS_SHARE * (1 + 0.1 * this.streak)) : 0;
    this.d.economy.bonus(s.gold, 'মাছ বিক্রি');
    if (bonus > 0) this.d.economy.bonus(bonus, `মাছ মিশন বোনাস (টানা ${bnDigits(String(this.streak))} ট্রিপ)`);
    this.totalSold += s.gold + bonus;
    this.nextLanding = this.nearestLanding(this.pos.x, this.pos.z);
    this.sale = { kg: 0, gold: 0, from: '', fresh: 1, market: '' };
    this.msgT = 4;
  }

  private show(drv: Vehicle, cap: number, land: Landing | null, mk: FishMarketSpot | null): void {
    const c = this.cargo.get(drv);
    const kg = c?.kg ?? 0;
    let head = '', sub = '', tx: number | null = null, tz = 0, bar = 0;
    if (kg > 0 && c) {
      const dest = this.destination(c, this.pos.x, this.pos.z);
      tx = dest.x; tz = dest.z;
      const fr = this.fresh(c);
      head = mk && !(c.from === 'harbour' && mk.id === 'harbour') ? `🐟 ${mk.bn}: মাছ নামানো হচ্ছে` : `🐟 মাছ ${bnDigits(String(Math.round(kg)))}/${bnDigits(String(Math.round(cap)))} কেজি → ${dest.bn}`;
      const dist = Math.hypot(dest.x - this.pos.x, dest.z - this.pos.z);
      sub = `দূরত্ব ${dist >= 1000 ? bnDigits((dist / 1000).toFixed(1)) + ' কিমি' : bnDigits(String(Math.round(dist))) + ' মি'} · টাটকা ${bnDigits(String(Math.round(fr * 100)))}%`;
      bar = (kg / cap) * 100;
    } else if (land) {
      head = `🎣 ${land.bn}`; sub = land.kind === 'sea' ? 'থামুন: সমুদ্রের মাছ ভরা হবে' : 'থামুন: নদীর মাছ ভরা হবে'; bar = 0;
    } else {
      const nl = this.nextLanding && this.msgT > 0 ? this.nextLanding : this.nearestLanding(this.pos.x, this.pos.z);
      tx = nl.x; tz = nl.z;
      head = this.msgT > 0 ? `✅ বিক্রি শেষ · মোট আয় ${bnDigits(String(this.totalSold))}` : `🎣 মাছের ঘাট: ${nl.bn}`;
      const dist = Math.hypot(nl.x - this.pos.x, nl.z - this.pos.z);
      sub = `আবার মাছ নিতে যান · ${dist >= 1000 ? bnDigits((dist / 1000).toFixed(1)) + ' কিমি' : bnDigits(String(Math.round(dist))) + ' মি'}${this.streak ? ` · টানা ${bnDigits(String(this.streak))} ট্রিপ` : ''}`;
    }
    this.panel.style.display = 'flex';
    this.text.innerHTML = `<div style="font-weight:700">${head}</div><div style="font-weight:500;opacity:.9">${sub}</div>`;
    if (tx === null) this.arrow.style.display = 'none';
    else {
      drv.forwardVector(this.fwd);
      const l = Math.hypot(this.fwd.x, this.fwd.z) || 1, fx = this.fwd.x / l, fz = this.fwd.z / l, dx = tx - this.pos.x, dz = tz - this.pos.z;
      this.arrow.style.display = 'block';
      this.arrow.style.transform = `rotate(${Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz)}rad)`;
    }
    this.barFill.style.width = `${Math.max(0, Math.min(100, bar))}%`;
  }
}
