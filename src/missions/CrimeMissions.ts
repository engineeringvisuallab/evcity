// CRIME MISSIONS (Roktim 2026-12-13). Two action missions, each starts at its own green marker in the city (like the engineering missions):
//   1. CATCH THE CRIMINAL (reward 5000 Gold): a wanted criminal hides somewhere in the city; the minimap shows only the AREA. Find him within the
//      time limit and shoot him: 10 hits wound him (he does not die). Then go to him and press E to handcuff him - or just stay near him and the
//      police come anyway - and the police take him away.
//   2. RECOVER THE VIP CAR (reward 4000 Gold): the criminals left a VIP car in the hills. Find it, drive it back and park it in the police yard
//      (green marker at the police station).
// All text the player reads is English. The world side (people, cars) is behind small interfaces (CrimeDeps) so the rules can be tested headless.
import * as THREE from 'three';
import { UI_FONT } from '../ui/theme';
import type { MissionPin } from './MissionTypes';
import type { Appearance } from '../people/PersonModel';

/** The wanted criminal: dark red jacket, black cap, beard, stocky. */
export const CRIMINAL_LOOK: Appearance = { skin: 0x9a6642, hair: 0x111111, shirt: 0x7a1218, pants: 0x1b1b1f, shoes: 0x0b0b0b, scale: 1.03, headwear: 'cap', headwearColor: 0x0d0d0d, vest: false, beard: true, bodyType: 'stocky', outfit: 'shirt' };

export interface CrimePerson { world: THREE.Vector3; dead: boolean; task: string; heading: number; timer: number; onHit: ((amount: number, head: boolean, byPlayer: boolean) => void) | null }
export interface VipCar { pos(out: THREE.Vector3): THREE.Vector3; speed(): number; ok(): boolean; alive(): boolean; driven(): boolean }

export interface CrimeDeps {
  parent: HTMLElement;
  lockTarget: HTMLElement;
  /** world.root: markers use ABSOLUTE world coordinates. */
  root: THREE.Object3D;
  groundAt: (x: number, z: number) => number;
  /** Open ground (not water, not asphalt, not a cliff). */
  canStand: (x: number, z: number) => boolean;
  player: (out: THREE.Vector3) => THREE.Vector3;
  /** Another window is open / free camera / dead: no briefing now. */
  busy: () => boolean;
  /** E pressed this frame. */
  pressedE: () => boolean;
  toast: (t: string, ms?: number) => void;
  reward: (gold: number, why: string) => void;
  spawnCriminal: (x: number, z: number) => CrimePerson;
  woundCriminal: (p: CrimePerson) => void;
  spawnPolice: (x: number, z: number, tx: number, tz: number) => CrimePerson;
  removePerson: (p: CrimePerson) => void;
  spawnVip: (x: number, z: number, yaw: number) => VipCar;
  removeVip: (c: VipCar) => void;
  /** An armed thug guarding at (x, z). */
  spawnGunman: (x: number, z: number, i: number) => CrimePerson;
  /** He sees the player: attack. */
  rouse: (p: CrimePerson) => void;
  /** A parked guard car; returns its remover. */
  spawnGuardCar: (x: number, z: number, yaw: number) => () => void;
}

export const CRIME = {
  reward1: 5000, reward2: 4000,
  /** Time limit of mission 1 (s). */
  time1: 480,
  hitsToWound: 10,
  /** Press E within this many metres of the wounded criminal. */
  cuffRange: 3.4,
  /** Standing within this range for `autoWait` s calls the police by itself. */
  autoRange: 7, autoWait: 4,
  policeFrom: 38,
  /** The area on the minimap is shifted from the real place by up to this many metres. */
  searchRadius: 120,
  /** The VIP car must stop inside this many metres of the police yard marker. */
  yardRadius: 8, stopSpeed: 2,
  startRadius: 5,
  /** Gang size with the criminal / guards and cars round the VIP car. */
  gang1: 8, gang2: 12, guardCars: 4,
  /** Gunmen attack when the player comes this close (m). */
  alertRange: 75,
  /** Player health in a mission: damage scale per hit, extra scale inside a vehicle, regeneration (/s) after `regenWait` s without a hit. */
  hitScale: 0.35, carScale: 0.4, regen: 4, regenWait: 5,
} as const;

const GREEN = 0x22e06a;
const STORE = 'evc.crime.v1';
const POLICE_STATION = { x: -400.8, z: 950.7 };
/** Where the criminal may hide (the city); the nearest free ground to a random one of these is used. */
const HIDE_BASES: [number, number][] = [[-300, 900], [-120, 1060], [150, 520], [-50, 300], [300, 760], [-520, 760], [60, 1150], [400, 420]];
/** Hills where the VIP car is left (quiet hill tops 1.3 - 2.5 km from the city; the first free flat ground near each is used). */
const HILL_BASES: { x: number; z: number; name: string }[] = [
  { x: -700, z: -700, name: 'the hills north-west of the city' },
  { x: -1300, z: -300, name: 'the western hills' },
  { x: -1800, z: -1350, name: 'the high hills in the north-west' },
];

type Id = 'm1' | 'm2';
type Phase = 'idle' | 'active';

const fmtT = (s: number): string => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

interface StartPoint { id: Id; x: number; z: number; mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }

export class CrimeMissions {
  private done: Record<Id, boolean> = { m1: false, m2: false };
  private phase: Record<Id, Phase> = { m1: 'idle', m2: 'idle' };
  private starts: StartPoint[] = [];
  private group = new THREE.Group();
  private t = 0;
  private me = new THREE.Vector3();
  private tmp = new THREE.Vector3();
  private inside: Record<Id, boolean> = { m1: false, m2: false };
  // ---- mission 1
  private left = 0;
  private hits = 0;
  private crim: CrimePerson | null = null;
  private wounded = false;
  private cuffed = false;
  private police: CrimePerson[] = [];
  private gang: CrimePerson[] = [];
  private guardCars: (() => void)[] = [];
  private hp = 100;
  private calmT = 0;
  private warnT = 0;
  private area = { x: 0, z: 0 };
  private nearT = 0;
  private policeT = 0;
  private endT = -1;
  private arrow: THREE.Mesh;
  // ---- mission 2
  private car: VipCar | null = null;
  private carSpot = { x: 0, z: 0, name: '' };
  private stage: 'find' | 'deliver' = 'find';
  private yard = { x: 0, z: 0 };
  private yardMark: THREE.Group;
  private beam: THREE.Mesh;
  private carDelay = -1;
  // ---- ui
  private overlay = document.createElement('div');
  private panel = document.createElement('div');
  private chip = document.createElement('div');
  private prompt = document.createElement('button');
  private panelFor: Id | 'result' | null = null;
  private resultText = '';

  constructor(private d: CrimeDeps) {
    this.load();
    this.group.name = 'crime-missions';
    const geo = new THREE.CylinderGeometry(0.5, 0.5, 1.5, 32);
    // green start markers (the same small green pillar as the engineering missions)
    const pm = this.freeSpot(-432, 960, 60) ?? { x: -432, z: 960 };
    const pm2 = this.freeSpot(-362, 948, 60) ?? { x: -362, z: 948 };
    for (const [id, p] of [['m1', pm], ['m2', pm2]] as [Id, { x: number; z: number }][]) {
      const mat = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.9 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(p.x, d.groundAt(p.x, p.z) + 0.75, p.z);
      mesh.renderOrder = 7; mesh.frustumCulled = false;
      this.group.add(mesh);
      this.starts.push({ id, x: p.x, z: p.z, mesh, mat });
    }
    // the police yard (where the VIP car is parked): a green pillar + a flat ring that shows the parking area
    const y = this.freeSpot(POLICE_STATION.x + 4, POLICE_STATION.z + 40, 60) ?? { x: POLICE_STATION.x, z: POLICE_STATION.z + 40 };
    this.yard = y;
    this.yardMark = new THREE.Group();
    const pil = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.9 }));
    pil.position.y = 0.75; pil.frustumCulled = false; pil.renderOrder = 7;
    const ring = new THREE.Mesh(new THREE.RingGeometry(CRIME.yardRadius - 0.35, CRIME.yardRadius, 48), new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; ring.frustumCulled = false; ring.renderOrder = 6;
    this.yardMark.add(pil, ring);
    this.yardMark.position.set(y.x, d.groundAt(y.x, y.z), y.z);
    this.yardMark.visible = false;
    this.group.add(this.yardMark);
    // a tall green beam over the VIP car (so it can be seen from far in the hills)
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 120, 16, 1, true), new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
    this.beam.visible = false; this.beam.frustumCulled = false; this.beam.renderOrder = 6;
    this.group.add(this.beam);
    // a red arrow over the criminal when he is close
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.8, 12), new THREE.MeshBasicMaterial({ color: 0xff2a2a }));
    this.arrow.rotation.x = Math.PI; this.arrow.visible = false; this.arrow.frustumCulled = false; this.arrow.renderOrder = 8;
    this.group.add(this.arrow);
    d.root.add(this.group);
    this.buildUi();
  }

  // ------------------------------------------------------------------ persistence
  private load(): void { try { const j = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Partial<Record<Id, boolean>>; this.done = { m1: !!j.m1, m2: !!j.m2 }; } catch { /* first time */ } }
  private save(): void { try { localStorage.setItem(STORE, JSON.stringify(this.done)); } catch { /* private mode */ } }

  // ------------------------------------------------------------------ helpers
  /** The nearest open ground to (x, z) within r m (rings of 5 m), or null. */
  private freeSpot(x: number, z: number, r: number, ok: (x: number, z: number) => boolean = this.d.canStand): { x: number; z: number } | null {
    if (ok(x, z)) return { x, z };
    for (let rad = 5; rad <= r; rad += 5) {
      const n = Math.max(8, Math.round((rad * 6.283) / 5));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rad;
        const px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad;
        if (ok(px, pz)) return { x: px, z: pz };
      }
    }
    return null;
  }
  private flat(x: number, z: number): boolean {
    const h = this.d.groundAt(x, z);
    let s = 0;
    for (const [dx, dz] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) s = Math.max(s, Math.abs(this.d.groundAt(x + dx, z + dz) - h) / 8);
    return s < 0.11 && this.d.canStand(x, z);
  }
  private dist(x: number, z: number): number { return Math.hypot(this.me.x - x, this.me.z - z); }
  get isOpen(): boolean { return this.panelFor !== null; }
  isActive(): boolean { return this.phase.m1 === 'active' || this.phase.m2 === 'active'; }

  // ------------------------------------------------------------------ gunfight
  private spawnGang(cx: number, cz: number, n: number, r0: number, r1: number): void {
    this.clearGang();
    for (let k = 0; k < n * 8 && this.gang.length < n; k++) {
      const a = (this.gang.length / n) * Math.PI * 2 + Math.random() * 0.6 + (k >= n ? k : 0);
      const r = r0 + Math.random() * (r1 - r0);
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (this.d.canStand(x, z)) this.gang.push(this.d.spawnGunman(x, z, this.gang.length));
    }
    this.hp = 100;
  }
  private enemies(): number { return this.gang.reduce((n, p) => n + (p.dead ? 0 : 1), 0); }
  private clearGang(): void {
    for (const p of this.gang) this.d.removePerson(p);
    for (const remove of this.guardCars) remove();
    this.gang = []; this.guardCars = [];
  }
  private updateGang(dt: number): void {
    this.calmT += dt; this.warnT -= dt;
    if (this.calmT > CRIME.regenWait) this.hp = Math.min(100, this.hp + CRIME.regen * dt);
    for (const p of this.gang) {
      if (p.dead || p.task === 'attack') continue;
      if (this.dist(p.world.x, p.world.z) < CRIME.alertRange) this.d.rouse(p);
      else if (p.task === 'idle') p.timer = 99999; // he stays at his post
    }
  }
  /** A bullet hit the player. In a mission it costs health; at 0 the mission fails. */
  hurt(damage: number, inVehicle: boolean): void {
    if (!this.isActive() || this.endT >= 0 || this.carDelay >= 0) return;
    this.calmT = 0;
    this.hp -= damage * CRIME.hitScale * (inVehicle ? CRIME.carScale : 1);
    if (this.hp > 0) return;
    this.hp = 0;
    const why = 'You were shot down! Mission failed.';
    if (this.phase.m1 === 'active') this.failM1(why); else this.failM2(why);
  }

  // ------------------------------------------------------------------ minimap
  pins(): MissionPin[] {
    const out: MissionPin[] = [];
    for (const s of this.starts) {
      const act = this.phase[s.id] === 'active';
      if (act) continue;
      if (!this.done[s.id]) out.push({ id: `crime-${s.id}`, x: s.x, z: s.z, kind: 'field', active: false, done: this.done[s.id] });
    }
    if (this.phase.m1 === 'active') {
      const p = this.wounded && this.crim ? this.crim.world : this.area;
      out.push({ id: 'crime-m1-target', x: p.x, z: p.z, kind: 'field', active: true, done: false, distance: this.dist(p.x, p.z) });
    }
    if (this.phase.m2 === 'active') {
      const p = this.stage === 'find' ? this.carSpot : this.yard;
      out.push({ id: 'crime-m2-target', x: p.x, z: p.z, kind: 'field', active: true, done: false, distance: this.dist(p.x, p.z) });
    }
    return out;
  }

  // ------------------------------------------------------------------ per frame
  update(dt: number): void {
    this.t += dt;
    this.d.player(this.me);
    const pulse = 0.8 + 0.2 * Math.sin(this.t * 3.2);
    for (const s of this.starts) {
      s.mat.opacity = this.done[s.id] ? 0.35 : this.phase[s.id] === 'active' ? 0.25 : 0.9 * pulse;
      s.mesh.visible = this.phase[s.id] !== 'active' && !this.done[s.id];
    }
    if (this.yardMark.visible) this.yardMark.children[0].scale.y = 1 + 0.08 * Math.sin(this.t * 4);
    // the briefing opens when the player walks (or stops) into a start marker
    for (const s of this.starts) {
      const dd = this.dist(s.x, s.z);
      if (dd > CRIME.startRadius + 4) this.inside[s.id] = false;
      else if (dd <= CRIME.startRadius && !this.inside[s.id]) {
        this.inside[s.id] = true;
        if (!this.panelFor && !this.d.busy() && this.phase[s.id] === 'idle') {
          if (!this.done[s.id]) this.openPanel(s.id); // a completed mission is gone
        }
      }
    }
    if (this.isActive()) this.updateGang(dt);
    if (this.phase.m1 === 'active') this.updateM1(dt);
    if (this.phase.m2 === 'active') this.updateM2(dt);
    this.updateChip();
  }

  // ------------------------------------------------------------------ mission 1
  private startM1(): void {
    const base = HIDE_BASES[Math.floor(Math.random() * HIDE_BASES.length)];
    const sp = this.freeSpot(base[0], base[1], 90) ?? { x: base[0], z: base[1] };
    const c = this.d.spawnCriminal(sp.x, sp.z);
    this.crim = c;
    this.hits = 0; this.wounded = false; this.cuffed = false; this.nearT = 0; this.endT = -1; this.policeT = 0; this.police = [];
    this.left = CRIME.time1;
    const a = Math.random() * Math.PI * 2, r = CRIME.searchRadius * (0.3 + Math.random() * 0.6);
    this.area = { x: sp.x + Math.cos(a) * r, z: sp.z + Math.sin(a) * r };
    c.onHit = (_amt, _head, byPlayer) => this.onCriminalHit(byPlayer);
    this.phase.m1 = 'active';
    this.spawnGang(sp.x, sp.z, CRIME.gang1, 6, 24);
    this.d.toast('🚨 Mission started: find the criminal in the marked area. You have 8 minutes.', 5000);
  }

  private onCriminalHit(byPlayer: boolean): void {
    const c = this.crim;
    if (!c || this.wounded || !byPlayer) return;
    this.hits++;
    if (this.hits >= CRIME.hitsToWound) { this.wound(); return; }
    // he runs a few seconds after every hit
    c.heading = Math.atan2(c.world.x - this.me.x, c.world.z - this.me.z) + (Math.random() - 0.5) * 0.8;
    c.task = 'flee'; c.timer = 3 + Math.random() * 1.5;
    this.d.toast(`🎯 Hit ${this.hits} / ${CRIME.hitsToWound}`, 1200);
  }

  private wound(): void {
    const c = this.crim;
    if (!c) return;
    this.wounded = true;
    c.onHit = null;
    this.d.woundCriminal(c);
    this.d.toast('🩸 The criminal is wounded and cannot run! Go to him and press E to handcuff him.', 5200);
  }

  private updateM1(dt: number): void {
    const c = this.crim;
    if (!c) { this.failM1('The criminal is gone. Mission failed.'); return; }
    if (this.endT >= 0) { this.endT -= dt; if (this.endT <= 0) this.finishM1(); this.arrow.visible = false; return; }
    this.left -= dt;
    if (this.left <= 0) { this.failM1('Time is up! The criminal escaped. Mission failed.'); return; }
    if (!this.wounded && c.dead) this.wound(); // he was hurt by something else
    if (!this.wounded && c.task === 'idle') c.timer = 99999; // he stays hidden where he is
    const dist = this.dist(c.world.x, c.world.z);
    this.arrow.visible = dist < 60;
    if (this.arrow.visible) this.arrow.position.set(c.world.x, c.world.y + 2.5 + 0.12 * Math.sin(this.t * 5), c.world.z);
    this.prompt.style.display = 'none';
    if (!this.wounded) return;
    if (!this.cuffed) {
      if (this.enemies() > 0) {
        if (dist <= CRIME.autoRange && this.warnT <= 0) { this.warnT = 4; this.d.toast(`Clear his gang first: ${this.enemies()} left.`, 2500); }
        this.nearT = 0;
        return;
      }
      if (dist <= CRIME.cuffRange) {
        this.prompt.style.display = 'block';
        if (this.d.pressedE()) { this.cuff(); return; }
      }
      if (dist <= CRIME.autoRange) { this.nearT += dt; if (this.nearT >= CRIME.autoWait) this.cuff(); } else this.nearT = 0;
      return;
    }
    // the police are on the way
    this.policeT += dt;
    for (const p of this.police) {
      if (Math.hypot(p.world.x - c.world.x, p.world.z - c.world.z) < 2.6) { this.arrested(); return; }
    }
    if (this.policeT > 40) this.arrested(); // (the officers got stuck: the mission still ends)
  }

  private cuff(): void {
    const c = this.crim;
    if (!c || this.cuffed || this.enemies() > 0) return;
    this.cuffed = true; this.policeT = 0;
    this.prompt.style.display = 'none';
    let n = 0;
    for (let k = 0; k < 24 && n < 2; k++) {
      const a = Math.random() * Math.PI * 2;
      const x = c.world.x + Math.cos(a) * CRIME.policeFrom, z = c.world.z + Math.sin(a) * CRIME.policeFrom;
      if (!this.d.canStand(x, z)) continue;
      this.police.push(this.d.spawnPolice(x, z, c.world.x + (n ? 1.4 : -1.4), c.world.z + 1.2));
      n++;
    }
    if (n === 0) { this.arrested(); return; }
    this.d.toast('👮 The criminal is handcuffed. The police are coming to take him away…', 4200);
  }

  private arrested(): void {
    this.endT = 2.2;
    this.d.toast('👮 The police are taking the criminal away.', 2500);
  }

  private finishM1(): void {
    if (this.crim) { this.d.removePerson(this.crim); this.crim = null; }
    const cops = this.police; this.police = [];
    window.setTimeout(() => { for (const p of cops) this.d.removePerson(p); }, 6000);
    this.arrow.visible = false;
    this.clearGang();
    this.phase.m1 = 'idle';
    this.done.m1 = true; this.save();
    this.d.reward(CRIME.reward1, 'Mission: Catch the Criminal');
    this.showResult(`MISSION COMPLETE\nThe criminal is in police custody.\nReward: ${CRIME.reward1.toLocaleString('en-US')} Gold`);
  }

  private failM1(why: string): void {
    if (this.crim) { this.d.removePerson(this.crim); this.crim = null; }
    for (const p of this.police) this.d.removePerson(p);
    this.police = [];
    this.clearGang();
    this.arrow.visible = false;
    this.prompt.style.display = 'none';
    this.phase.m1 = 'idle';
    this.d.toast(`❌ ${why}`, 5000);
  }

  // ------------------------------------------------------------------ mission 2
  private startM2(): void {
    // the first hill of a random order with free flat ground near the top
    const order = [...HILL_BASES].sort(() => Math.random() - 0.5);
    let spot: { x: number; z: number } | null = null, name = '';
    for (const h of order) { const s = this.freeSpot(h.x, h.z, 60, (x, z) => this.flat(x, z)); if (s) { spot = s; name = h.name; break; } }
    if (!spot) { spot = { x: HILL_BASES[0].x, z: HILL_BASES[0].z }; name = HILL_BASES[0].name; }
    this.carSpot = { x: spot.x, z: spot.z, name };
    this.car = this.d.spawnVip(spot.x, spot.z, Math.random() * Math.PI * 2);
    this.stage = 'find';
    this.carDelay = -1;
    this.spawnGang(spot.x, spot.z, CRIME.gang2, 8, 28);
    for (let i = 0; i < CRIME.guardCars; i++) {
      const a = (i / CRIME.guardCars) * Math.PI * 2 + 0.4;
      const x = spot.x + Math.cos(a) * 15, z = spot.z + Math.sin(a) * 15;
      if (this.d.canStand(x, z)) this.guardCars.push(this.d.spawnGuardCar(x, z, a));
    }
    this.beam.position.set(spot.x, this.d.groundAt(spot.x, spot.z) + 60, spot.z);
    this.beam.visible = true;
    this.yardMark.visible = false;
    this.phase.m2 = 'active';
    this.d.toast(`🚗 Mission started: the VIP car is in ${name} (marked on the minimap, green beam).`, 5200);
  }

  private updateM2(dt: number): void {
    const car = this.car;
    if (this.carDelay >= 0) { // delivered: the car stays a moment, then the police take it
      this.carDelay -= dt;
      if (this.carDelay <= 0 && car) { this.d.removeVip(car); this.car = null; this.carDelay = -1; this.phase.m2 = 'idle'; }
      return;
    }
    if (!car || !car.alive()) { this.failM2('The VIP car is gone. Mission failed.'); return; }
    if (!car.ok()) { this.failM2('The VIP car was destroyed. Mission failed.'); return; }
    if (this.stage === 'find') {
      if (car.driven() && this.enemies() > 0 && this.warnT <= 0) { this.warnT = 4; this.d.toast(`Kill all the guards first: ${this.enemies()} left.`, 2500); }
      if (car.driven() && this.enemies() === 0) {
        this.stage = 'deliver';
        this.beam.visible = false;
        this.yardMark.visible = true;
        this.d.toast('✅ You have the VIP car! Drive it to the police station and park it on the green circle. Do not crash it.', 5600);
      } else {
        car.pos(this.tmp);
        this.beam.position.set(this.tmp.x, this.tmp.y + 60, this.tmp.z);
      }
      return;
    }
    car.pos(this.tmp);
    if (Math.hypot(this.tmp.x - this.yard.x, this.tmp.z - this.yard.z) <= CRIME.yardRadius && Math.abs(car.speed()) <= CRIME.stopSpeed) this.finishM2();
  }

  private finishM2(): void {
    this.yardMark.visible = false;
    this.done.m2 = true; this.save();
    this.clearGang();
    this.d.reward(CRIME.reward2, 'Mission: Recover the VIP Car');
    this.carDelay = 8;
    this.showResult(`MISSION COMPLETE\nThe VIP car is safe in the police yard.\nReward: ${CRIME.reward2.toLocaleString('en-US')} Gold`);
  }

  private failM2(why: string): void {
    if (this.car) { this.d.removeVip(this.car); this.car = null; }
    this.beam.visible = false; this.yardMark.visible = false;
    this.clearGang();
    this.phase.m2 = 'idle';
    this.d.toast(`❌ ${why}`, 5000);
  }

  private abandon(id: Id): void {
    if (id === 'm1') this.failM1('Mission abandoned.'); else this.failM2('Mission abandoned.');
    this.closePanel();
  }

  // ------------------------------------------------------------------ UI
  private buildUi(): void {
    Object.assign(this.overlay.style, { position: 'fixed', inset: '0', zIndex: '86', display: 'none', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'rgba(3,10,14,.74)', backdropFilter: 'blur(6px)', pointerEvents: 'auto' } satisfies Partial<CSSStyleDeclaration>);
    Object.assign(this.panel.style, { width: 'min(560px,96vw)', maxHeight: '86vh', overflow: 'auto', borderRadius: '18px', border: '1px solid rgba(255,255,255,.2)', background: 'linear-gradient(155deg,#17323a,#0b171b)', color: '#fff', padding: '22px 24px', boxShadow: '0 24px 70px rgba(0,0,0,.5)', font: `500 15px/1.55 ${UI_FONT}` } satisfies Partial<CSSStyleDeclaration>);
    this.overlay.appendChild(this.panel);
    this.panel.addEventListener('click', (e) => {
      const a = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null;
      if (a) this.onAct(a.dataset.act!);
    });
    this.d.parent.appendChild(this.overlay);
    Object.assign(this.chip.style, { position: 'fixed', left: '14px', top: '76px', zIndex: '38', pointerEvents: 'none', font: `600 13px/1.5 ${UI_FONT}`, color: '#eaf3ff', background: 'rgba(8,12,22,.74)', border: '1px solid rgba(34,224,106,.55)', padding: '8px 12px', borderRadius: '12px', display: 'none', whiteSpace: 'pre-line', maxWidth: '320px' } satisfies Partial<CSSStyleDeclaration>);
    this.d.parent.appendChild(this.chip);
    this.prompt.textContent = 'Press E — Handcuff the criminal';
    Object.assign(this.prompt.style, { position: 'fixed', left: '50%', bottom: '150px', transform: 'translateX(-50%)', zIndex: '40', display: 'none', font: `700 16px ${UI_FONT}`, color: '#fff', background: 'rgba(20,120,60,.9)', border: '2px solid #22e06a', borderRadius: '12px', padding: '10px 18px', cursor: 'pointer' } satisfies Partial<CSSStyleDeclaration>);
    this.prompt.addEventListener('click', () => this.cuff());
    this.d.parent.appendChild(this.prompt);
    window.addEventListener('keydown', this.onKey, true);
  }

  private onKey = (e: KeyboardEvent): void => {
    if (!this.panelFor) return;
    if (e.code === 'Escape') { e.stopImmediatePropagation(); this.closePanel(); }
    else if (e.code === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); this.onAct(this.panelFor === 'result' ? 'ok' : 'accept'); }
  };

  private onAct(a: string): void {
    const id = this.panelFor;
    if (a === 'close' || a === 'ok') { this.closePanel(); return; }
    if (a === 'abandon' && (id === 'm1' || id === 'm2')) { this.abandon(id); return; }
    if (a === 'accept' && (id === 'm1' || id === 'm2')) {
      if (this.phase[id] === 'active' || this.done[id]) { this.closePanel(); return; } // each mission is played once
      if (this.isActive()) { this.d.toast('Finish or abandon your current mission first.', 3000); return; }
      this.closePanel();
      if (id === 'm1') this.startM1(); else this.startM2();
    }
  }

  private openPanel(id: Id): void {
    this.panelFor = id;
    const m1 = id === 'm1';
    const done = this.done[id];
    const title = m1 ? 'MISSION · CATCH THE CRIMINAL' : 'MISSION · RECOVER THE VIP CAR';
    const body = m1
      ? `<p>A dangerous criminal has escaped and is hiding somewhere in the city. Police Control marked the area where he was last seen on your minimap.</p>
         <ul style="margin:8px 0 8px 18px;padding:0">
           <li>Find him within <b>8 minutes</b>. Take a gun with you.</li>
           <li>Shoot him: about <b>10 hits</b> will wound him. He will run after every hit.</li>
           <li>When he is down, go to him and press <b>E</b> to handcuff him, or just stay close and the police will come and take him away.</li>
         </ul>`
      : `<p>Criminals stole a VIP's car and left it somewhere in the hills. The place is marked on your minimap and by a tall green beam.</p>
         <ul style="margin:8px 0 8px 18px;padding:0">
           <li>Travel to the hills and find the car (a fast off-road vehicle helps).</li>
           <li>Drive it back to the <b>police station</b> and park it on the green circle.</li>
           <li>Do not wreck it: if the car is destroyed, the mission fails.</li>
         </ul>`;
    const reward = (m1 ? CRIME.reward1 : CRIME.reward2).toLocaleString('en-US');
    const active = this.phase[id] === 'active';
    this.panel.innerHTML = `<div style="font-size:12px;letter-spacing:.12em;color:#22e06a;font-weight:800">${title}</div>
      <div style="font-size:22px;font-weight:800;margin:4px 0 8px">${m1 ? 'Catch the Criminal' : 'Recover the VIP Car'}</div>
      ${body}
      <div style="margin:10px 0;padding:8px 12px;border-radius:10px;background:rgba(255,210,31,.14)">Reward: <b style="color:#ffd21f">${reward} Gold</b>${done ? ' · completed' : ''}</div>
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:12px">
        ${active ? '<button data-act="abandon" style="' + BTN + '">Abandon mission</button>' : ''}
        <button data-act="close" style="${BTN}">${active ? 'Close' : 'Not now [Esc]'}</button>
        ${active || done ? '' : `<button data-act="accept" style="${BTN};background:#16a34a;border-color:#22e06a">Accept mission [Enter]</button>`}
      </div>`;
    this.showOverlay();
  }

  private showResult(text: string): void {
    this.panelFor = 'result';
    this.resultText = text;
    const [h, ...rest] = this.resultText.split('\n');
    this.panel.innerHTML = `<div style="font-size:24px;font-weight:900;color:#22e06a;margin-bottom:8px">✅ ${h}</div>${rest.map((l) => `<div>${l}</div>`).join('')}<div style="display:flex;justify-content:flex-end;margin-top:16px"><button data-act="ok" style="${BTN};background:#16a34a;border-color:#22e06a">OK [Enter]</button></div>`;
    this.showOverlay();
  }

  private showOverlay(): void {
    this.overlay.style.display = 'flex';
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private closePanel(): void {
    this.panelFor = null;
    this.overlay.style.display = 'none';
    try {
      const p = (this.d.lockTarget as HTMLElement & { requestPointerLock(): Promise<void> | void }).requestPointerLock();
      if (p && typeof (p as Promise<void>).catch === 'function') (p as Promise<void>).catch(() => undefined);
    } catch { /* the next click locks the mouse again */ }
  }

  private updateChip(): void {
    let txt = '';
    if (this.phase.m1 === 'active') {
      const dist = this.crim ? this.dist(this.crim.world.x, this.crim.world.z) : 0;
      const where = !this.wounded ? `Search the marked area on the minimap.${dist < 60 ? ' He is close!' : ''}` : this.cuffed ? 'Police are coming…' : 'Go to him and press E to handcuff.';
      txt = `🚨 CATCH THE CRIMINAL\n⏱ ${fmtT(this.left)}   🎯 Hits ${Math.min(this.hits, CRIME.hitsToWound)}/${CRIME.hitsToWound}\n${where}`;
    } else if (this.phase.m2 === 'active' && this.carDelay < 0) {
      txt = this.stage === 'find' ? `🚗 RECOVER THE VIP CAR\nFind the car in ${this.carSpot.name} (green beam).` : '🚗 RECOVER THE VIP CAR\nPark the car on the green circle at the police station.';
    }
    if (txt) txt += `\n❤ Health ${Math.ceil(this.hp)}   🔫 Enemies left ${this.enemies()}`;
    this.chip.style.display = txt ? 'block' : 'none';
    if (txt) this.chip.textContent = txt;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey, true);
    this.overlay.remove(); this.chip.remove(); this.prompt.remove();
    this.group.removeFromParent();
  }
}

const BTN = `font:700 14px ${UI_FONT};color:#fff;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.3);border-radius:10px;padding:9px 16px;cursor:pointer`;
