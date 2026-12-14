// FISHING ROD (held in the hands): a blank that really bends towards a pulling fish, a reel with a crank that turns, and the line
// running from the reel to the tip. Used by the player (Fishing.ts) and the fishermen on the bridge (FishingZone.ts).
// Local frame: the butt is at the origin, the rod points along +Y, the reel hangs on +Z, the crank is on -X.
// 4 draw calls per rod (blank, grip + reel seat, spool + crank, line).
import * as THREE from 'three';

const SEG = 24;
/** Height of the right hand (on the grip) and of the reel above the butt (m). */
export const GRIP_Y = 0.2;
const REEL_Y = 0.34, REEL_Z = 0.065, CRANK_X = -0.075, CRANK_R = 0.055;
const UP = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _q = new THREE.Quaternion(), _qi = new THREE.Quaternion();

/** Joins simple parts into one geometry (position + normal). */
function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [];
  for (const p of parts) {
    const g = p.toNonIndexed();
    pos.push(...(g.attributes.position.array as unknown as number[]));
    nor.push(...(g.attributes.normal.array as unknown as number[]));
    g.dispose(); p.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

export class RodModel {
  readonly root = new THREE.Group();
  readonly blankMat = new THREE.MeshLambertMaterial({ color: 0xc9b072 });
  private blank: THREE.Mesh;
  private base: Float32Array;
  private spool = new THREE.Group();
  private line: THREE.Line;
  private curve: THREE.Vector3[] = [];
  private length = 3.2;
  private angle = 0;
  // the bend is a damped spring (x, z of the pull direction times the bend angle), so the tip shakes like a real blank
  private bx = 0; private bz = 0; private vx = 0; private vz = 0;

  constructor() {
    this.root.rotation.order = 'YXZ';
    const geo = new THREE.CylinderGeometry(0.005, 0.018, 1, 7, SEG, true);
    geo.translate(0, 0.5, 0);
    this.base = (geo.attributes.position.array as Float32Array).slice();
    this.blank = new THREE.Mesh(geo, this.blankMat);
    this.blank.frustumCulled = false;
    const dark = new THREE.MeshLambertMaterial({ color: 0x3a2a1c });
    const grip = new THREE.CylinderGeometry(0.024, 0.027, 0.4, 9).translate(0, 0.2, 0);
    const stem = new THREE.BoxGeometry(0.018, 0.035, REEL_Z).translate(0, REEL_Y, REEL_Z / 2);
    this.root.add(this.blank, new THREE.Mesh(merge([grip, stem]), dark));
    // spool with cross spokes (so the turning is visible) + crank arm + knob
    const parts: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.038, 0.038, 0.04, 14).rotateZ(Math.PI / 2)];
    for (const x of [-0.026, 0.026]) parts.push(new THREE.TorusGeometry(0.052, 0.007, 5, 18).rotateY(Math.PI / 2).translate(x, 0, 0));
    for (let i = 0; i < 3; i++) parts.push(new THREE.BoxGeometry(0.056, 0.104, 0.008).rotateX((i * Math.PI) / 3));
    parts.push(new THREE.BoxGeometry(0.01, CRANK_R + 0.012, 0.014).translate(-0.042, CRANK_R / 2, 0));
    parts.push(new THREE.CylinderGeometry(0.013, 0.013, 0.045, 8).rotateZ(Math.PI / 2).translate(CRANK_X + 0.012, CRANK_R, 0));
    this.spool.add(new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ color: 0x9aa3ab })));
    this.spool.position.set(0, REEL_Y, REEL_Z);
    this.root.add(this.spool);
    for (let i = 0; i <= SEG; i++) this.curve.push(new THREE.Vector3());
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 2) * 3), 3));
    this.line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xe8e8e8 }));
    this.line.frustumCulled = false;
    this.root.add(this.line);
    this.shape();
  }

  setLength(m: number): void { this.length = m; this.shape(); }

  /** Put the rod so that the right hand is at `grip` (parent space). elev: 0 = flat ahead, PI/2 = straight up, more = back over the shoulder. */
  place(grip: THREE.Vector3, elev: number, yaw: number): void {
    this.root.rotation.set(Math.PI / 2 - elev, yaw, 0);
    this.root.position.copy(grip).sub(_v.set(0, GRIP_Y, 0).applyEuler(this.root.rotation));
  }

  /** Turn the reel: rad/s, + = winding in, - = line running out. */
  spin(speed: number, dt: number): void {
    this.angle = (this.angle + speed * dt) % (Math.PI * 2);
    this.spool.rotation.x = this.angle;
  }

  /** The crank knob (for the left hand), in parent space. */
  knob(out: THREE.Vector3): THREE.Vector3 {
    out.set(CRANK_X, REEL_Y + Math.cos(this.angle) * CRANK_R, REEL_Z + Math.sin(this.angle) * CRANK_R);
    return out.applyQuaternion(this.root.quaternion).add(this.root.position);
  }

  /** Bend towards `pull` (parent space, any length) with `load` 0 (straight) .. 1.2 (fully loaded). */
  bend(pull: THREE.Vector3, load: number, dt: number): void {
    _qi.copy(this.root.quaternion).invert();
    _a.copy(pull).normalize().applyQuaternion(_qi);
    const ang = Math.acos(Math.max(-1, Math.min(1, _a.y)));
    const h = Math.hypot(_a.x, _a.z);
    const want = load * Math.min(1.7, ang);
    const tx = h > 1e-4 ? (_a.x / h) * want : 0, tz = h > 1e-4 ? (_a.z / h) * want : 0;
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const s = Math.min(left, 1 / 120);
      this.vx += ((tx - this.bx) * 170 - this.vx * 11) * s; this.vz += ((tz - this.bz) * 170 - this.vz * 11) * s;
      this.bx += this.vx * s; this.bz += this.vz * s;
    }
    this.shape();
  }

  /** World position of the tip. */
  tip(out: THREE.Vector3): THREE.Vector3 {
    this.root.updateWorldMatrix(true, false);
    return out.copy(this.curve[SEG]).applyMatrix4(this.root.matrixWorld);
  }

  /** Rebuild the curved blank and the line along it (the tip part bends most). */
  private shape(): void {
    const total = Math.hypot(this.bx, this.bz);
    const axis = _a.set(total > 1e-5 ? this.bz / total : 1, 0, total > 1e-5 ? -this.bx / total : 0); // UP x bend direction
    const theta = (t: number): number => total * Math.pow(t, 2.2);
    const step = this.length / SEG;
    this.curve[0].set(0, 0, 0);
    for (let i = 1; i <= SEG; i++) {
      _q.setFromAxisAngle(axis, theta((i - 0.5) / SEG));
      this.curve[i].copy(UP).applyQuaternion(_q).multiplyScalar(step).add(this.curve[i - 1]);
    }
    const pos = this.blank.geometry.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < pos.count; v++) {
      const t = this.base[v * 3 + 1];
      const i = Math.max(0, Math.min(SEG, Math.round(t * SEG)));
      _q.setFromAxisAngle(axis, theta(t));
      _v.set(this.base[v * 3], 0, this.base[v * 3 + 2]).applyQuaternion(_q).add(this.curve[i]);
      pos.setXYZ(v, _v.x, _v.y, _v.z);
    }
    pos.needsUpdate = true;
    const lp = this.line.geometry.attributes.position as THREE.BufferAttribute;
    lp.setXYZ(0, 0, REEL_Y, REEL_Z);
    for (let i = 0; i <= SEG; i++) {
      const c = this.curve[i], k = 1 - i / SEG;
      if (c.y < REEL_Y) lp.setXYZ(i + 1, 0, REEL_Y, REEL_Z);
      else lp.setXYZ(i + 1, c.x, c.y, c.z + 0.03 * k); // the line rides in the guides just under the blank
    }
    lp.needsUpdate = true;
  }

  dispose(): void {
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.geometry) return;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    this.root.removeFromParent();
  }
}
