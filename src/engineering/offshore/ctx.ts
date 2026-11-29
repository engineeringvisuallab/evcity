import * as THREE from 'three';
import type { ResolvedOptions } from '../core/options';
import { WATER_DEPTH } from './layout';

const std = (color: number, o: { rough?: number; metal?: number; opacity?: number; double?: boolean; emissive?: number } = {}): THREE.MeshStandardMaterial => {
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0.2 });
  if (o.opacity !== undefined && o.opacity < 1) {
    m.transparent = true;
    m.opacity = o.opacity;
    m.depthWrite = false;
  }
  if (o.double) m.side = THREE.DoubleSide;
  if (o.emissive !== undefined) m.emissive = new THREE.Color(o.emissive);
  return m;
};

/** Materials the offshore site needs. */
export function createOffshoreMats() {
  return {
    jacket: std(0x6f7479, { rough: 0.55, metal: 0.5 }),
    jacketGrown: std(0x4f5b4a, { rough: 0.9, metal: 0.2 }),
    splash: std(0xe0b020, { rough: 0.6, metal: 0.3 }),
    anode: std(0xc9ced2, { rough: 0.4, metal: 0.8 }),
    mudmat: std(0x58585a, { rough: 0.9 }),
    deckSlab: std(0x9aa0a5, { rough: 0.85, metal: 0.2 }),
    deckGrey: std(0xb7bcc0, { rough: 0.8 }),
    beam: std(0x4a5560, { rough: 0.6, metal: 0.5 }),
    orange: std(0xe8541f, { rough: 0.6, metal: 0.3 }),
    red: std(0xc0392b, { rough: 0.6, metal: 0.3 }),
    white: std(0xf1f1ee, { rough: 0.7 }),
    lqWall: std(0xf0efe9, { rough: 0.8 }),
    glass: std(0x1e3345, { rough: 0.2, metal: 0.3 }),
    helideck: std(0x2f6b3a, { rough: 0.9 }),
    helideckMark: std(0xf4f4f0, { rough: 0.8 }),
    helideckLight: std(0xffd54a, { rough: 0.4, emissive: 0xffb300 }),
    net: std(0x333333, { opacity: 0.35, rough: 0.9, double: true }),
    vessel: std(0x8d949a, { rough: 0.5, metal: 0.55 }),
    wellhead: std(0xc0392b, { rough: 0.5, metal: 0.5 }),
    wheel: std(0x2f6fb0, { rough: 0.5, metal: 0.4 }),
    separator: std(0x6f8ea4, { rough: 0.4, metal: 0.65 }),
    separatorGlass: std(0xaec8dc, { opacity: 0.3, rough: 0.2, metal: 0.3 }),
    scrubber: std(0x8aa17a, { rough: 0.45, metal: 0.6 }),
    compressor: std(0x2f5d8a, { rough: 0.5, metal: 0.5 }),
    gasTurbine: std(0x4d6b52, { rough: 0.5, metal: 0.5 }),
    stack: std(0x55595d, { rough: 0.6, metal: 0.5 }),
    pipeOil: std(0x5a4330, { rough: 0.45, metal: 0.5 }),
    pipeGas: std(0xe5c100, { rough: 0.45, metal: 0.5 }),
    pipeMulti: std(0x8d5a2b, { rough: 0.45, metal: 0.5 }),
    pipeFlare: std(0xb0463a, { rough: 0.5, metal: 0.5 }),
    pipeWater: std(0x3a86c8, { rough: 0.45, metal: 0.5 }),
    cable: std(0x222a33, { rough: 0.6, metal: 0.4 }),
    cableLive: std(0xffd54a, { rough: 0.4, emissive: 0xffb300 }),
    derrick: std(0xd9541e, { rough: 0.55, metal: 0.5 }),
    derrickWhite: std(0xefefef, { rough: 0.55, metal: 0.5 }),
    pipeString: std(0x9aa3ab, { rough: 0.3, metal: 0.85 }),
    flameOuter: std(0xff6a00, { rough: 0.5, emissive: 0xff5a00, opacity: 0.85 }),
    flameInner: std(0xffd54a, { rough: 0.5, emissive: 0xffc400, opacity: 0.9 }),
    lifeboat: std(0xff7a00, { rough: 0.5, metal: 0.1 }),
    towerWhite: std(0xe9edf0, { rough: 0.45, metal: 0.2 }),
    transition: std(0xe0b020, { rough: 0.55, metal: 0.4 }),
    blade: std(0xf2f4f5, { rough: 0.35, metal: 0.1, double: true }),
    lampRed: std(0xff2a2a, { rough: 0.4, emissive: 0xff2a2a }),
    deckGrate: std(0x70767b, { rough: 0.9, metal: 0.3 }),
    container: std(0x2f7f9a, { rough: 0.7, metal: 0.3 }),
    container2: std(0xb5532a, { rough: 0.7, metal: 0.3 }),
    container3: std(0xd9b020, { rough: 0.7, metal: 0.3 }),
    pontoon: std(0xe0b020, { rough: 0.7, metal: 0.3 }),
    tree: std(0xc0392b, { rough: 0.5, metal: 0.5 }),
    subseaFrame: std(0x6a7078, { rough: 0.6, metal: 0.5 }),
    tape: std(0xf2e500, { rough: 0.7 }),
  };
}
export type OMats = ReturnType<typeof createOffshoreMats>;

/** What every part builder gets. `seabed(x, z)` = sea-bed height (y, negative) at a site-local point. */
export interface OCtx {
  opts: ResolvedOptions;
  seabed: (x: number, z: number) => number;
}

export function makeCtx(opts: ResolvedOptions): OCtx {
  return {
    opts,
    seabed: (x, z) => {
      const y = opts.groundY(x, z);
      // in the game groundY = real terrain height relative to the floor (sea level 0): about -45. The preview gives a bank (0 .. -4): use the default depth then.
      return Number.isFinite(y) && y < -20 ? y : -WATER_DEPTH;
    },
  };
}

/** A cylinder from point a to point b (any direction). */
export function strut(parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material, seg = 10): THREE.Mesh {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  parent.add(m);
  return m;
}
