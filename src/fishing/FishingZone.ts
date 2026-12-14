// FISHING ZONE on the south coast: a fishing bridge (long walk out to sea with a cross arm), people fishing, food stalls with benches.
// Self-contained: its people are not PeopleManager people (no guns, no police). The player can punch / kick a fisherman; he asks why, and hits back.
import * as THREE from 'three';
import { PersonModel, randomAppearance } from '../people/PersonModel';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import { speakBangla } from '../audio/speakBangla';
import { SITE } from './site';
import { RodModel } from '../hunting/RodModel';

export interface FishingDeps {
  root: THREE.Object3D; // world.root (absolute world coordinates)
  physics: PhysicsWorld;
  origin: () => { x: number; z: number };
  heightAt: (x: number, z: number) => number;
  player: (out: THREE.Vector3) => THREE.Vector3;
  playerModel: () => THREE.Object3D;
  pressed: (code: string) => boolean;
  toast: (t: string, ms?: number) => void;
  parent: HTMLElement;
}
interface Man {
  m: PersonModel; x: number; y: number; z: number; yaw: number; hp: number; down: number; hitBack: number; lunge: number; kick: boolean;
  /** FISHING: wait -> bite (the float dips) -> fight (the rod bends, the reel turns) -> haul (the fish flies into the bucket) -> wait. */
  rod: RodModel; line: THREE.Line; home: THREE.Vector3; dur: number; elev: number;
  phase: 0 | 1 | 2 | 3; t: number; lean: number; bob: THREE.Mesh; fish: THREE.Mesh; water: THREE.Vector3; bucket: THREE.Vector3;
}
const GRIP = new THREE.Vector3(0.08, 1.11, 0.23);
const FISH_COLORS = [0xc9d3da, 0xd8b56a, 0x8fa7b3, 0xb5651d];

const COMPLAINTS = ['ভাই, আমি আপনার কী করছি? মারেন কেন?', 'আরে ভাই! মাছ ধরতেছি, মারেন কেন?', 'আমি গরিব মানুষ ভাই, আমাকে মারবেন না।'];
const STALLS: [number, number, string, number][] = [
  [-22, SITE.cross - 2.4, 'চা স্টল', 0xd62828], [22, SITE.cross - 2.4, 'ঝালমুড়ি', 0xf4a100],
  [-48, SITE.cross - 2.4, 'মাছ ভাজা', 0x1d70b8], [48, SITE.cross - 2.4, 'ডাব', 0x2a9d4b],
];

export class FishingZone {
  private group = new THREE.Group();
  private men: Man[] = [];
  private sitters: PersonModel[] = [];
  private people = new THREE.Group();
  private body: import('@dimforge/rapier3d-compat').RigidBody | null = null;
  private boxes = new Map<number, THREE.Matrix4[]>();
  private solids: { p: THREE.Vector3; q: THREE.Quaternion; h: THREE.Vector3 }[] = [];
  private profile: number[] = [];
  private bar = document.createElement('div');
  private tmp = new THREE.Vector3();
  private knob = new THREE.Vector3();
  private pull = new THREE.Vector3();
  private tip = new THREE.Vector3();
  private clock = 0;
  private lunge = 0;
  private cool = 0;
  private want: 'KeyJ' | 'KeyK' | null = null;

  constructor(private d: FishingDeps) {
    // the walk follows the ground down the slope, then stays flat over the sea
    let h = d.heightAt(SITE.x, SITE.z0) + 0.2;
    for (let z = SITE.z0; z <= SITE.tip + 4; z += 4) {
      h = Math.max(d.heightAt(SITE.x, z) + 0.2, h - 0.8, SITE.seaDeck);
      this.profile.push(h);
    }
    this.build();
    d.root.add(this.group, this.people);
    this.bar.style.cssText = 'position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:41;display:none;gap:10px';
    for (const [text, code] of [['👊 ঘুষি (J)', 'KeyJ'], ['🦵 লাথি (K)', 'KeyK']] as const) {
      const b = document.createElement('button');
      b.textContent = text;
      b.style.cssText = 'padding:10px 18px;border-radius:12px;border:2px solid #ffd21f;background:rgba(0,0,0,.7);color:#fff;font:700 16px sans-serif';
      b.onpointerdown = (e) => { e.stopPropagation(); this.want = code; };
      this.bar.append(b);
    }
    d.parent.append(this.bar);
  }

  private deck(z: number): number {
    const f = Math.min(this.profile.length - 1.001, Math.max(0, (z - SITE.z0) / 4));
    const i = Math.floor(f);
    return this.profile[i] + (this.profile[i + 1] - this.profile[i]) * (f - i);
  }

  private box(color: number, x: number, y: number, z: number, w: number, h: number, dp: number, solid = false, pitch = 0): void {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitch);
    const p = new THREE.Vector3(x, y, z);
    let list = this.boxes.get(color);
    if (!list) this.boxes.set(color, (list = []));
    list.push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(w, h, dp)));
    if (solid) this.solids.push({ p, q, h: new THREE.Vector3(w / 2, h / 2, dp / 2) });
  }

  private build(): void {
    const { x, z0, tip, cross, west, east, half } = SITE;
    const WOOD = 0x9a6b3f, WOOD2 = 0x855a34, RAIL = 0xf1ede2, PILE = 0x5a4a3a, sea = SITE.seaDeck;
    // stem
    for (let z = z0; z < tip; z += 4) {
      const a = this.deck(z), b = this.deck(z + 4), y = (a + b) / 2, pitch = -Math.atan2(b - a, 4), len = Math.hypot(4, b - a) + 0.05;
      this.box((z / 4) % 2 ? WOOD : WOOD2, x, y - 0.2, z + 2, half * 2, 0.4, len, true, pitch);
      const open = z + 4 > cross - half && z < cross + half; // the cross arm opens here
      for (const s of [-1, 1]) {
        if (!open) { this.box(RAIL, x + s * half, y + 1, z + 2, 0.14, 0.14, len, false, pitch); this.box(RAIL, x + s * half, y + 0.55, z + 2, 0.06, 0.08, len, false, pitch); this.solids.push({ p: new THREE.Vector3(x + s * half, y + 0.6, z + 2), q: new THREE.Quaternion(), h: new THREE.Vector3(0.1, 0.7, 2) }); }
        if (!open) this.box(RAIL, x + s * half, y + 0.5, z + 2, 0.14, 1, 0.14);
        if (z % 12 < 4) this.box(PILE, x + s * (half - 0.6), y - 9, z + 2, 0.7, 18, 0.7);
      }
      if (z % 24 < 4) { this.box(0x333a40, x - half + 0.3, y + 2.2, z + 2, 0.14, 4.4, 0.14); this.box(0xffe9a8, x - half + 0.3, y + 4.5, z + 2, 0.45, 0.35, 0.45); }
    }
    // cross arms
    for (const [from, to] of [[x - west, x - half], [x + half, x + east]]) {
      for (let a = from; a < to - 0.1; a += 4) {
        const w = Math.min(4, to - a), cx = a + w / 2;
        this.box(Math.round(a / 4) % 2 ? WOOD : WOOD2, cx, sea - 0.2, cross, w, 0.4, half * 2, true);
        for (const s of [-1, 1]) {
          this.box(RAIL, cx, sea + 1, cross + s * half, w, 0.14, 0.14); this.box(RAIL, cx, sea + 0.55, cross + s * half, w, 0.08, 0.06);
          this.box(RAIL, cx, sea + 0.5, cross + s * half, 0.14, 1, 0.14);
          this.solids.push({ p: new THREE.Vector3(cx, sea + 0.6, cross + s * half), q: new THREE.Quaternion(), h: new THREE.Vector3(w / 2, 0.7, 0.1) });
          if (Math.round((a - from) / 4) % 3 === 0) this.box(PILE, cx, sea - 9, cross + s * (half - 0.6), 0.7, 18, 0.7);
        }
      }
    }
    // closed ends
    for (const ex of [x - west, x + east]) { this.box(RAIL, ex, sea + 1, cross, 0.14, 0.14, half * 2); this.solids.push({ p: new THREE.Vector3(ex, sea + 0.6, cross), q: new THREE.Quaternion(), h: new THREE.Vector3(0.1, 0.7, half) }); }
    this.box(RAIL, x, sea + 1, tip, half * 2, 0.14, 0.14); this.solids.push({ p: new THREE.Vector3(x, sea + 0.6, tip), q: new THREE.Quaternion(), h: new THREE.Vector3(half, 0.7, 0.1) });
    // stalls: counter, striped roof, two benches in front
    for (const [ox, z, name, color] of STALLS) {
      const cx = x + ox;
      this.box(WOOD2, cx, sea + 0.55, z, 3.2, 1.1, 0.8, true);
      for (const s of [-1.55, 1.55]) this.box(RAIL, cx + s, sea + 1.3, z - 0.5, 0.1, 2.6, 0.1);
      for (let k = 0; k < 7; k++) this.box(k % 2 ? 0xffffff : color, cx - 1.5 + k * 0.5, sea + 2.75, z, 0.5, 0.12, 2.2);
      for (let k = 0; k < 4; k++) this.box([0xd9d9d9, 0xc0392b, 0xe0a526, 0x3a9d4b][k], cx - 1 + k * 0.65, sea + 1.25, z, 0.3, 0.3, 0.3);
      for (const bx of [-1.2, 1.2]) this.box(WOOD, cx + bx, sea + 0.42, z + 2.1, 1.8, 0.1, 0.45);
      this.group.add(this.sign(name, color, cx, sea + 3.2, z));
    }
    const unit = new THREE.BoxGeometry(1, 1, 1);
    for (const [color, list] of this.boxes) {
      const mesh = new THREE.InstancedMesh(unit, new THREE.MeshLambertMaterial({ color }), list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.computeBoundingSphere();
      this.group.add(mesh);
    }
  }

  private sign(text: string, color: number, x: number, y: number, z: number): THREE.Object3D {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = `#${color.toString(16).padStart(6, '0')}`; g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#fff'; g.font = '700 38px "Noto Sans Bengali", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 34);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
    m.position.set(x, y, z + 1.12);
    return m;
  }

  private person(x: number, y: number, z: number, yaw: number): PersonModel {
    const m = new PersonModel(randomAppearance(Math.random));
    m.root.position.set(x, y, z);
    m.root.rotation.y = yaw;
    this.people.add(m.root);
    return m;
  }

  /** People exist only while the player is in the area. */
  private populate(): void {
    const { x, cross, half, tip, seaDeck: sea } = SITE;
    const fisher = (px: number, pz: number, dx: number, dz: number): void => {
      const y = this.deck(pz), yaw = Math.atan2(dx, dz);
      const man: Partial<Man> = { m: this.person(px, y, pz, yaw), x: px, y, z: pz, yaw, hp: 6, down: 0, hitBack: 0, lunge: 0, kick: false, phase: 0, t: 2 + Math.random() * 12, lean: 0 };
      // the rod in his hands, and the line from its tip to the float
      const water = new THREE.Vector3(px + dx * 4.6, 0.1, pz + dz * 4.6);
      const rod = new RodModel();
      rod.setLength(2.8);
      man.m!.root.add(rod.root);
      const lg = new THREE.BufferGeometry();
      lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0x222222 }));
      line.frustumCulled = false;
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff5a1f }));
      bob.position.copy(water);
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.35, 8), new THREE.MeshLambertMaterial({ color: 0x2456a6 }));
      bucket.position.set(px + dz * 0.6, y + 0.18, pz - dx * 0.6);
      const fish = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshLambertMaterial({ color: FISH_COLORS[Math.floor(Math.random() * FISH_COLORS.length)] }));
      fish.scale.set(0.8, 0.8, 2.4);
      fish.visible = false;
      man.rod = rod; man.line = line; man.home = water.clone(); man.dur = 1; man.elev = 0.6;
      man.bob = bob; man.fish = fish; man.water = water; man.bucket = new THREE.Vector3(bucket.position.x, y + 0.5, bucket.position.z);
      this.men.push(man as Man);
      this.people.add(bob, bucket, fish, line);
    };
    for (const ox of [-100, -82, -66, -36, -10, 12, 34, 62, 80]) fisher(x + ox, cross + half - 0.7, 0, 1);
    for (const ox of [-92, -58, -34, 36, 70]) fisher(x + ox, cross - half + 0.7, 0, -1);
    for (const z of [2935, 2968, 3000]) { fisher(x - half + 0.7, z, -1, 0); fisher(x + half - 0.7, z + 9, 1, 0); }
    for (const z of [3062, 3080]) fisher(x + (z % 4 ? 1 : -1) * (half - 0.7), z, z % 4 ? 1 : -1, 0);
    fisher(x, tip - 0.8, 0, 1);
    for (const [ox, z] of STALLS) {
      this.person(x + ox, sea, z - 0.9, 0); // the seller
      for (const bx of [-1.6, 0.9]) {
        const m = this.person(x + ox + bx, sea + 0.52, z + 2.1, Math.PI);
        m.setSeated(true);
        this.sitters.push(m);
      }
    }
  }

  private clearPeople(): void {
    for (const m of this.men) m.rod.dispose(); // the rods hang on the people's roots
    this.people.traverse((o) => { if (o instanceof THREE.Line || (o instanceof THREE.Mesh && o.parent === this.people)) o.geometry.dispose(); });
    this.people.clear();
    this.men = []; this.sitters = [];
  }

  /** Colliders only while near (the body follows the floating origin). */
  private solid(near: boolean): void {
    const { world, RAPIER: R } = this.d.physics;
    if (!near) { if (this.body) world.removeRigidBody(this.body); this.body = null; return; }
    if (!this.body) {
      this.body = world.createRigidBody(R.RigidBodyDesc.fixed());
      for (const s of this.solids) world.createCollider(R.ColliderDesc.cuboid(s.h.x, s.h.y, s.h.z).setTranslation(s.p.x, s.p.y, s.p.z).setRotation(s.q), this.body);
    }
    const o = this.d.origin();
    const t = this.body.translation();
    if (t.x !== -o.x || t.z !== -o.z) this.body.setTranslation({ x: -o.x, y: 0, z: -o.z }, false);
  }

  update(dt: number): void {
    const p = this.d.player(this.tmp);
    const dist = Math.hypot(p.x - SITE.x, p.z - (SITE.z0 + SITE.tip) / 2);
    this.solid(dist < 600);
    if (dist < 450 && !this.men.length) this.populate();
    else if (dist > 560 && this.men.length) this.clearPeople();
    this.group.visible = this.people.visible = dist < 1800;
    this.cool -= dt;
    this.clock += dt;
    if (this.lunge > 0) { this.lunge -= dt; this.d.playerModel().rotation.x = this.lunge > 0 ? 0.35 : 0; }
    let near: Man | null = null, nd = 2;
    for (const m of this.men) {
      const d = Math.hypot(m.x - p.x, m.z - p.z);
      if (d < 150) m.m.update(dt, 0, 'idle');
      if (m.down > 0) { this.putDown(m); m.down -= dt; if (m.down <= 0) { m.m.setDead(false); m.hp = 6; m.phase = 0; m.t = 3 + Math.random() * 8; } continue; }
      if (d < nd && Math.abs(p.y - m.y) < 2.5) { nd = d; near = m; }
      // he hits back
      if (m.hitBack > 0 && (m.hitBack -= dt) <= 0 && d < 2.2) {
        m.lunge = 0.3;
        this.d.toast(m.kick ? '🦵 সে আপনাকে লাথি মারলো!' : '👊 সে আপনাকে ঘুষি মারলো!', 1800);
      }
      m.lunge = Math.max(0, m.lunge - dt);
      if (m.hp >= 6 && d < 150) this.fishing(m, dt);
      else { m.lean = 0; m.phase = 0; this.putDown(m); }
      m.m.root.rotation.x = m.lunge > 0 ? 0.35 : m.lean;
      m.m.root.rotation.y = d < 2.5 && m.hp < 6 ? Math.atan2(p.x - m.x, p.z - m.z) : m.yaw;
      if (m.hp >= 6 && d < 90) this.holdRod(m, dt);
      else this.putDown(m);
    }
    this.bar.style.display = near ? 'flex' : 'none';
    const code = this.want ?? (this.d.pressed('KeyJ') ? 'KeyJ' : this.d.pressed('KeyK') ? 'KeyK' : null);
    this.want = null;
    if (!near || !code || this.cool > 0) return;
    this.cool = 0.6;
    this.lunge = 0.25;
    this.hurt(near, code === 'KeyK' ? 2 : 1);
  }

  /** One blow on a fisherman: he falls when his strength is gone, otherwise he complains and hits back. */
  private hurt(near: Man, power: number): void {
    near.hp -= power;
    if (near.hp <= 0) {
      near.down = 10; near.hitBack = 0;
      near.m.root.rotation.x = 0;
      near.m.setDead(true);
      this.d.toast('সে পড়ে গেছে।', 1800);
      return;
    }
    near.kick = Math.random() < 0.4;
    near.hitBack = 1.2;
    const line = COMPLAINTS[Math.floor(Math.random() * COMPLAINTS.length)];
    this.d.toast(`🗣 ${line}`, 3500);
    speakBangla(line);
  }

  /** Mouse melee (CombatSystem): ghusi power 1, lathi power 3, on the nearest fisherman in front. World x, z, direction x, z. */
  melee(x: number, z: number, dx: number, dz: number, reach: number, power: number): boolean {
    let best: Man | null = null, bd = reach;
    for (const m of this.men) {
      if (m.down > 0) continue;
      const mx = m.x - x, mz = m.z - z, d = Math.hypot(mx, mz);
      if (d > bd) continue;
      if (d > 0.7 && (mx * dx + mz * dz) / d < 0.35) continue;
      best = m; bd = d;
    }
    if (!best) return false;
    this.hurt(best, power);
    return true;
  }

  /** The rod goes away while he is down or fighting the player. */
  private putDown(m: Man): void {
    m.fish.visible = false;
    if (!m.rod.root.visible) return;
    m.rod.root.visible = m.line.visible = m.bob.visible = false;
    m.m.releaseRod();
  }

  /** A fisherman catches a fish every so often: the float dips, the fish pulls left and right while he reels, then it flies into the bucket. */
  private fishing(m: Man, dt: number): void {
    m.t -= dt;
    if (m.phase === 0) {
      m.lean = 0;
      m.bob.position.copy(m.home);
      if (m.t <= 0) { m.phase = 1; m.t = 1.1; }
    } else if (m.phase === 1) {
      m.bob.position.y = 0.1 - 0.1 * Math.abs(Math.sin(m.t * 14));
      m.lean = -0.05;
      if (m.t <= 0) { m.phase = 2; m.t = m.dur = 4 + Math.random() * 4; }
    } else if (m.phase === 2) {
      // the fish darts about and comes closer
      const u = 1 - Math.max(0, m.t) / m.dur, side = Math.sin(m.t * 2.6) * 1.6 * (1 - u * 0.6);
      const dx = Math.sin(m.yaw), dz = Math.cos(m.yaw);
      m.bob.position.set(m.home.x - dx * u * 2 + dz * side, 0.08 + Math.abs(Math.sin(m.t * 11)) * 0.12, m.home.z - dz * u * 2 - dx * side);
      m.lean = -0.14;
      if (m.t <= 0) {
        m.phase = 3; m.t = 0.9;
        m.water.copy(m.bob.position);
        m.fish.visible = true;
      }
    } else {
      const u = 1 - Math.max(0, m.t) / 0.9;
      m.lean = -0.22 * Math.sin(Math.min(1, u) * Math.PI);
      m.fish.position.lerpVectors(m.water, m.bucket, u);
      m.fish.position.y += 1.4 * Math.sin(u * Math.PI);
      m.fish.rotation.set(0, Math.atan2(m.bucket.x - m.water.x, m.bucket.z - m.water.z), u * 6);
      m.bob.position.copy(m.fish.position);
      if (m.t <= 0) { m.phase = 0; m.t = 6 + Math.random() * 12; m.fish.visible = false; m.bob.position.copy(m.home); }
    }
  }

  /** Both hands on the rod; it bends to the float / fish and the reel turns. */
  private holdRod(m: Man, dt: number): void {
    m.rod.root.visible = m.line.visible = m.bob.visible = true;
    const t = this.clock + m.x;
    let elev = 0.55, load = 0.05, spin = 0;
    if (m.phase === 1) load = 0.1 + Math.max(0, Math.sin(t * 16)) * 0.15;
    else if (m.phase === 2) {
      const run = Math.sin(t * 1.9) > 0.2; // pulls, then rests while he winds
      load = run ? 0.9 + Math.sin(t * 13) * 0.15 : 0.55;
      elev = 0.95 + (run ? 0 : Math.sin(t * 2.4) * 0.25);
      spin = run ? -20 : 12;
    } else if (m.phase === 3) { elev = 1.3; load = 0.6; spin = 14; }
    m.elev += (elev - m.elev) * Math.min(1, 8 * dt);
    // the float, seen from the man (root space)
    const rx = m.bob.position.x - m.x, rz = m.bob.position.z - m.z, c = Math.cos(m.yaw), s = Math.sin(m.yaw);
    const lx = rx * c - rz * s, lz = rx * s + rz * c;
    m.rod.place(GRIP, m.elev, Math.max(-0.7, Math.min(0.7, Math.atan2(lx, lz))));
    m.rod.spin(spin, dt);
    m.m.holdRod(GRIP, m.rod.knob(this.knob));
    m.rod.tip(this.tip);
    m.rod.root.parent!.parent!.parent!.worldToLocal(this.tip); // scene -> the zone's absolute coordinates
    const tx = m.bob.position.x - this.tip.x, tz = m.bob.position.z - this.tip.z;
    this.pull.set(tx * c - tz * s, m.bob.position.y - this.tip.y, tx * s + tz * c);
    m.rod.bend(this.pull, load, dt);
    const pos = m.line.geometry.attributes.position as THREE.BufferAttribute;
    pos.setXYZ(0, this.tip.x, this.tip.y, this.tip.z);
    pos.setXYZ(1, m.bob.position.x, m.bob.position.y, m.bob.position.z);
    pos.needsUpdate = true;
  }
}
