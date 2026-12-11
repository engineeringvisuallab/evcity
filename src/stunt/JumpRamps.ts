// CONCRETE JUMP RAMPS (Roktim 2026-12-11: "kisi important jaigai urar jonno aktu Concrete sloop kore dibe jeno ura jai"):
// solid concrete wedges on flat, open pavement so a car that drives up at speed leaves the ground (and the reels slow-motion shot starts).
// The mesh sits under world.root in ABSOLUTE world coordinates (like ParkingLots); the Rapier collider (a convex wedge) only exists near the
// car / player (5 Hz check, floating-origin LOCAL coordinates, like SignPhysics). To add a ramp, add a line to RAMP_SITES.
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import type { FloatingOrigin } from '../world/FloatingOrigin';
import { AIRPORT_POS, SEA_AIRPORT_POS } from '../airport/AirportSite';

export interface RampSite {
  name: string;
  /** World position of the FOOT of the ramp (where it starts to rise), on the ground. */
  x: number;
  z: number;
  /** Direction of travel up the ramp: world yaw, the car drives along (sin yaw, cos yaw). 0 = +Z (south), PI/2 = +X (east). */
  yaw: number;
  /** Width, length (along the slope) and height of the lip (m). */
  w?: number;
  len?: number;
  h?: number;
}

const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;
/** Runway of both airports runs along world X (1400 m long, 45 m wide); local x = world x (old airport) / -world x (sea airport). */
const RWY_RUN = 330; // a ramp this far (m) from the runway centre leaves ~370 m of run-up from the near end
export const RAMP_SITES: readonly RampSite[] = [
  { name: 'পুরনো বিমানবন্দর — রানওয়ে র‍্যাম্প (পূর্বমুখী)', x: AIRPORT_POS.cx - RWY_RUN, z: AIRPORT_POS.cz - 9, yaw: EAST },
  { name: 'পুরনো বিমানবন্দর — রানওয়ে র‍্যাম্প (পশ্চিমমুখী)', x: AIRPORT_POS.cx + RWY_RUN, z: AIRPORT_POS.cz + 9, yaw: WEST },
  { name: 'সী-এয়ারপোর্ট — রানওয়ে র‍্যাম্প (পূর্বমুখী)', x: SEA_AIRPORT_POS.cx - RWY_RUN, z: SEA_AIRPORT_POS.cz - 9, yaw: EAST },
  { name: 'সী-এয়ারপোর্ট — রানওয়ে র‍্যাম্প (পশ্চিমমুখী)', x: SEA_AIRPORT_POS.cx + RWY_RUN, z: SEA_AIRPORT_POS.cz + 9, yaw: WEST },
];

const DEF = { w: 8, len: 20, h: 3.4 };
/** The collider is made when the car / player is this close (m) and removed when farther than `REMOVE`. */
const CREATE = 350;
const REMOVE = 450;

interface Built {
  site: RampSite;
  y0: number;
  body: RAPIER.RigidBody | null;
}

export interface JumpRampDeps {
  root: THREE.Object3D; // world.root: children use ABSOLUTE world coordinates
  terrain: { heightAt(x: number, z: number): number };
  physics: PhysicsWorld;
  origin: FloatingOrigin;
}

export class JumpRamps {
  private group = new THREE.Group();
  private owned: { dispose(): void }[] = [];
  private ramps: Built[] = [];
  private timer = 1;

  constructor(private d: JumpRampDeps) {
    this.group.name = 'JumpRamps';
    const concrete = new THREE.MeshLambertMaterial({ color: 0x9c9fa3 });
    const side = new THREE.MeshLambertMaterial({ color: 0x7d8085 });
    const white = new THREE.MeshLambertMaterial({ color: 0xf1f1ea, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const yellow = new THREE.MeshLambertMaterial({ color: 0xf2c200, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.owned.push(concrete, side, white, yellow);
    for (const site of RAMP_SITES) {
      const w = site.w ?? DEF.w, L = site.len ?? DEF.len, H = site.h ?? DEF.h;
      // lowest ground under the footprint: the wedge stands on that level, so no gap under it on uneven ground
      let lo = Infinity;
      for (const [a, b] of [[-w / 2, 0], [w / 2, 0], [-w / 2, L], [w / 2, L], [0, L / 2]]) {
        const sx = Math.sin(site.yaw), cz = Math.cos(site.yaw);
        const wx = site.x + sx * b + cz * a, wz = site.z + cz * b - sx * a;
        lo = Math.min(lo, d.terrain.heightAt(wx, wz));
      }
      const y0 = d.terrain.heightAt(site.x, site.z);
      const yb = Math.min(lo, y0) - 0.3 - y0; // base plane, relative to the foot
      const g = new THREE.Group();
      g.position.set(site.x, y0, site.z);
      g.rotation.y = site.yaw;
      // wedge: local x = across (right = -x when facing +z), z = up the slope, y = up. Top rises 0 -> H (the foot sits 2 cm below the ground: no kerb to hit).
      const hw = w / 2;
      const P = [
        [-hw, yb, 0], [hw, yb, 0], [hw, yb, L], [-hw, yb, L], // 0..3 bottom
        [-hw, -0.02, 0], [hw, -0.02, 0], [hw, H, L], [-hw, H, L], // 4..7 top (4,5 at the foot, 6,7 at the lip)
      ];
      const quad = (a: number, b: number, c: number, e: number): number[] => [...P[a], ...P[b], ...P[c], ...P[a], ...P[c], ...P[e]];
      const top = quad(4, 7, 6, 5);
      const sides = [...quad(0, 4, 5, 1), /* foot face */ ...quad(1, 5, 6, 2), ...quad(3, 7, 4, 0), ...quad(2, 6, 7, 3) /* lip face */];
      const mk = (pos: number[], mat: THREE.Material): void => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, mat);
        m.castShadow = true;
        m.receiveShadow = true;
        g.add(m);
        this.owned.push(geo);
      };
      mk(top, concrete);
      mk(sides, side);
      // paint on the slope: two white edge lines and a yellow band just before the lip (the surface is a plane, so a thin box on it follows the slope)
      const ang = Math.atan2(H + 0.02, L);
      const slopeLen = Math.hypot(L, H + 0.02);
      const strip = (cx: number, t0: number, t1: number, width: number, mat: THREE.Material): void => {
        const len = (t1 - t0) * slopeLen;
        const geo = new THREE.BoxGeometry(width, 0.03, len);
        const m = new THREE.Mesh(geo, mat);
        const tm = (t0 + t1) / 2;
        m.position.set(cx, -0.02 + (H + 0.02) * tm + 0.03, L * tm);
        m.rotation.x = -ang;
        g.add(m);
        this.owned.push(geo);
      };
      strip(-hw + 0.45, 0.02, 0.98, 0.25, white);
      strip(hw - 0.45, 0.02, 0.98, 0.25, white);
      strip(0, 0.9, 0.97, w - 1.4, yellow);
      this.group.add(g);
      this.ramps.push({ site, y0, body: null });
    }
    d.root.add(this.group);
  }

  /** Every frame with the WORLD position of the car (or the player on foot); the colliders are made / removed at 5 Hz. */
  update(dt: number, px: number, pz: number): void {
    this.timer += dt;
    if (this.timer < 0.2) return;
    this.timer = 0;
    for (const r of this.ramps) {
      const dist = Math.hypot(px - r.site.x, pz - r.site.z);
      if (!r.body && dist <= CREATE) this.create(r);
      else if (r.body && dist > REMOVE) this.remove(r);
    }
  }

  private create(r: Built): void {
    const R = this.d.physics.RAPIER;
    const world = this.d.physics.world;
    const s = r.site;
    const w = s.w ?? DEF.w, L = s.len ?? DEF.len, H = s.h ?? DEF.h;
    const hw = w / 2;
    const yb = -0.8; // the collider base: a little below the foot (the visual base follows the ground, the car never sees it)
    const body = world.createRigidBody(
      R.RigidBodyDesc.fixed()
        .setTranslation(s.x - this.d.origin.origin.x, r.y0, s.z - this.d.origin.origin.z)
        .setRotation({ x: 0, y: Math.sin(s.yaw / 2), z: 0, w: Math.cos(s.yaw / 2) }),
    );
    const pts = new Float32Array([
      -hw, yb, 0, hw, yb, 0, hw, yb, L, -hw, yb, L,
      -hw, 0, 0, hw, 0, 0, hw, H, L, -hw, H, L,
    ]);
    const desc = R.ColliderDesc.convexHull(pts);
    if (desc) world.createCollider(desc.setFriction(1.0), body);
    r.body = body;
  }

  private remove(r: Built): void {
    if (!r.body) return;
    this.d.physics.world.removeRigidBody(r.body);
    r.body = null;
  }

  dispose(): void {
    for (const r of this.ramps) this.remove(r);
    this.d.root.remove(this.group);
    for (const o of this.owned) o.dispose();
  }
}
