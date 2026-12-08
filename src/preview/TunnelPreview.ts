// Dev-only: a road tunnel portal of a sea link (terrain with the tunnel hole, the lining, the road ribbon). site-viewer.html?id=mod:preview/TunnelPreview.ts%23portal&road=SL-W&end=1
import * as THREE from 'three';
import { TerrainGenerator } from '../terrain/TerrainGenerator';
import { Config } from '../core/Config';
import { TunnelHoles, terrainTrianglesWithHoles } from '../rail/RailTunnel';
import { roadTunnelHoles, roadTunnelMeshes } from '../roads/sealink/RoadTunnel';

export function portal(): THREE.Object3D {
  const q = new URLSearchParams(location.search);
  const g = new TerrainGenerator(Config.world.seed);
  const roads = g.roads;
  const r = roads.roads.find((x) => x.name === (q.get('road') ?? 'SL-W'))!;
  const tun = roads.tunnels.filter((t) => t.roadId === r.id);
  const t = tun[Number(q.get('t') ?? 0)];
  const k = q.get('end') === '1' ? t.i1 : t.i0;
  const cx = r.xs[k], cz = r.zs[k];
  const root = new THREE.Group();
  const holes = new TunnelHoles(g.rail, roadTunnelHoles(roads));
  const n = 100, step = 4, ox = cx - (n * step) / 2, oz = cz - (n * step) / 2;
  const hs = new Float32Array((n + 1) * (n + 1));
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) hs[j * (n + 1) + i] = g.heightAt(ox + i * step, oz + j * step);
  const pos: number[] = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pos.push(ox + i * step, hs[j * (n + 1) + i], oz + j * step);
  let idx: number[] | Uint32Array | null = terrainTrianglesWithHoles(holes, ox, oz, step, n, hs);
  if (!idx) { idx = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = (j + 1) * (n + 1) + i, c = a + 1, d = b + 1; (idx as number[]).push(a, b, c, c, b, d); } }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setIndex(Array.from(idx)); tg.computeVertexNormals();
  const tm = new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ color: 0x7e9a66, side: THREE.DoubleSide })); tm.receiveShadow = tm.castShadow = true; root.add(tm);
  for (const d of roadTunnelMeshes(roads)) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(d.positions, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(d.colors, 3)); geo.setIndex(d.indices); geo.computeVertexNormals();
    geo.computeBoundingSphere(); if (Math.hypot(geo.boundingSphere!.center.x - cx, geo.boundingSphere!.center.z - cz) > geo.boundingSphere!.radius + 300) continue;
    root.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  }
  const rp: number[] = [], ri: number[] = [];
  const a0 = Math.max(0, k - 40), a1 = Math.min(r.xs.length - 1, k + 40);
  for (let i = a0; i <= a1; i++) { const W = r.halfWidth; rp.push(r.xs[i] - r.nx[i] * W, r.ys[i] + 0.03, r.zs[i] - r.nz[i] * W, r.xs[i] + r.nx[i] * W, r.ys[i] + 0.03, r.zs[i] + r.nz[i] * W); if (i > a0) { const m = (i - a0) * 2; ri.push(m - 2, m, m - 1, m - 1, m, m + 1); } }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setIndex(ri); rg.computeVertexNormals();
  root.add(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: 0x3a3c40, side: THREE.DoubleSide })));
  root.position.set(-cx, -r.ys[k], -cz);
  console.log('portal', cx, cz, r.ys[k], 'nat', r.hNat[k]);
  return root;
}
