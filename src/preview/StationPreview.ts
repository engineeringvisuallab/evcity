// Dev-only: one station (platform slabs, tracks, stairs + foot overbridge boxes, StationArchitecture) on its terrain.
// site-viewer.html?id=mod:preview/StationPreview.ts%23station&st=central&gy=-400
import * as THREE from 'three';
import { TerrainGenerator } from '../terrain/TerrainGenerator';
import { Config } from '../core/Config';
import { RAIL_DESIGN as D } from '../rail/RailPlan';
import { stationAccesses, stationFobs, type AccessBox } from '../rail/StationAccess';
import { buildStationArchitecture } from '../rail/StationArchitecture';

export function station(): THREE.Object3D {
  const q = new URLSearchParams(location.search);
  const g = new TerrainGenerator(Config.world.seed) as unknown as { rail: any; heightAt(x: number, z: number): number };
  const rail = g.rail;
  const st = rail.stations.find((s: any) => s.id === (q.get('st') ?? 'central'));
  const ga = (x: number, z: number): number => g.heightAt(x, z);
  const root = new THREE.Group();
  const mats: Record<string, THREE.Material> = { tread: new THREE.MeshLambertMaterial({ color: 0xb8b6b0 }), wall: new THREE.MeshLambertMaterial({ color: 0x9a9a96 }), post: new THREE.MeshLambertMaterial({ color: 0x444a50 }), roof: new THREE.MeshLambertMaterial({ color: 0x5d6770 }), sign: new THREE.MeshLambertMaterial({ color: 0x1f5fbf }) };
  const addBox = (k: AccessBox): void => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(k.hw * 2, k.hh * 2, k.hl * 2), mats[k.kind]);
    m.position.set(k.x, k.y, k.z); m.rotation.y = Math.atan2(k.ax, k.az); m.castShadow = m.receiveShadow = true; root.add(m);
  };
  for (const a of stationAccesses(rail, ga)) if (a.station === st.id) a.boxes.forEach(addBox);
  for (const f of stationFobs(rail, ga)) if (f.station === st.id) f.boxes.forEach(addBox);
  const half = D.trackSpacing / 2;
  st.arrivals.forEach((ar: any) => {
    const e = rail.edges.find((x: any) => x.id === ar.edgeId);
    const sgn = ar.end === 'a' ? 1 : -1, s0 = ar.end === 'a' ? 0 : e.length;
    const p = rail.pointAt(e, s0 + sgn * (12 + D.platform / 2));
    const ang = Math.atan2(p.dx, p.dz);
    for (const sg of [-1, 1]) {
      const lat = sg * (half + 1.7 + 2.25);
      const m = new THREE.Mesh(new THREE.BoxGeometry(4.5, st.elevated ? 3 : 1, D.platform), mats.tread);
      m.position.set(p.x - p.dz * lat, st.level + 0.96 - (st.elevated ? 1.5 : 0.5), p.z + p.dx * lat); m.rotation.y = ang; m.receiveShadow = true; root.add(m);
      const t = new THREE.Mesh(new THREE.BoxGeometry(3, 0.4, D.platform + 60), new THREE.MeshLambertMaterial({ color: 0x5a4a3a }));
      t.position.set(p.x - p.dz * sg * half, st.level - 0.1, p.z + p.dx * sg * half); t.rotation.y = ang; root.add(t);
    }
    if (st.elevated) { const d = new THREE.Mesh(new THREE.BoxGeometry(2 * (half + 1.7 + 4.5), 1.5, D.platform + 60), mats.wall); d.position.set(p.x, st.level - 1.6, p.z); d.rotation.y = ang; root.add(d); }
  });
  root.add(buildStationArchitecture(rail, ga));
  const S = 520, N = 130;
  const tg = new THREE.PlaneGeometry(S, S, N, N); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i) + st.x, z = tp.getZ(i) + st.z; tp.setXYZ(i, x, ga(x, z), z); }
  tg.computeVertexNormals();
  const tm = new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ color: 0x7e9a66 })); tm.receiveShadow = true; root.add(tm);
  const ai = Number(q.get('a') ?? -1);
  if (ai >= 0) { const ar = st.arrivals[ai]; const e = rail.edges.find((x: any) => x.id === ar.edgeId); const sgn = ar.end === 'a' ? 1 : -1, s0 = ar.end === 'a' ? 0 : e.length; const p = rail.pointAt(e, s0 + sgn * (12 + D.platform / 2)); const qq = Number(q.get('q') ?? 0); root.position.set(-(p.x + p.dx * qq), -st.level, -(p.z + p.dz * qq)); console.log('dir', p.dx, p.dz); }
  else root.position.set(-st.x, -st.level, -st.z);
  return root;
}
