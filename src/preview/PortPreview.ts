// Dev-only: the whole sea port (terrain + water + every port chunk mesh). site-viewer.html?id=mod:preview/PortPreview.ts%23port&az=..&el=..&d=..&tx=..&tz=..
// Origin of the returned group = world (cx, 0, cz) with cx/cz from the URL (default: the container terminal).
import * as THREE from 'three';
import { TerrainGenerator } from '../terrain/TerrainGenerator';
import { Config } from '../core/Config';
import { getPortLayout } from '../port/PortLayout';
import { buildPortMesh } from '../port/PortMesh';
import { PORT_BOUNDS } from '../port/PortPlan';
import { chunkOriginX, chunkOriginZ, worldToChunkCoord } from '../world/WorldGrid';

export function port(): THREE.Object3D {
  const q = new URLSearchParams(location.search);
  const cx = Number(q.get('cx') ?? 1800), cz = Number(q.get('cz') ?? 2950);
  const g = new TerrainGenerator(Config.world.seed);
  const root = new THREE.Group();
  const B = PORT_BOUNDS, step = 6;
  const x0 = B.x0 - 120, z0 = B.z0 - 160, nx = Math.ceil((B.x1 - B.x0 + 240) / step), nz = Math.ceil((B.z1 - B.z0 + 300) / step);
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const s = g.makeSample();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * step, z = z0 + j * step; g.sample(x, z, s);
    pos.push(x - cx, s.h, z - cz);
    const c = s.h < 0.5 ? [0.62, 0.58, 0.46] : [0.42, 0.52, 0.3];
    col.push(c[0], c[1], c[2]);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); tg.setIndex(idx); tg.computeVertexNormals();
  const tm = new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ vertexColors: true })); tm.receiveShadow = true; root.add(tm);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(nx * step, nz * step), new THREE.MeshLambertMaterial({ color: 0x2f6f8f, transparent: true, opacity: 0.85 }));
  water.rotation.x = -Math.PI / 2; water.position.set(x0 + (nx * step) / 2 - cx, 0, z0 + (nz * step) / 2 - cz); root.add(water);
  const L = getPortLayout();
  const a = worldToChunkCoord(B.x0, B.z0), b = worldToChunkCoord(B.x1, B.z1);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (let ccz = a.cz; ccz <= b.cz; ccz++) for (let ccx = a.cx; ccx <= b.cx; ccx++) {
    const d = buildPortMesh(L, [], ccx, ccz, 0, (x, z) => g.heightAt(x, z));
    if (!d || !d.indices.length) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(d.positions, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(d.normals, 3)); geo.setAttribute('color', new THREE.BufferAttribute(d.colors, 3)); geo.setIndex(new THREE.BufferAttribute(d.indices, 1));
    const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true;
    m.position.set(chunkOriginX(ccx) - cx, 0, chunkOriginZ(ccz) - cz); root.add(m);
  }
  return root;
}
