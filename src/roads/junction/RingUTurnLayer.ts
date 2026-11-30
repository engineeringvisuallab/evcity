// RING U-TURN, STEP 5 (2026-11-29): the lane-drop U-turn units of the 8-lane ring M8 as ONE flat decal mesh in the game (vertex colours, shared material), absolute world coordinates, parent = world.root.
// Mesh = RingUTurnMesh.ts (pure maths, checked headless by scripts/ring-uturn-mesh-check.ts). Switch: Config.roads.ringUTurn.enabled (default OFF) OR the URL flag ?ringuturn=1 (look without editing Config).
// The ring itself is not changed. If the build fails the layer is skipped and the game continues (same rule as J300Layer). NOT in this layer: collision, AI U-turns, signs, arrows, lamps.
import * as THREE from 'three';
import type { RoadNetwork } from '../RoadNetwork';
import { buildRingUTurnMesh, RU_LIFT } from './RingUTurnMesh';

export class RingUTurnLayer {
  private readonly group = new THREE.Group();
  private readonly mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  private geo: THREE.BufferGeometry | null = null;

  static urlFlag(): boolean { try { return typeof location !== 'undefined' && new URLSearchParams(location.search).get('ringuturn') === '1'; } catch { return false; } }

  /** Look test without editing code: open the game with ?ringuturn=1&ringlift=0.12 (metres over the height field, 0.01 .. 0.3; default RU_LIFT). */
  static urlLift(): number { try { const v = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('ringlift')) : NaN; return Number.isFinite(v) && v >= 0.01 && v <= 0.3 ? v : RU_LIFT; } catch { return RU_LIFT; } }

  constructor(private readonly parent: THREE.Object3D, enabled: boolean, roads: RoadNetwork, stations: readonly number[], heightAt: (x: number, z: number) => number) {
    this.group.name = 'ring-uturn';
    if (!enabled && !RingUTurnLayer.urlFlag()) return;
    try { this.build(roads, stations, heightAt); } catch (e) { console.error('[RingUTurnLayer] build failed, layer skipped, game continues', e); }
  }

  private build(roads: RoadNetwork, stations: readonly number[], heightAt: (x: number, z: number) => number): void {
    const ring = roads.roads.find((r) => r.name === 'M8');
    if (!ring) { console.warn('[RingUTurnLayer] ring M8 not found, layer skipped'); return; }
    const d = buildRingUTurnMesh(ring, stations, heightAt, RingUTurnLayer.urlLift());
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(d.positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(d.colors, 3));
    g.setIndex(d.indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, this.mat);
    mesh.name = 'ring-uturn-decals';
    mesh.receiveShadow = true;
    mesh.frustumCulled = false; // the bounding sphere of 3 far apart units is huge anyway
    this.geo = g;
    this.group.add(mesh);
    this.parent.add(this.group);
    console.info(`[RingUTurnLayer] ${d.stats.units} units, ${d.stats.tris} triangles at ring stations ${stations.join(', ')}`);
  }

  dispose(): void {
    this.parent.remove(this.group);
    this.geo?.dispose();
    this.mat.dispose();
  }
}
