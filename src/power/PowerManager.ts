// POWER LINES, STEP P2: the transmission lines in the world (towers + cables), from the planned routes (PowerRoutesData.ts, made by scripts/power-route-check.ts).
// PERFORMANCE (PERFORMANCE_RULES.md): towers = ONE persistent InstancedMesh per tower kind + height, but only the towers within Q.powerDist of the player are in its instance list (the rest are not drawn);
// a span's cable mesh is built when the span comes within Q.powerDist and thrown away (geometry disposed) when it leaves (+ 100 m so it does not flicker); a tower's Rapier body (solid legs) exists only
// within 350 m. Checked every 0.4 s, no allocation per frame, no lights, no shadows, no textures.
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import type { FloatingOrigin } from '../world/FloatingOrigin';
import { Q } from '../core/Quality';
import { POWER_LINES, type TowerRow } from './PowerRoutesData';
import { POLE_LINES } from './PoleLinesData';
import { attach, baseHalf, catenary, distToSegment, isStrain, roundH, shapeOf, type Shape } from './PowerCables';
import { cableGeometry, latticeGeometry, poleGeometry, TWIN_GAP } from './PowerMesh';
import type { Kv } from './PowerNetwork';

export interface PowerDeps {
  root: THREE.Object3D;          // world.root: children use ABSOLUTE world coordinates
  physics: PhysicsWorld;
  origin: FloatingOrigin;
  /** World position of whatever the player is (on foot, in a vehicle, flying). */
  playerWorld: (out: THREE.Vector3) => THREE.Vector3;
}

interface TowerRec { x: number; z: number; y: number; h: number; yaw: number; kv: Kv; type: string; shape: Shape; key: string; on: boolean; body: RAPIER.RigidBody | null }
interface SpanRec { a: TowerRec; b: TowerRec; kv: Kv; mesh: THREE.Mesh | null }
interface Group { list: TowerRec[]; mesh: THREE.InstancedMesh | null; kv: Kv; shape: Shape; type: string; h: number }

const COLLIDER_R = 350, HYST = 100;
/** every line the game draws: the transmission lines first (a tee-off refers to its index), then the 11 kV pole lines (STEP P4c) */
const ALL_LINES: { id: string; kv: Kv; tee: { line: string; tower: number } | null; towers: TowerRow[] }[] = [...POWER_LINES, ...POLE_LINES.map((l) => ({ id: l.id, kv: l.kv as Kv, tee: null, towers: l.poles }))];

export class PowerManager {
  readonly group = new THREE.Group();
  private towers: TowerRec[] = [];
  private spans: SpanRec[] = [];
  private groups = new Map<string, Group>();
  private towerMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.4 });
  private cableMat = new THREE.MeshBasicMaterial({ color: 0x2a2e35, side: THREE.DoubleSide });
  private p = new THREE.Vector3();
  private o3 = new THREE.Object3D();
  private acc = 99;

  constructor(private d: PowerDeps) {
    this.group.name = 'PowerLines';
    const byLine: TowerRec[][] = [];
    for (const L of ALL_LINES) {
      const recs: TowerRec[] = [];
      L.towers.forEach(([x, z, y, h, type, yaw], i) => {
        if (i === 0 && L.tee) { recs.push(byLine[POWER_LINES.findIndex((q) => q.id === L.tee!.line)][L.tee.tower]); return; } // a tee-off starts at a tower of another line: the same tower
        const hh = roundH(h), shape = shapeOf(L.kv, type);
        const r: TowerRec = { x, z, y, h: hh, yaw, kv: L.kv, type, shape, key: `${shape}${L.kv}${isStrain(type) ? 's' : 't'}${hh}`, on: false, body: null };
        recs.push(r); this.towers.push(r);
        let g = this.groups.get(r.key);
        if (!g) { g = { list: [], mesh: null, kv: L.kv, shape, type, h: hh }; this.groups.set(r.key, g); }
        g.list.push(r);
      });
      byLine.push(recs);
      for (let i = 0; i + 1 < recs.length; i++) this.spans.push({ a: recs[i], b: recs[i + 1], kv: L.kv, mesh: null });
    }
    d.root.add(this.group);
  }

  /** Once per rendered frame. */
  update(dt: number): void {
    this.acc += dt;
    if (this.acc < 0.4) return;
    this.acc = 0;
    this.d.playerWorld(this.p);
    this.refresh(this.p.x, this.p.z);
  }

  private refresh(px: number, pz: number): void {
    const R = Q.powerDist, RP = Q.polePowerDist;
    // towers: the instance list of every kind = the towers within R (+ HYST for the ones already drawn)
    for (const g of this.groups.values()) {
      let n = 0;
      const Rg = g.kv === 11 ? RP : R; // the small 11 kV poles are drawn only near
      for (const t of g.list) {
        const dd = Math.hypot(t.x - px, t.z - pz);
        t.on = dd < (t.on ? Rg + HYST : Rg);
        if (!t.on) continue;
        if (!g.mesh) {
          const geo = g.shape === 'pole' ? poleGeometry(g.kv, g.h, g.kv === 11 && isStrain(g.type)) : latticeGeometry(g.kv, g.type, g.h);
          g.mesh = new THREE.InstancedMesh(geo, this.towerMat, g.list.length);
          g.mesh.frustumCulled = false; // the instance list changes: no stale bounding sphere
          this.group.add(g.mesh);
        }
        this.o3.position.set(t.x, t.y, t.z); this.o3.rotation.set(0, Math.PI / 2 - t.yaw, 0); this.o3.updateMatrix();
        g.mesh.setMatrixAt(n++, this.o3.matrix);
      }
      if (g.mesh) { g.mesh.count = n; g.mesh.instanceMatrix.needsUpdate = true; g.mesh.visible = n > 0; }
    }
    // cables: built when a span comes near, disposed when it is far
    const step = Q.powerCableStep;
    for (const s of this.spans) {
      const dd = distToSegment(px, pz, s.a.x, s.a.z, s.b.x, s.b.z), Rs = s.kv === 11 ? RP : R;
      if (dd < (s.mesh ? Rs + HYST : Rs)) {
        if (!s.mesh) {
          const A = attach(s.kv, s.a), B = attach(s.kv, s.b), cables = A.map((a, k) => catenary(a, B[k], step));
          s.mesh = new THREE.Mesh(cableGeometry(cables, s.a.x, s.a.z), this.cableMat);
          s.mesh.position.set(s.a.x, 0, s.a.z); s.mesh.name = 'PowerCable'; s.mesh.frustumCulled = true;
          this.group.add(s.mesh);
        }
      } else if (s.mesh) { this.group.remove(s.mesh); s.mesh.geometry.dispose(); s.mesh = null; }
    }
    // colliders: the legs of the towers within 350 m are solid (cars, people, helicopters cannot go through)
    for (const t of this.towers) {
      const dd = Math.hypot(t.x - px, t.z - pz);
      if (dd < (t.body ? COLLIDER_R + HYST : COLLIDER_R)) { if (!t.body) t.body = this.makeBody(t); }
      else if (t.body) { this.d.physics.world.removeRigidBody(t.body); t.body = null; }
    }
  }

  private makeBody(t: TowerRec): RAPIER.RigidBody {
    const R = this.d.physics.RAPIER, W = this.d.physics.world, o = this.d.origin.origin, th = Math.PI / 2 - t.yaw;
    const body = W.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(t.x - o.x, t.y, t.z - o.z).setRotation({ x: 0, y: Math.sin(th / 2), z: 0, w: Math.cos(th / 2) }));
    if (t.kv === 11) { for (const z of isStrain(t.type) ? [-TWIN_GAP / 2, TWIN_GAP / 2] : [0]) W.createCollider(R.ColliderDesc.cuboid(0.22, t.h / 2 + 0.5, 0.22).setTranslation(0, t.h / 2 + 0.5, z), body); } // slim 11 kV pole(s)
    else if (t.shape === 'pole') W.createCollider(R.ColliderDesc.cuboid(0.55, 6, 0.55).setTranslation(0, 6, 0), body);
    else { const w = baseHalf(t.kv, t.type, t.h); for (const sx of [1, -1]) for (const sz of [1, -1]) W.createCollider(R.ColliderDesc.cuboid(0.3, 4, 0.3).setTranslation(sx * (w - 0.2), 4, sz * (w - 0.2)), body); } // the 4 legs
    return body;
  }

  /** What is built right now (for the F2 report / tests). */
  stats(): { towers: number; cables: number; bodies: number; instances: number } {
    let instances = 0;
    for (const g of this.groups.values()) if (g.mesh) instances += g.mesh.count;
    return { towers: this.towers.length, cables: this.spans.filter((s) => s.mesh).length, bodies: this.towers.filter((t) => t.body).length, instances };
  }

  dispose(): void {
    for (const s of this.spans) if (s.mesh) { s.mesh.geometry.dispose(); s.mesh = null; }
    for (const t of this.towers) if (t.body) { this.d.physics.world.removeRigidBody(t.body); t.body = null; }
    for (const g of this.groups.values()) if (g.mesh) { g.mesh.geometry.dispose(); g.mesh.dispose(); g.mesh = null; }
    this.towerMat.dispose(); this.cableMat.dispose();
    this.d.root.remove(this.group);
  }
}
