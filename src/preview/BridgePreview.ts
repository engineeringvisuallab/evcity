// Dev-only: one road structure (game deck + Bogura skin) on its real terrain. site-viewer.html?id=mod:preview/BridgePreview.ts%23bridge&k=12
import * as THREE from 'three';
import { TerrainGenerator } from '../terrain/TerrainGenerator';
import { Config } from '../core/Config';
import { buildStructure, hasSignatureDesign, otherRoadStructures, ringStructures } from '../roads/ring/RingBridgeGeometry';
import { buildSkin, planSkin } from '../roads/ring/BoguraBridgeSkins';

export function bridge(): THREE.Object3D {
  const q = new URLSearchParams(location.search);
  const k = Number(q.get('k') ?? 12);
  const g = new TerrainGenerator(Config.world.seed);
  const roads = g.roads;
  const b = [...ringStructures(roads), ...otherRoadStructures(roads)][k];
  const root = new THREE.Group();
  const plan = planSkin(roads, b, hasSignatureDesign(roads, b, k), k);
  const d = buildStructure(roads, b, k, !plan);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(d.positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(d.colors, 3));
  geo.setIndex(d.indices);
  geo.computeVertexNormals();
  const deck = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  deck.castShadow = deck.receiveShadow = true;
  root.add(deck);
  if (plan) root.add(buildSkin(roads, plan));
  // road ribbon (asphalt) along the structure + 20 points each side
  const r = roads.roads[b.roadId];
  const pos: number[] = [], idx: number[] = [];
  const a0 = Math.max(0, b.i0 - 20), a1 = Math.min(r.xs.length - 1, b.i1 + 20);
  for (let i = a0; i <= a1; i++) {
    const W = b.deckHalfWidth - 0.5;
    pos.push(r.xs[i] - r.nx[i] * W, r.ys[i] + 0.03, r.zs[i] - r.nz[i] * W, r.xs[i] + r.nx[i] * W, r.ys[i] + 0.03, r.zs[i] + r.nz[i] * W);
    if (i > a0) { const n = (i - a0) * 2; idx.push(n - 2, n, n - 1, n - 1, n, n + 1); }
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setIndex(idx); rg.computeVertexNormals();
  root.add(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: 0x3a3c40, side: THREE.DoubleSide })));
  // terrain patch + water plane
  const cx = b.centerX, cz = b.centerZ, S = Math.max(300, b.lengthM * 1.6), N = 120;
  const tg = new THREE.PlaneGeometry(S, S, N, N); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i) + cx, z = tp.getZ(i) + cz; tp.setXYZ(i, x, g.heightAt(x, z), z); }
  tg.computeVertexNormals();
  const t = new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ color: 0x7e9a66 })); t.receiveShadow = true; root.add(t);
  if (b.waterY > -1) { const w = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshLambertMaterial({ color: 0x3f79a8, transparent: true, opacity: 0.85 })); w.rotation.x = -Math.PI / 2; w.position.set(cx, b.waterY, cz); root.add(w); }
  root.position.set(-cx, -r.ys[Math.round((b.i0 + b.i1) / 2)], -cz);
  console.log('plan', JSON.stringify(plan));
  return root;
}
