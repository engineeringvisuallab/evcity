// FISHING (real): stand at the edge of a pond / river / lake / the sea and press K.
//   K (hold)  throw power meter (0 -> 1 -> 0), let go = the float flies out: weak throw 5 m, full throw as far as the rod can (bamboo 13, spinning 24, sea rod 36 m).
//   wait      the float rests; a fish of THIS water (pond / river / lake / sea), at THIS hour, with THIS bait and rain, comes (FishSpecies.ts). No school near = nothing bites.
//   nibble    the float twitches: too early a pull scares the fish. bite = the float goes under: press K at once (strike).
//   fight     the fish runs and rests (FishFight.ts): hold K to wind in while it rests, let go while it runs; too much tension = the line snaps; slack too long = it escapes.
//   land      the fish goes onto the bed of the pickup standing near (CARGO, 2026-12-19: no pickup near = no fishing); the load is sold at a market / hub (H, FishingUI.ts).
//   G         change bait.   Bait is used up when a fish takes it. Rods and baits are bought in the markets for Gold.
// Everything is built in code.
import * as THREE from 'three';
import type { TerrainGenerator } from '../terrain';
import type { TerrainSample } from '../terrain/Lakes';
import { Config } from '../core/Config';
import { buildReefFishGeometry } from '../water/ReefFish';
import { BAITS, FISH_BY_ID, RODS, pickSpecies, rollKg, waitSeconds, type BaitId, type FishSpecies, type Habitat } from './FishSpecies';
import { FishProfile } from './FishBasket';
import { LAND_DIST, fightParams, fightStep, newFight, type FightParams, type FightState } from './FishFight';
import { FishingHUD } from './FishingUI';
import { RodModel } from './RodModel';

export interface FishingDeps {
  /** world.root: children use ABSOLUTE world coordinates. */
  root: THREE.Object3D;
  terrain: TerrainGenerator;
  /** The player's body (its model root is in scene-local coordinates; it follows the player). */
  playerModelRoot: THREE.Object3D;
  /** Put the player's hands on the rod (root space) / let go of it. */
  holdRod: (right: THREE.Vector3, left: THREE.Vector3) => void;
  releaseRod: () => void;
  /** Local -> world offset (floating origin). */
  origin: () => THREE.Vector3;
  lure: (x: number, z: number) => number;
  catchFish: (x: number, z: number) => { theme: [number, number, number]; size: number; pat: number; /** FISH-MATCH: the species id and weight of the fish that was seen */ sid?: string; kg?: number; asp?: [number, number, number] } | null;
  /** FISH-MATCH: species id of the visible school nearest to the float (null = none). Optional: without it the old random species is used. */
  schoolAt?: (x: number, z: number) => string | null;
  /** BAIT-REAL: the fish that goes for the bait (x, y, z): progress 0..1 = how far it has swum to the bait, mode 0 swim / 1 nibble / 2 swallowed. null = no fish near. */
  baitFish?: (x: number, y: number, z: number, progress: number, mode: 0 | 1 | 2) => { sid: string; kg: number } | null;
  /** BAIT-REAL: the bait is gone: the fish swims back to its school. */
  baitRelease?: () => void;
  notify: (text: string) => void;
  /** CARGO (2026-12-19): a caught fish can only be kept on a vehicle (pickup / truck). gate() = null when fishing is allowed here, else the reason (Bangla). */
  gate?: () => string | null;
  /** CARGO: put the landed fish on the vehicle near the player. 'none' = no vehicle near, 'full' = no room: the fish is set free. info = text for the message. */
  stow?: (sp: string, kg: number) => { r: 'ok' | 'none' | 'full'; info: string };
  /** CARGO: the load line of the fishing chip (replaces the basket count). */
  loadChip?: () => string;
  /** Where the HUD is drawn. */
  parent: HTMLElement;
  /** Hour of the day 0..24, rain 0..1, game time in seconds. */
  hours: () => number;
  rain: () => number;
  now: () => number;
}

type State = 'off' | 'charge' | 'cast' | 'wait' | 'nibble' | 'bite' | 'fight' | 'reel' | 'land';

/** Small sounds made with WebAudio (no files). */
class FishingSfx {
  private ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  muted = false;
  private c(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      try { const A = (window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext); this.ctx = new A(); } catch { return null; }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }
  private burst(dur: number, type: BiquadFilterType, freq: number, gain: number): void {
    const c = this.c(); if (!c) return;
    if (!this.noise) { this.noise = c.createBuffer(1, c.sampleRate * 0.6, c.sampleRate); const ch = this.noise.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
    const s = c.createBufferSource(); s.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = c.createGain(); g.gain.setValueAtTime(gain, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(); s.stop(c.currentTime + dur);
  }
  private tone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine', delay = 0): void {
    const c = this.c(); if (!c) return;
    const o = c.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = c.createGain(); const t0 = c.currentTime + delay;
    g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur);
  }
  splash(big = false): void { this.burst(big ? 0.45 : 0.22, 'lowpass', big ? 1500 : 2400, big ? 0.3 : 0.14); }
  plop(): void { this.tone(260, 0.1, 0.12); this.burst(0.12, 'lowpass', 900, 0.1); }
  tick(): void { this.tone(1700, 0.018, 0.05, 'square'); }
  snap(): void { this.burst(0.14, 'highpass', 3500, 0.3); this.tone(900, 0.08, 0.1, 'sawtooth'); }
  chime(): void { this.tone(660, 0.18, 0.1); this.tone(880, 0.22, 0.1, 'sine', 0.12); this.tone(1320, 0.3, 0.08, 'sine', 0.26); }
  bite(): void { this.tone(520, 0.07, 0.1); this.tone(620, 0.09, 0.1, 'sine', 0.08); }
}

export class Fishing {
  readonly profile = new FishProfile();
  private hud: FishingHUD;
  private sfx = new FishingSfx();
  private state: State = 'off';
  private t = 0;
  private waitFor = 0;
  private waitAcc = 0;
  private noFish = 0;
  private rod = new RodModel();
  private grip = new THREE.Vector3();
  private knob = new THREE.Vector3();
  private pull = new THREE.Vector3();
  private elev = 0.7;
  private rodYaw = 0;
  private dragT = 0;
  private float: THREE.Group;
  private line: THREE.Line;
  private linePos: Float32Array;
  private fish: THREE.Mesh;
  private fishMat: THREE.MeshStandardMaterial;
  private s: TerrainSample;
  private fx = 0; private fz = 0; private water = 0;
  private from = new THREE.Vector3();
  private tipW = new THREE.Vector3();
  private px = 0; private pz = 0;
  private catchInfo: { sp: FishSpecies; kg: number } | null = null;
  caught = 0;
  // throw
  private power = 0;
  private chargeT = 0;
  private castDist = 0;
  private castDur = 0.9;
  // what bites
  private habitat: Habitat = 'pond';
  private target: FishSpecies | null = null;
  /** FISH-MATCH: one random number per cast, so the wait does not get re-rolled when another school comes near. */
  private waitRnd = 0.5;
  /** BAIT-REAL: the bait + hook that hang UNDER the water on a leader below the float (you see it through the water), and how deep (m). */
  private baitG = new THREE.Group();
  private baitMeshes: Partial<Record<BaitId, THREE.Object3D>> = {};
  private leader!: THREE.Line;
  private leaderPos = new Float32Array(6);
  private baitDepth = 0.8;
  // fight
  private fs: FightState | null = null;
  private fp: FightParams | null = null;
  private fishPos = new THREE.Vector3();
  private fishHeading = 0;
  private leap = 0;
  private lastChip = '';
  private tickT = 0;
  private nibbleT = 0;
  private rings: { m: THREE.Mesh; age: number; life: number; size: number }[] = [];
  private dropPos = new Float32Array(40 * 3);
  private dropVel = new Float32Array(40 * 3);
  private dropLife = new Float32Array(40);
  private drops!: THREE.Points;

  constructor(private d: FishingDeps) {
    this.s = d.terrain.makeSample();
    // ---- the rod (held in both hands, see animateRod) ----
    this.rod.root.visible = false;
    d.playerModelRoot.add(this.rod.root);

    // ---- float: red top, white body, a thin antenna ----
    this.float = new THREE.Group();
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd8261c, roughness: 0.4 }));
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.4 }));
    body.scale.y = 1.6;
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 6), top.material);
    ant.position.y = 0.08;
    this.float.add(top, body, ant);
    this.float.visible = false;
    d.root.add(this.float);

    // ---- line (rod tip -> float), sagging a little ----
    this.linePos = new Float32Array(16 * 3);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(this.linePos, 3));
    this.line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xe8e8e8, transparent: true, opacity: 0.8 }));
    this.line.frustumCulled = false;
    this.line.visible = false;
    d.root.add(this.line);

    // ---- the caught fish (same lofted body as the river fish) ----
    this.fishMat = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, metalness: 0.45, roughness: 0.35, side: THREE.DoubleSide });
    this.fish = new THREE.Mesh(buildReefFishGeometry(2), this.fishMat);
    this.fish.visible = false;
    d.root.add(this.fish);

    // ---- BAIT-REAL: the leader (float -> hook) and the bait + hook that hang under the water ----
    const metal = new THREE.MeshStandardMaterial({ color: 0xc9ced4, metalness: 0.8, roughness: 0.3 });
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 6, 14, Math.PI * 1.35), metal);
    hook.position.set(0, -0.1, 0); hook.rotation.z = Math.PI * 0.15;
    this.baitG.add(hook);
    const tube = (pts: THREE.Vector3[], r: number, color: number): THREE.Mesh =>
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, r, 6, false), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    const worm = tube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.025, -0.03, 0.01), new THREE.Vector3(-0.015, -0.06, -0.01), new THREE.Vector3(0.025, -0.09, 0.01), new THREE.Vector3(0, -0.12, 0)], 0.008, 0xc0605a);
    const dough = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshStandardMaterial({ color: 0xeadcb4, roughness: 0.9 }));
    ball.scale.set(1, 0.9, 1); ball.position.y = -0.05;
    const blob = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), ball.material);
    blob.position.set(0.02, -0.075, 0.015);
    dough.add(ball, blob);
    const shrimp = new THREE.Group();
    const sBody = tube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.02, -0.03, 0), new THREE.Vector3(0.025, -0.07, 0), new THREE.Vector3(0.005, -0.1, 0)], 0.013, 0xe8905a);
    const sTail = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.035, 6), sBody.material);
    sTail.position.set(0, -0.115, 0); sTail.rotation.z = Math.PI;
    shrimp.add(sBody, sTail);
    const lure = new THREE.Group();
    const lBody = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshStandardMaterial({ color: 0xdfe4ea, metalness: 0.85, roughness: 0.25 }));
    lBody.scale.set(0.9, 2.3, 0.9); lBody.position.y = -0.06;
    const lBand = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.006, 6, 12), new THREE.MeshStandardMaterial({ color: 0xd8261c, roughness: 0.4 }));
    lBand.rotation.x = Math.PI / 2; lBand.position.y = -0.045;
    lure.add(lBody, lBand);
    this.baitMeshes = { worm, dough, shrimp, lure };
    for (const m of Object.values(this.baitMeshes)) { m!.visible = false; this.baitG.add(m!); }
    this.baitG.visible = false;
    d.root.add(this.baitG);
    const lg2 = new THREE.BufferGeometry();
    lg2.setAttribute('position', new THREE.BufferAttribute(this.leaderPos, 3));
    this.leader = new THREE.Line(lg2, new THREE.LineBasicMaterial({ color: 0xf2f2f2, transparent: true, opacity: 0.65 }));
    this.leader.frustumCulled = false;
    this.leader.visible = false;
    d.root.add(this.leader);

    // ---- water rings + splash drops ----
    const ringGeo = new THREE.RingGeometry(0.12, 0.16, 28);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false;
      d.root.add(m);
      this.rings.push({ m, age: 9, life: 1.4, size: 1 });
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(this.dropPos, 3));
    this.drops = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xe6f6ff, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false }));
    this.drops.frustumCulled = false;
    this.drops.visible = false;
    d.root.add(this.drops);
    this.hud = new FishingHUD(d.parent);
  }

  get active(): boolean { return this.state !== 'off'; }
  /** true while the K key must stay held (throw power / fight): the Engine passes K's state to update(). */
  get busy(): boolean { return this.state === 'charge' || this.state === 'fight'; }

  setMuted(m: boolean): void { this.sfx.muted = m; }

  /** G: next bait you own. */
  cycleBait(): void {
    if (this.state !== 'off' && this.state !== 'wait') return;
    const b = this.profile.cycleBait();
    this.d.notify(`টোপ: ${BAITS[b].bn} (আছে ${this.profile.baits[b]}টা)`);
    this.chip(true);
  }

  /** Refresh the HUD chip after a purchase. */
  refresh(): void { this.chip(true); }

  /** K pressed (on foot, not swimming). */
  press(onFoot: boolean): void {
    if (!onFoot) { if (this.active) this.stop(); return; }
    switch (this.state) {
      case 'off': this.startCharge(); break;
      case 'bite': this.strike(); break;
      case 'nibble': this.d.notify('একটু বেশি তাড়াতাড়ি টান দিলেন — মাছ ভয় পেয়ে গেল'); this.reelIn(); break;
      case 'wait': this.reelIn(); break;
      default: break;
    }
  }

  stop(): void {
    this.d.baitRelease?.();
    this.baitG.visible = this.leader.visible = false;
    this.state = 'off';
    this.d.releaseRod();
    this.rod.root.visible = this.float.visible = this.line.visible = this.fish.visible = false;
    this.fs = null;
    this.hud.hideAll();
    this.lastChip = '';
  }

  private playerPos(): THREE.Vector3 {
    const root = this.d.playerModelRoot, o = this.d.origin();
    this.px = root.position.x + o.x; this.pz = root.position.z + o.z;
    return this.from.set(this.px, root.position.y + (o.y || 0) + 2.2, this.pz);
  }

  /** The water point `dist` m in front of the player (null = no water there). */
  private waterAt(dist: number): { x: number; z: number; water: number; h: number; fx: number; fz: number } | null {
    const yaw = this.d.playerModelRoot.rotation.y;
    const x = this.px + Math.sin(yaw) * dist, z = this.pz + Math.cos(yaw) * dist;
    this.d.terrain.sample(x, z, this.s);
    if (Number.isNaN(this.s.water) || this.s.water - this.s.h <= 0.35) return null;
    return { x, z, water: this.s.water, h: this.s.h, fx: this.s.fx, fz: this.s.fz };
  }

  private startCharge(): void {
    if (!this.profile.hasBait()) { this.d.notify('🎣 টোপ নেই — বাজারের আড়তে গিয়ে টোপ কিনুন (H)'); return; }
    const gate = this.d.gate?.();
    if (gate) { this.d.notify(gate); return; }
    this.playerPos();
    const R = RODS[this.profile.rod];
    let any = false;
    for (let dd = R.castMin; dd <= R.castMax; dd += 1.5) if (this.waterAt(dd)) { any = true; break; }
    if (!any) { this.d.notify('🎣 পানির ধারে দাঁড়িয়ে পানির দিকে মুখ করুন, তারপর K চেপে ধরুন'); return; }
    this.applyRodLook();
    this.state = 'charge';
    this.t = 0; this.chargeT = 0; this.power = 0;
    this.rod.root.visible = true;
    this.elev = 0.7; this.rodYaw = 0;
    this.chip(true);
  }

  private applyRodLook(): void {
    const id = this.profile.rod;
    this.rod.blankMat.color.setHex(id === 'bamboo' ? 0xc9b072 : id === 'spin' ? 0x1d2630 : 0x24352a);
    this.rod.setLength(id === 'sea' ? 3.6 : id === 'spin' ? 2.9 : 3.2);
  }

  private doCast(power: number): void {
    const R = RODS[this.profile.rod];
    this.playerPos();
    const want = R.castMin + (R.castMax - R.castMin) * power;
    let hit: ReturnType<Fishing['waterAt']> = null, dist = want;
    for (; dist >= R.castMin - 0.01; dist -= 1.0) { hit = this.waterAt(dist); if (hit) break; }
    if (!hit) { for (dist = want + 1; dist <= R.castMax; dist += 1.0) { hit = this.waterAt(dist); if (hit) break; } }
    if (!hit) { this.d.notify('🎣 ওদিকে পানি নেই'); this.stop(); return; }
    this.fx = hit.x; this.fz = hit.z; this.water = hit.water;
    this.castDist = dist;
    const sea = Math.abs(hit.water - Config.terrain.seaLevel) < 0.4;
    this.habitat = sea ? 'sea' : Math.abs(hit.fx) + Math.abs(hit.fz) > 0.15 ? 'river' : hit.water - hit.h > 4 ? 'lake' : 'pond';
    const h = this.d.hours(), rain = this.d.rain(), bait = this.profile.bait;
    // FISH-MATCH: the fish is NOT picked from a table any more - it is one of the fish seen swimming in the water (chosen when a school comes near the float)
    this.waitRnd = Math.random();
    this.baitDepth = Math.max(0.3, Math.min(1.5, (hit.water - hit.h) * 0.55)); // BAIT-REAL: the hook hangs this deep (never on the bottom)
    for (const [id, m] of Object.entries(this.baitMeshes)) m!.visible = id === bait;
    this.target = this.d.schoolAt ? null : pickSpecies(this.habitat, h, bait, rain, Math.random); // (no school system -> the old table)
    this.waitFor = this.target ? waitSeconds(this.target, h, bait, rain, () => this.waitRnd) : 12;
    this.waitAcc = 0; this.noFish = 0;
    this.state = 'cast';
    this.t = 0;
    this.castDur = 0.55 + dist * 0.035;
    this.float.visible = this.line.visible = true;
    this.sfx.tick();
  }

  /** BAIT-REAL: world y of the hook now (a swallowed bait is pulled down a little). */
  private baitY(): number {
    return this.water - this.baitDepth - (this.state === 'bite' ? Math.min(0.25, this.t * 0.6) : 0);
  }

  /** BAIT-REAL: the leader + the bait under the float, swaying with the water, shaking when a fish nibbles. */
  private updateBait(time: number): void {
    const show = this.state === 'wait' || this.state === 'nibble' || this.state === 'bite';
    this.baitG.visible = this.leader.visible = show;
    if (!show) return;
    const nib = this.state === 'nibble' ? Math.sin(time * 30) * 0.015 : this.state === 'bite' ? Math.sin(time * 22) * 0.03 : 0;
    const fl = this.float.position;
    this.baitG.position.set(this.fx + Math.sin(time * 1.1) * 0.015 + nib, this.baitY(), this.fz + Math.cos(time * 0.9) * 0.015);
    this.baitG.rotation.y = time * (this.profile.bait === 'lure' ? 2.2 : 0.3);
    this.leaderPos[0] = fl.x; this.leaderPos[1] = fl.y - 0.03; this.leaderPos[2] = fl.z;
    this.leaderPos[3] = this.baitG.position.x; this.leaderPos[4] = this.baitG.position.y; this.leaderPos[5] = this.baitG.position.z;
    (this.leader.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  private reelIn(): void {
    this.d.baitRelease?.();
    this.state = 'reel';
    this.t = 0;
    this.from.copy(this.float.position);
    this.hud.setHint(null); this.hud.showFight(null); this.hud.showPower(null);
  }

  private strike(): void {
    const c = this.d.catchFish(this.fx, this.fz);
    // FISH-MATCH: the species + weight are those of the fish that was really seen near the float
    const sp = (c?.sid ? FISH_BY_ID[c.sid] : undefined) ?? this.target;
    if (!c || !sp) { this.d.notify('মাছটা ছুটে গেল!'); this.reelIn(); return; }
    const R = RODS[this.profile.rod];
    const kg = c.kg !== undefined ? Math.max(sp.kg[0], Math.min(sp.kg[1], c.kg)) : rollKg(sp, Math.random);
    this.catchInfo = { sp, kg };
    this.fp = fightParams(sp.fight, kg, sp.kg[1], R.maxKg, R.reelSpeed);
    this.playerPos();
    this.fs = newFight(Math.max(5, Math.hypot(this.fx - this.px, this.fz - this.pz)), Math.random);
    const len = Math.max(0.16, Math.cbrt(kg / 14));
    this.fishMat.color.setRGB(sp.color[0], sp.color[1], sp.color[2]);
    const asp = c.asp ?? [1, 1, 1];
    this.fish.scale.set(len * asp[0], len * asp[1], len * asp[2]);
    this.fish.rotation.order = 'YXZ';
    this.fish.visible = true;
    this.fishPos.set(this.fx, this.water - 0.3, this.fz);
    this.state = 'fight';
    this.t = 0; this.leap = 0; this.tickT = 0;
    this.ripple(this.fx, this.water, this.fz, 1.6);
    this.splash(this.fx, this.water, this.fz, 14, 1.4);
    this.sfx.splash(true);
    this.d.notify(kg > R.maxKg ? '🎣 ভারী মাছ! ছিপ বেঁকে যাচ্ছে — সাবধান!' : '🎣 মাছ আটকেছে! মাছ থামলে K চেপে গুটান, ছুটলে ছাড়ুন');
  }

  private finishLanding(): void {
    const ci = this.catchInfo;
    this.caught++;
    if (ci) {
      const rec = this.profile.record(ci.sp.id, ci.kg);
      const val = Math.round(ci.sp.priceKg * ci.kg);
      const recTxt = rec ? ' — 🏆 নতুন রেকর্ড!' : '';
      if (this.d.stow) {
        // CARGO: the fish goes onto the pickup, never into a basket the player carries
        const r = this.d.stow(ci.sp.id, ci.kg);
        if (r.r === 'ok') this.d.notify(`🐟 ${ci.sp.bn}, ${ci.kg} কেজি${recTxt} → গাড়িতে তুললেন (বাজারে ~${val} গোল্ড) · ${r.info}`);
        else if (r.r === 'full') this.d.notify(`🐟 ${ci.sp.bn} ${ci.kg} কেজি ধরলেন, কিন্তু গাড়িতে জায়গা নেই — ছেড়ে দিলেন (বাজারে গিয়ে মাল বেচুন)`);
        else this.d.notify(`🐟 ${ci.sp.bn} ${ci.kg} কেজি ধরলেন, কিন্তু কাছে গাড়ি নেই — ছেড়ে দিলেন (আগে N চেপে পিকআপ ডাকুন)`);
      } else {
        const f = this.profile.add(ci.sp.id, ci.kg, this.d.now());
        if (f) this.d.notify(`🐟 ${ci.sp.bn}, ${ci.kg} কেজি${recTxt} (বাজারে ~${val} গোল্ড) · ঝুড়ি ${this.profile.basket.length}/24`);
        else this.d.notify(`🐟 ${ci.sp.bn} ${ci.kg} কেজি ধরলেন, কিন্তু ঝুড়ি ভর্তি — ছেড়ে দিলেন (আড়তে গিয়ে মাছ বেচুন, H)`);
      }
      this.sfx.chime();
    }
    this.stop();
  }

  // ---------------------------------------------------------------- effects
  private ripple(x: number, y: number, z: number, size: number): void {
    const r = this.rings.reduce((a, b) => (b.age > a.age ? b : a));
    r.age = 0; r.life = 1.3 + size * 0.4; r.size = size;
    r.m.position.set(x, y + 0.03, z);
    r.m.visible = true;
  }
  private splash(x: number, y: number, z: number, n: number, power: number): void {
    let k = 0;
    for (let i = 0; i < 40 && k < n; i++) {
      if (this.dropLife[i] > 0) continue;
      this.dropPos[i * 3] = x + (Math.random() - 0.5) * 0.25; this.dropPos[i * 3 + 1] = y; this.dropPos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.25;
      this.dropVel[i * 3] = (Math.random() - 0.5) * 2 * power; this.dropVel[i * 3 + 1] = (1.8 + Math.random() * 2.2) * power; this.dropVel[i * 3 + 2] = (Math.random() - 0.5) * 2 * power;
      this.dropLife[i] = 0.7 + Math.random() * 0.5;
      k++;
    }
    this.drops.visible = true;
  }
  private updateFx(dt: number): void {
    for (const r of this.rings) {
      if (!r.m.visible) continue;
      r.age += dt;
      const k = r.age / r.life;
      if (k >= 1) { r.m.visible = false; continue; }
      r.m.scale.setScalar(1 + k * 7 * r.size);
      (r.m.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.7;
    }
    let any = false;
    for (let i = 0; i < 40; i++) {
      if (this.dropLife[i] <= 0) { this.dropPos[i * 3 + 1] = -9999; continue; }
      any = true;
      this.dropLife[i] -= dt;
      this.dropVel[i * 3 + 1] -= 9.8 * dt;
      this.dropPos[i * 3] += this.dropVel[i * 3] * dt; this.dropPos[i * 3 + 1] += this.dropVel[i * 3 + 1] * dt; this.dropPos[i * 3 + 2] += this.dropVel[i * 3 + 2] * dt;
      if (this.dropPos[i * 3 + 1] < this.water) this.dropLife[i] = 0;
    }
    (this.drops.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.drops.visible = any;
  }

  private chip(force = false): void {
    const p = this.profile, b = p.bait;
    const txt = `🎣 ${RODS[p.rod].bn} · টোপ: ${BAITS[b].bn} ×${p.baits[b]} · ${this.d.loadChip ? '🚚 ' + this.d.loadChip() : `ঝুড়ি ${p.basket.length}/24`}\nK ছিপ ফেলুন · G টোপ বদলান · H আড়ত / মাল বিক্রি`;
    if (force || txt !== this.lastChip) { this.lastChip = txt; this.hud.setChip(txt); }
  }

  update(dt: number, time: number, held = false): void {
    if (this.state === 'off') return;
    this.t += dt;
    this.updateFx(dt);
    const o = this.d.origin();
    this.rod.tip(this.tipW);
    this.tipW.add(o);
    const fl = this.float.position;
    let slackLine = false;
    switch (this.state) {
      case 'charge': {
        this.chargeT += dt;
        this.power = 0.5 - 0.5 * Math.cos((this.chargeT * Math.PI * 2) / 1.7);
        this.hud.showPower(this.power);
        this.hud.setHint('K ছাড়লেই ছিপ ফেলা হবে');
        if (!held) { const pw = this.chargeT < 0.18 ? 0.55 : this.power; this.hud.showPower(null); this.hud.setHint(null); this.doCast(pw); }
        fl.copy(this.tipW);
        this.line.visible = false;
        break;
      }
      case 'cast': { // the float flies out in an arc
        const k = Math.min(1, this.t / this.castDur);
        fl.set(this.from.x + (this.fx - this.from.x) * k, 0, this.from.z + (this.fz - this.from.z) * k);
        fl.y = this.from.y + (this.water - this.from.y) * k + Math.sin(k * Math.PI) * (1.2 + this.castDist * 0.12);
        if (k >= 1) { this.state = 'wait'; this.t = 0; this.ripple(this.fx, this.water, this.fz, 1); this.splash(this.fx, this.water, this.fz, 8, 0.8); this.sfx.plop(); }
        break;
      }
      case 'wait':
      case 'nibble':
      case 'bite': {
        const near = this.d.lure(this.fx, this.fz);
        let dip = Math.sin(time * 1.7) * 0.012;
        if (this.state === 'wait') {
          if (near === Infinity) {
            this.d.baitRelease?.(); // no school near any more: a fish that was swimming to the bait goes back
            this.noFish += dt;
            if (this.noFish > 20) { this.d.notify('এখানে মাছ নেই মনে হচ্ছে — অন্য জায়গায় ফেলুন'); this.reelIn(); break; }
          } else {
            this.noFish = 0;
            // BAIT-REAL: ONE real fish of the nearest school swims out to the bait; it decides which fish we wait for (better bait / hour / rain for THAT species = shorter wait)
            const bf = this.d.baitFish ? this.d.baitFish(this.fx, this.baitY(), this.fz, this.waitFor > 0 ? Math.min(1, this.waitAcc / this.waitFor) : 0, 0) : null;
            const sid = bf ? bf.sid : this.d.schoolAt ? this.d.schoolAt(this.fx, this.fz) : null;
            const sp = sid ? FISH_BY_ID[sid] : undefined;
            if (sp && sp !== this.target) {
              const prog = this.waitFor > 0 ? this.waitAcc / this.waitFor : 0;
              this.target = sp;
              this.waitFor = waitSeconds(sp, this.d.hours(), this.profile.bait, this.d.rain(), () => this.waitRnd);
              this.waitAcc = prog * this.waitFor; // the time already waited is kept
            }
            this.waitAcc += dt * (near < 12 ? 1 : near < 45 ? 0.5 : 0);
          }
          this.hud.setHint('অপেক্ষা করুন… (K = সুতা গুটান)');
          if (this.waitAcc >= this.waitFor) { this.state = 'nibble'; this.t = 0; this.nibbleT = 0; }
        } else if (this.state === 'nibble') {
          dip += Math.sin(time * 18) * 0.03 * (Math.sin(time * 3) > 0 ? 1 : 0.2);
          this.nibbleT += dt;
          if (this.nibbleT > 0.55) { this.nibbleT = 0; this.ripple(this.fx, this.water, this.fz, 0.5); }
          this.d.baitFish?.(this.fx, this.baitY(), this.fz, 1, 1); // the fish has its mouth on the bait and nibbles
          this.hud.setHint('ফাতনা নড়ছে… এখনই টান দেবেন না');
          if (this.t > 1.2 + (this.waitFor % 1) * 1.4) {
            this.state = 'bite'; this.t = 0;
            this.profile.useBait(); this.chip();
            this.ripple(this.fx, this.water, this.fz, 1.1); this.sfx.bite();
            this.d.notify('🎣 মাছ টোপ গিলেছে — এখনই K!');
          }
        } else {
          dip -= Math.min(0.14, this.t * 0.5);
          this.d.baitFish?.(this.fx, this.baitY(), this.fz, 1, 2); // it swallowed the bait and pulls it down
          this.hud.setHint('🎣 এখনই K!', true);
          if (this.t > 1.3) { this.d.notify('দেরি হয়ে গেল, মাছ টোপ খেয়ে পালিয়েছে'); this.reelIn(); break; }
        }
        fl.set(this.fx, this.water + dip, this.fz);
        slackLine = this.state !== 'bite';
        break;
      }
      case 'fight': {
        const fs = this.fs!, fp = this.fp!, ci = this.catchInfo!;
        const R = RODS[this.profile.rod];
        const prevPhase = fs.phase;
        const res = fightStep(fs, fp, held, dt, Math.random);
        this.playerPos();
        // the fish: along the line from the angler towards the place it was hooked, swaying; dist m away
        let dx = this.fx - this.px, dz = this.fz - this.pz;
        const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
        const sway = Math.sin(time * (fs.phase === 'run' ? 3.2 : 1.1)) * Math.min(2.2, fs.dist * 0.22) * (fs.phase === 'run' ? 1 : 0.5);
        const fx = this.px + dx * fs.dist - dz * sway, fz = this.pz + dz * fs.dist + dx * sway;
        const dxm = fx - this.fishPos.x, dzm = fz - this.fishPos.z;
        if (dxm * dxm + dzm * dzm > 1e-4) this.fishHeading = Math.atan2(dxm, dzm);
        // leap out of the water when a strong fish starts a run
        if (fs.phase === 'run' && prevPhase === 'rest' && fp.strength > 0.4 && Math.random() < 0.55) { this.leap = 0.75; this.splash(fx, this.water, fz, 16, 1.5); this.sfx.splash(true); this.ripple(fx, this.water, fz, 1.2); }
        let y = this.water - 0.3 - Math.max(0, 0.3 - fs.stamina * 0.3);
        let pitch = 0;
        if (this.leap > 0) {
          this.leap -= dt;
          const k = 1 - Math.max(0, this.leap) / 0.75;
          y = this.water + Math.sin(k * Math.PI) * (0.5 + fp.strength * 0.7);
          pitch = -0.9 + k * 1.8;
          if (this.leap <= 0) { this.splash(fx, this.water, fz, 12, 1.2); this.sfx.splash(); this.ripple(fx, this.water, fz, 1); }
        } else if (fs.phase === 'run') { pitch = Math.sin(time * 14) * 0.15; if (Math.random() < dt * 3) this.ripple(fx, this.water, fz, 0.45); }
        this.fishPos.set(fx, y, fz);
        this.fish.position.copy(this.fishPos);
        this.fish.rotation.set(pitch, this.fishHeading, Math.sin(time * (fs.phase === 'run' ? 16 : 6)) * (fs.phase === 'run' ? 0.5 : 0.2));
        fl.set(fx, this.water + (this.leap > 0 ? 0 : -0.02), fz);
        this.fish.visible = y > this.water - 1.1;
        // sounds + HUD
        if (held) { this.tickT -= dt; if (this.tickT <= 0) { this.tickT = 0.09; this.sfx.tick(); } }
        let hint = '';
        let danger = false;
        if (fs.slack > 2.4 && !held) { hint = 'সুতা ঢিলা — গুটান, নইলে মাছ ছুটে যাবে!'; danger = true; }
        else if (fs.phase === 'run' && held && fs.tension > 0.68) { hint = 'মাছ জোরে ছুটছে — K ছাড়ুন!'; danger = true; }
        else if (fs.phase === 'run') hint = held ? 'মাছ ছুটছে…' : 'মাছ ছুটছে — সুতা ছেড়ে দিন';
        else hint = held ? 'গুটাচ্ছেন…' : 'মাছ থেমেছে — K চেপে গুটান!';
        this.hud.showFight({ tension: fs.tension, stamina: fs.stamina, dist: fs.dist, hint, danger });
        if (res === 'snapped') {
          this.sfx.snap(); this.d.notify(`💥 সুতা ছিঁড়ে গেল! ${ci.sp.bn} আর টোপ দুটোই গেল${ci.kg > R.maxKg ? ' (মাছটা ছিপের তুলনায় অনেক ভারী ছিল — ভালো ছিপ কিনুন)' : ' (টান বেশি হলে K ছাড়তে হয়)'}`);
          this.stop(); return;
        }
        if (res === 'lost') {
          this.d.notify(`${ci.sp.bn} ছুটে গেল${fs.dist > fs.maxDist ? ' — সুতা শেষ হয়ে গিয়েছিল' : ' — সুতা বেশিক্ষণ ঢিলা ছিল'}`);
          this.splash(fx, this.water, fz, 10, 1); this.sfx.splash();
          this.reelIn(); break;
        }
        if (res === 'landed') {
          this.hud.showFight(null); this.hud.setHint(null);
          this.state = 'land'; this.t = 0; this.fish.rotation.order = 'XYZ';
          this.from.set(this.fishPos.x, this.water, this.fishPos.z);
          this.fish.visible = true;
        }
        break;
      }
      case 'reel': {
        const k = Math.min(1, this.t / 0.8);
        fl.lerpVectors(this.from, this.tipW, k);
        this.fish.visible = false;
        if (k >= 1) this.stop();
        break;
      }
      case 'land': { // the fish leaps out of the water and flies to the bank, wriggling
        const k = Math.min(1, this.t / 1.1);
        const to = this.tipW;
        const x = this.from.x + (to.x - this.from.x) * k, z = this.from.z + (to.z - this.from.z) * k;
        const y = this.from.y + (to.y - 1.0 - this.from.y) * k + Math.sin(k * Math.PI) * 2.2;
        this.fish.position.set(x, y, z);
        this.fish.rotation.set(-Math.PI / 2 + Math.sin(time * 22) * 0.4, Math.atan2(to.x - this.from.x, to.z - this.from.z), Math.sin(time * 15) * 0.5);
        fl.set(x, y + 0.12 * this.fish.scale.x, z);
        if (k >= 1) this.finishLanding();
        break;
      }
    }
    if ((this.state as State) === 'off') return;
    if (this.state !== 'charge') this.line.visible = true;
    if (this.state === 'wait' || this.state === 'nibble' || this.state === 'bite' || this.state === 'cast') { this.hud.showFight(null); }
    // line: from the rod tip to the float, sagging in the middle (tight while a fish pulls)
    const tight = this.state === 'fight' ? Math.max(0, 1 - (this.fs?.tension ?? 0) * 1.6) : 0;
    const sag = this.state === 'bite' || this.state === 'land' ? 0.05 : slackLine ? 0.6 : 0.05 + tight * 0.5;
    const n = this.linePos.length / 3;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      this.linePos[i * 3] = this.tipW.x + (fl.x - this.tipW.x) * k;
      this.linePos[i * 3 + 1] = this.tipW.y + (fl.y - this.tipW.y) * k - Math.sin(k * Math.PI) * sag;
      this.linePos[i * 3 + 2] = this.tipW.z + (fl.z - this.tipW.z) * k;
    }
    (this.line.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.updateBait(time);
    this.animateRod(dt, time, held, o);
    this.chip();
    void LAND_DIST; void FISH_BY_ID;
  }

  /** The hands, the rod angle, the bend towards the fish and the turning reel. */
  private animateRod(dt: number, time: number, held: boolean, o: THREE.Vector3): void {
    const root = this.d.playerModelRoot, fs = this.fs;
    let elev = 0.65, yaw = 0, load = 0.04, spin = 0;
    switch (this.state) {
      case 'charge': elev = 0.7 + 1.5 * this.power; load = 0.2 * this.power; break; // back over the shoulder
      case 'cast': { const k = Math.min(1, this.t / this.castDur); elev = k < 0.3 ? 2.2 - (k / 0.3) * 1.85 : 0.35 + (k - 0.3) * 0.4; load = 0.4 * (1 - k); spin = -34 * (1 - k); break; }
      case 'nibble': load = 0.04 + Math.max(0, Math.sin(time * 18)) * 0.08; break;
      case 'bite': load = 0.4 + Math.sin(time * 20) * 0.15; elev = 0.55; break;
      case 'fight': {
        if (!fs) break;
        const run = fs.phase === 'run';
        // the fish jerks the tip; while it rests the angler "pumps": lifts the rod, then winds as he lowers it
        load = 0.2 + fs.tension * 0.85 + (run ? Math.sin(time * 13) * 0.12 + Math.sin(time * 31) * 0.05 : Math.sin(time * 6) * 0.03);
        elev = 0.85 + fs.tension * 0.25 + (held && !run ? Math.sin(time * 2.4) * 0.28 : 0);
        if (this.leap > 0) load *= 0.6;
        spin = run ? (held ? -7 : -26 * (0.5 + fs.stamina * 0.5)) : held ? 13 : 0;
        break;
      }
      case 'reel': spin = 18; load = 0.12; break;
      case 'land': elev = 1.3; load = 0.6 + Math.sin(time * 22) * 0.15; break;
    }
    // where the fish / float is, seen from the angler (root space): the rod points that way and bends to it
    const dx = this.float.position.x - this.tipW.x, dz = this.float.position.z - this.tipW.z;
    const c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y);
    this.pull.set(dx * c - dz * s, this.float.position.y - this.tipW.y, dx * s + dz * c);
    if (this.state === 'charge') this.pull.set(0, -1, 0.1);
    else if (this.state !== 'land' && this.state !== 'reel') {
      const rx = this.float.position.x - (root.position.x + o.x), rz = this.float.position.z - (root.position.z + o.z);
      yaw = Math.max(-0.8, Math.min(0.8, Math.atan2(rx * c - rz * s, rx * s + rz * c)));
    }
    const k = Math.min(1, (this.state === 'cast' ? 25 : 9) * dt);
    this.elev += (elev - this.elev) * k;
    this.rodYaw += (yaw - this.rodYaw) * Math.min(1, 6 * dt);
    this.grip.set(0.08, 1.11 + (this.state === 'fight' ? 0.04 : 0), 0.23);
    this.rod.place(this.grip, this.elev, this.rodYaw);
    this.rod.spin(spin, dt);
    this.rod.bend(this.pull, load, dt);
    this.d.holdRod(this.grip, this.rod.knob(this.knob));
    // the drag clicks while the fish takes line
    if (this.state === 'fight' && spin < 0) { this.dragT -= dt; if (this.dragT <= 0) { this.dragT = 1.6 / -spin; this.sfx.tick(); } }
  }

  dispose(): void { this.hud.dispose(); this.rod.dispose(); }
}
