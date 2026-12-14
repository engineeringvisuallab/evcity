import * as THREE from 'three';
import type { Infrastructure, InfraCategory, InfraPart, NarrationLang, TourStop } from './types';
import { resolveOptions, type InfraBuildOptions, type ResolvedOptions } from './options';
import { collectSolids } from './solids';
import { createMaterials, type Mats } from './materials';
import { Site, type Rect } from './Site';
import { AnimSet, every } from './anim';
import { makeLabel, makeSign } from './Labels';
import { box, cyl, cylH, lightPole, sphere } from './prims';

/**
 * Shared kit for the engineering sites built in the 2026-12 round (transport, structures, steel, mining, shipyard, aerospace, biomed, fire-safety, rural and the
 * new ones). One call wires a site exactly like the waste complex / campus: parts, ground pad, labels, voiced tour, solids, animation, dispose.
 */
export type Label = [text: string, x: number, y: number, z: number];
export interface StopSpec {
  id: string;
  part?: string;
  title: string;
  az: number;
  el: number;
  dist: number;
  target?: [number, number, number];
  focus?: TourStop['focus'];
}
export interface SiteSpec {
  id: string;
  nameBn: string;
  category: InfraCategory;
  pad: Rect;
  /** builds the parts; `o` carries groundY for things outside the pad */
  parts: (m: Mats, anim: AnimSet, site: Site, o: ResolvedOptions) => InfraPart[];
  labels: Label[];
  stops: StopSpec[];
  /** narration (key = stop id) */
  voice: Readonly<Record<string, string>>;
  lang?: NarrationLang;
  /** ground pad material: 'concrete' (default), 'gravel', 'lawn', 'soil' */
  ground?: 'concrete' | 'gravel' | 'lawn' | 'soil';
}

export function createSite(spec: SiteSpec, options?: InfraBuildOptions): Infrastructure {
  const opts = resolveOptions(options, 'E', spec.pad.maxX);
  const mats = createMaterials();
  const site = new Site({ minX: spec.pad.minX + 5, maxX: spec.pad.maxX - 5, minZ: spec.pad.minZ + 5, maxZ: spec.pad.maxZ - 5 }, spec.pad);
  const anim = new AnimSet();
  const root = new THREE.Group();
  root.name = spec.id;
  const parts = spec.parts(mats, anim, site, opts);
  for (const p of parts) root.add(p.group);
  anim.update(0);
  const gm = spec.ground === 'gravel' ? mats.gravel : spec.ground === 'lawn' ? mats.lawn : spec.ground === 'soil' ? mats.soil : mats.concrete;
  root.add(site.buildGround(gm, opts.skirtDepth, mats.concreteDark));
  const labels = new THREE.Group();
  labels.name = 'labels';
  for (const [text, x, y, z] of spec.labels) {
    const t = makeLabel(text);
    t.position.set(x, y, z);
    labels.add(t);
  }
  root.add(labels);
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      const mat = o.material as THREE.Material;
      o.castShadow = !mat.transparent;
      o.receiveShadow = true;
    }
  });
  root.updateWorldMatrix(true, true);
  const tour: TourStop[] = spec.stops.map((s) => ({
    id: s.id, partId: s.part, titleBn: s.title, voiceId: s.id, text: spec.voice[s.id] ?? '',
    shot: { azimuthDeg: s.az, elevationDeg: s.el, distance: s.dist, target: s.target }, focus: s.focus,
  }));
  return {
    id: spec.id,
    narrationLang: spec.lang ?? 'en',
    nameBn: spec.nameBn,
    category: spec.category,
    root,
    parts,
    tour,
    legend: [],
    footprint: { width: spec.pad.maxX - spec.pad.minX, depth: spec.pad.maxZ - spec.pad.minZ },
    solids: () => collectSolids(root),
    update: (dt) => anim.update(dt),
    setLabelsVisible: (v) => { labels.visible = v; },
    dispose: () => {
      root.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Line) o.geometry.dispose();
      });
      Object.values(mats.pipe).forEach((m) => m.dispose());
      Object.entries(mats).forEach(([k, m]) => { if (k !== 'pipe') (m as THREE.Material).dispose(); });
      anim.dispose();
    },
  };
}

/** a part = named group */
export function part(id: string, nameBn: string): InfraPart {
  const g = new THREE.Group();
  g.name = id;
  return { id, nameBn, group: g };
}

/** deterministic random numbers */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const matCache = new Map<number, THREE.MeshStandardMaterial>();
/** a shared plain material by colour (kept for the whole game: few colours) */
export function col(c: number, rough = 0.8, metal = 0, opacity = 1): THREE.MeshStandardMaterial {
  const k = c * 1000 + Math.round(rough * 10) * 10 + Math.round(metal * 10) + (opacity < 1 ? 0.5 : 0);
  let m = matCache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, transparent: opacity < 1, opacity });
    matCache.set(k, m);
  }
  return m;
}

/** truncated pyramid: w0 x d0 base, w1 x d1 top, y = bottom */
export function frustum(parent: THREE.Object3D, w0: number, d0: number, w1: number, d1: number, h: number, mat: THREE.Material, x: number, y: number, z: number): THREE.Mesh {
  const g = new THREE.BoxGeometry(1, h, 1);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const top = p.getY(i) > 0;
    p.setX(i, p.getX(i) * (top ? w1 : w0));
    p.setZ(i, p.getZ(i) * (top ? d1 : d0));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y + h / 2, z);
  parent.add(m);
  return m;
}

/** a box between two points (beam / brace / cable), thickness t */
export function beam(parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, t: number, mat: THREE.Material, round = false): THREE.Mesh {
  const len = a.distanceTo(b);
  const geo = round ? new THREE.CylinderGeometry(t / 2, t / 2, len, 8) : new THREE.BoxGeometry(t, len, t);
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  parent.add(m);
  return m;
}

/** a standing sign on two posts, facing +z (rotate the returned group) */
export function signBoard(parent: THREE.Object3D, m: Mats, text: string, x: number, z: number, w = 10, h = 1.3, y = 3, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  const s = makeSign(text, w, h);
  s.position.set(0, y, 0.12);
  g.add(s);
  for (const dx of [-w / 2 + 0.4, w / 2 - 0.4]) box(g, 0.22, y + h / 2, 0.22, m.steel, dx, 0, 0);
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  parent.add(g);
  return g;
}

/** a simple person (hi-vis vest, hard hat optional); returns the group (feet at y) */
export function person(parent: THREE.Object3D, m: Mats, x: number, y: number, z: number, vest: THREE.Material, rotY = 0, hat?: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  box(g, 0.17, 0.82, 0.18, m.concreteDark, -0.12, 0, 0);
  box(g, 0.17, 0.82, 0.18, m.concreteDark, 0.12, 0, 0);
  box(g, 0.5, 0.7, 0.28, vest, 0, 0.82, 0);
  box(g, 0.12, 0.62, 0.12, vest, -0.31, 0.9, 0);
  box(g, 0.12, 0.62, 0.12, vest, 0.31, 0.9, 0);
  sphere(g, 0.15, col(0xb98a62), 0, 1.72, 0);
  if (hat) { const h = sphere(g, 0.17, hat, 0, 1.8, 0); h.scale.y = 0.6; }
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
  return g;
}

/** street lights along a line */
export function lampsAlong(parent: THREE.Object3D, m: Mats, x0: number, z0: number, x1: number, z1: number, every_ = 30, armDir = 1): void {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.floor(len / every_));
  for (let i = 0; i <= n; i++) lightPole(parent, m, x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, armDir);
}

/** a row of trees (trunk + 2 foliage balls) */
export function treeRow(parent: THREE.Object3D, m: Mats, x0: number, z0: number, x1: number, z1: number, gap = 9, seed = 1): void {
  const r = rng(seed);
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.floor(len / gap));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n, s = 0.8 + r() * 0.5;
    cyl(parent, 0.18 * s, 2.6 * s, m.trunk, x, 0, z, 6);
    sphere(parent, 1.6 * s, m.foliage, x, 3.4 * s, z);
    sphere(parent, 1.1 * s, m.foliage, x + 0.6, 4.4 * s, z - 0.3);
  }
}

/** a gate: opening in a perimeter wall line along x at z, with a guard hut and a barrier arm that lifts now and then */
export function gate(parent: THREE.Object3D, m: Mats, anim: AnimSet, x: number, z: number, width: number, name: string): void {
  box(parent, 3, 2.8, 3, m.wall, x - width / 2 - 3, 0, z - 2);
  box(parent, 3.4, 0.25, 3.4, m.roof, x - width / 2 - 3, 2.8, z - 2);
  box(parent, 0.4, 1.1, 0.4, m.yellow, x - width / 2 + 0.3, 0, z);
  const arm = new THREE.Group();
  arm.position.set(x - width / 2 + 0.3, 1.05, z);
  box(arm, width - 1, 0.12, 0.12, m.red, (width - 1) / 2, -0.06, 0);
  parent.add(arm);
  every(anim, (t) => { const p = (t % 14) / 14; arm.rotation.z = p < 0.15 ? Math.min(1, p / 0.05) * 1.3 : p < 0.3 ? Math.max(0, (0.3 - p) / 0.05) * 1.3 * Math.min(1, (0.3 - p) / 0.05) : 0; });
  signBoard(parent, m, name, x, z - 0.5, Math.min(width + 4, 18), 1.3, 5.2);
}

/** a vehicle body (generic truck / van) for animated traffic inside a site; returns the group facing +x */
export function truck(m: Mats, cab: THREE.Material, body: THREE.Material, len = 8): THREE.Group {
  const g = new THREE.Group();
  box(g, 2.2, 2.2, 2.4, cab, len / 2 - 1.1, 0.5, 0).rotation.y = 0;
  box(g, len - 2.4, 2.6, 2.5, body, -1.2, 0.6, 0);
  box(g, 1.6, 0.9, 2.3, m.glass, len / 2 - 0.3, 1.6, 0).scale.set(0.4, 1, 1);
  for (const dx of [len / 2 - 1.2, -len / 2 + 1.4, -len / 2 + 2.6]) for (const dz of [-1.1, 1.1]) cylH(g, 0.5, 0.35, m.concreteDark, dx, 0.5, dz, 'z', 10);
  g.clear(); // no decorative vehicles (user)
  return g;
}

/** follow a closed loop of points at speed v (m/s); the object faces its direction of travel (+x forward) */
export function followLoop(anim: AnimSet, obj: THREE.Object3D, pts: [number, number][], v: number, y = 0, offset = 0): void {
  obj.userData.dynamic = true;
  const segs: number[] = [];
  let tot = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push(l); tot += l; }
  every(anim, (t) => {
    let s = (t * v + offset) % tot;
    for (let i = 0; i < pts.length; i++) {
      if (s <= segs[i]) {
        const a = pts[i], b = pts[(i + 1) % pts.length], k = s / segs[i];
        obj.position.set(a[0] + (b[0] - a[0]) * k, y, a[1] + (b[1] - a[1]) * k);
        obj.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
        return;
      }
      s -= segs[i];
    }
  });
}

/** fence along the pad edge with a gap at the gate: side = which edge ('S' = +z), at = local coordinate along that edge, gw = gap width */
export function padFence(parent: THREE.Object3D, m: Mats, pad: Rect, at: number, gw: number, side: 'N' | 'S' | 'E' | 'W' = 'S'): void {
  const inset = 1.5, h = 2.2;
  const x0 = pad.minX + inset, x1 = pad.maxX - inset, z0 = pad.minZ + inset, z1 = pad.maxZ - inset;
  const run = (ax: number, az: number, bx: number, bz: number): void => {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.5) return;
    box(parent, Math.abs(bx - ax) || 0.06, h, Math.abs(bz - az) || 0.06, m.fenceMesh, (ax + bx) / 2, 0, (az + bz) / 2);
    const n = Math.floor(len / 6);
    for (let i = 0; i <= n; i++) cyl(parent, 0.06, h + 0.2, m.steel, ax + ((bx - ax) * i) / Math.max(1, n), 0, az + ((bz - az) * i) / Math.max(1, n), 6);
  };
  const edges: Record<string, [number, number, number, number]> = { N: [x0, z0, x1, z0], S: [x0, z1, x1, z1], W: [x0, z0, x0, z1], E: [x1, z0, x1, z1] };
  for (const [k, [ax, az, bx, bz]] of Object.entries(edges)) {
    if (k !== side) { run(ax, az, bx, bz); continue; }
    if (ax === bx) { run(ax, az, ax, at - gw / 2); run(ax, at + gw / 2, ax, bz); } else { run(ax, az, at - gw / 2, az); run(at + gw / 2, az, bx, az); }
  }
}

/** gate on any side: guard hut, lifting barrier, name sign. (x, z) = gate centre on the edge */
export function sideGate(parent: THREE.Object3D, m: Mats, anim: AnimSet, x: number, z: number, width: number, name: string, side: 'N' | 'S' | 'E' | 'W'): void {
  const g = new THREE.Group();
  gate(g, m, anim, 0, 0, width, name);
  g.position.set(x, 0, z);
  g.rotation.y = side === 'S' ? 0 : side === 'N' ? Math.PI : side === 'E' ? Math.PI / 2 : -Math.PI / 2;
  parent.add(g);
}
export { box, cyl, cylH, sphere, lightPole, makeSign };

/**
 * Access drive from a gate to a road (a curved asphalt ribbon 7 cm above the real ground, not part of the road network).
 * from = gate point (local) with its outward heading (fdx, fdz); to = the road join point with the road's heading at its end, pointing TOWARD the site
 * (the drive meets the road head-on). Width goes from halfA to halfB.
 */
export function accessDrive(parent: THREE.Object3D, m: Mats, groundY: (lx: number, lz: number) => number,
  from: { x: number; z: number; dx: number; dz: number; half: number }, to: { x: number; z: number; dx: number; dz: number; half: number }, lamps = true): void {
  const L = Math.hypot(to.x - from.x, to.z - from.z);
  const k = Math.min(30, L * 0.35);
  const p0 = [from.x, from.z], p1 = [from.x + from.dx * k, from.z + from.dz * k], p2 = [to.x + to.dx * k, to.z + to.dz * k], p3 = [to.x, to.z];
  const N = Math.max(8, Math.ceil(L / 5));
  const pos: number[] = [], idx: number[] = [];
  const cs: { x: number; z: number; nx: number; nz: number; half: number }[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
    const z = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
    let dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
    let dz = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
    const l = Math.hypot(dx, dz) || 1;
    dx /= l; dz /= l;
    const half = from.half + (to.half - from.half) * t * t;
    cs.push({ x, z, nx: -dz, nz: dx, half });
    for (const s of [1, -1]) { const px = x - dz * half * s, pz = z + dx * half * s; pos.push(px, groundY(px, pz) + 0.07, pz); }
    if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  if ((geo.attributes.normal as THREE.BufferAttribute).getY(0) < 0) { idx.reverse(); geo.setIndex(idx); geo.computeVertexNormals(); }
  const rib = new THREE.Mesh(geo, m.asphalt);
  rib.name = 'drive-asphalt';
  parent.add(rib);
  cs.forEach((c, i) => {
    if (i === 0 || i === N) return;
    const ang = Math.atan2(c.nx, c.nz) + Math.PI / 2;
    const d = box(parent, 0.2, 0.02, 2.6, m.white, c.x, groundY(c.x, c.z) + 0.1, c.z);
    d.rotation.y = ang;
    if (lamps && i % 7 === 3) {
      const x = c.x + c.nx * (c.half + 1.5), z = c.z + c.nz * (c.half + 1.5);
      const g = new THREE.Group();
      lightPole(g, m, 0, 0, 1);
      g.rotation.y = Math.atan2(c.nz, -c.nx);
      g.position.set(x, groundY(x, z), z);
      parent.add(g);
    }
  });
}

/**
 * Straight stair flights with landings, climbing `rise` metres along +x from (x, y, z) (rotate the returned group).
 * Riser 0.17 m, tread 0.28 m, flights of at most 14 risers with 1.5 m landings, handrails both sides (as in the building codes: BNBC / IBC).
 */
export function stairs(parent: THREE.Object3D, m: Mats, x: number, y: number, z: number, rise: number, width = 2.4, rotY = 0, mat?: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const n = Math.max(1, Math.round(rise / 0.17)), r = rise / n, tr = 0.28;
  const mt = mat ?? m.concrete;
  let px = 0, py = 0, k = 0;
  for (let i = 0; i < n; i++) {
    box(g, tr, py + r, width, mt, px + tr / 2, 0, 0);
    px += tr; py += r; k++;
    if (k === 14 && i < n - 1) { box(g, 1.5, py, width, mt, px + 0.75, 0, 0); px += 1.5; k = 0; }
  }
  for (const s of [-1, 1]) {
    beam(g, new THREE.Vector3(0, 1.0, s * (width / 2 - 0.05)), new THREE.Vector3(px, rise + 1.0, s * (width / 2 - 0.05)), 0.06, m.steel, true);
    for (let i = 0; i <= Math.ceil(px / 2); i++) { const xx = Math.min(px, i * 2), yy = (xx / px) * rise; box(g, 0.05, 1.0, 0.05, m.steel, xx, yy, s * (width / 2 - 0.05)); }
  }
  g.userData.run = px;
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
  return g;
}
