// STEP 5.3c-1: the 3D layer of the ring's structures. One mesh per structure (vertex colours, one shared material), absolute world coordinates, parent = world.root.
import * as THREE from 'three';
import type { RoadNetwork } from '../RoadNetwork';
import { buildStructure, hasSignatureDesign, otherRoadStructures, ringStructures, type MeshData } from './RingBridgeGeometry';
import { buildSkin, planSkin, type SkinPlan } from './BoguraBridgeSkins';
import { roadTunnelMeshes } from '../sealink/RoadTunnel';

/** One structure's solid triangles in absolute world coordinates, with a bounding circle (for the near-player collider switch). */
export interface RingSolid {
  cx: number;
  cz: number;
  radius: number;
  positions: Float32Array;
  indices: Uint32Array;
}

/** Render triangles + the collision-only extras, as one triangle soup. */
function solidOf(d: MeshData): { positions: Float32Array; indices: Uint32Array } {
  const c = d.collider;
  const base = d.positions.length / 3;
  return {
    positions: new Float32Array(c ? d.positions.concat(c.positions) : d.positions),
    indices: new Uint32Array(c ? d.indices.concat(c.indices.map((i) => i + base)) : d.indices),
  };
}

export class RingStructureLayer {
  /** Filled in the constructor, read by RingStructurePhysics. */
  readonly solids: RingSolid[] = [];
  private readonly group = new THREE.Group();
  private readonly mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05, side: THREE.DoubleSide });
  private readonly geos: THREE.BufferGeometry[] = [];

  constructor(private readonly parent: THREE.Object3D, roads: RoadNetwork) {
    this.group.name = 'ring-structures';
    [...ringStructures(roads), ...otherRoadStructures(roads)].forEach((b, k) => { // STEP BRIDGE-ALL: + the bridges of the R6 / R4 / R2 / C / L roads (they had no deck, no pier, no collider)
      const plan = planSkin(roads, b, hasSignatureDesign(roads, b, k), k); // STEP 3 EV: Bogura truss / arch / cable-stayed skin on the plain bridges
      const sea = plan?.kind === 'seaStayed';
      const d = buildStructure(roads, b, k, !plan || sea, sea ? [plan!.joints[0] - 10, plan!.joints[1] + 10] : undefined);
      if (plan) this.addSkin(roads, plan);
      if (d.indices.length === 0) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(d.positions, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(d.colors, 3));
      g.setIndex(d.indices);
      g.computeVertexNormals();
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, this.mat);
      mesh.name = `ring-structure-${k + 1}`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const bs = g.boundingSphere!;
      this.solids.push({ cx: bs.center.x, cz: bs.center.z, radius: bs.radius, ...solidOf(d) });
      this.geos.push(g);
      this.group.add(mesh);
    });
    // STEP 5+7 EV: the road tunnels of the sea links (lining, lamps, portals; the floor is a collision-only face like a bridge deck top)
    roadTunnelMeshes(roads).forEach((d, k) => {
      if (d.indices.length === 0) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(d.positions, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(d.colors, 3));
      g.setIndex(d.indices);
      g.computeVertexNormals();
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, this.mat);
      mesh.name = `road-tunnel-${k + 1}`;
      mesh.receiveShadow = true;
      const bs = g.boundingSphere!;
      this.solids.push({ cx: bs.center.x, cz: bs.center.z, radius: bs.radius, ...solidOf(d) });
      this.geos.push(g);
      this.group.add(mesh);
    });
    parent.add(this.group);
  }

  /** Skins built (for checks / tests). */
  readonly skins: SkinPlan[] = [];

  private addSkin(roads: RoadNetwork, plan: SkinPlan): void {
    const g = buildSkin(roads, plan);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) this.geos.push((o as THREE.Mesh).geometry); });
    this.skins.push(plan);
    this.group.add(g);
  }

  dispose(): void {
    this.parent.remove(this.group);
    for (const g of this.geos) g.dispose();
    this.mat.dispose();
  }
}
