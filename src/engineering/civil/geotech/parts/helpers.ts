import * as THREE from 'three';

/** Height of the zone slab top (local y): everything in the zones stands on it. */
export const Y0 = 0.1;

/** Extra materials of the geotechnical site (soil layers, rock). Disposed with the site. */
export interface Extra {
  clay: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;
  /** see-through soil layers for the foundation soil bin (the models inside stay visible) */
  xTop: THREE.MeshStandardMaterial;
  xClay: THREE.MeshStandardMaterial;
  xSand: THREE.MeshStandardMaterial;
  xRock: THREE.MeshStandardMaterial;
  dispose(): void;
}
export function createExtra(): Extra {
  const clay = new THREE.MeshStandardMaterial({ color: 0xb87a4a, roughness: 0.95, metalness: 0.02 });
  const rock = new THREE.MeshStandardMaterial({ color: 0x75797d, roughness: 0.9, metalness: 0.05 });
  const xr = (color: number): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0.02, transparent: true, opacity: 0.45, depthWrite: false });
  const xTop = xr(0x5a4128), xClay = xr(0xb87a4a), xSand = xr(0xd9c58a), xRock = xr(0x75797d);
  return { clay, rock, xTop, xClay, xSand, xRock, dispose: () => { for (const m of [clay, rock, xTop, xClay, xSand, xRock]) m.dispose(); } };
}

/** A round bar between two points (tripod legs, ropes, hoses of a rig). */
export function rod(parent: THREE.Object3D, mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 8): THREE.Mesh {
  const d = b.clone().sub(a);
  const len = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  parent.add(m);
  return m;
}

/** A prism: the polygon `pts` (x, y in local metres, y up, relative to the slab top) extruded along z from z0 to z1. Used for slopes and cuts. */
export function prism(parent: THREE.Object3D, mat: THREE.Material, pts: [number, number][], z0: number, z1: number): THREE.Mesh {
  const shape = new THREE.Shape();
  pts.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false }), mat);
  m.position.set(0, Y0, z0);
  parent.add(m);
  return m;
}
