import * as THREE from 'three';
import type { InfraPart } from '../core/types';
import type { Mats } from '../core/materials';
import type { AnimSet } from '../core/anim';
import { every, flow } from '../core/anim';
import { box, cyl, pipe, pump, V } from '../core/prims';
import { L } from './layout';
import type { NMats } from './ctx';

type Pt = [number, number, number];
const vs = (pts: Pt[]): THREE.Vector3[] => pts.map((p) => V(p[0], p[1], p[2]));

/**
 * N-6: cooling. Condenser (west water box = cold in, east water box = warm out) <-> natural-draught cooling tower, make-up water intake, cold-water pumps.
 * Warm water goes up the riser, is sprayed over the fill, falls as drops and cools by evaporation (a little of it leaves as the white plume), the basin collects it,
 * the pumps send it back to the condenser. The tower's water is a third, separate circuit.
 */
export function buildCooling(m: Mats, n: NMats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'cooling';
  const T = L.tower;
  const cx = T.x, cz = T.z;
  const Z = L.hall.z;

  // ---- basin: floor, solid wall (36 blocks, also the collision), water surface
  cyl(g, 16.6, 0.3, m.concrete, cx, 0, cz, 48);
  const water = cyl(g, 15.8, 0.1, n.basin, cx, 1.0, cz, 48);
  water.name = '';
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const b = box(g, 3.4, 1.4, 0.9, m.concreteDark, cx + 16.2 * Math.cos(a), 0, cz + 16.2 * Math.sin(a));
    b.rotation.y = -a + Math.PI / 2;
  }
  // ---- legs (air inlets between them), fill packs, hyperbolic shell
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    box(g, 0.9, T.legH, 0.9, m.concrete, cx + T.r * Math.cos(a), 0, cz + T.r * Math.sin(a));
  }
  cyl(g, 10, 3.2, n.fill, cx, 3, cz, 32);
  const rt = 9.5, yt = 38;
  const c = (T.r * T.r - rt * rt) / ((T.legH - yt) * (T.legH - yt));
  const pts: THREE.Vector2[] = [];
  for (let k = 0; k <= 24; k++) {
    const y = T.legH + ((T.h - T.legH) * k) / 24;
    pts.push(new THREE.Vector2(Math.sqrt(rt * rt + (y - yt) * (y - yt) * c), y));
  }
  const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), n.towerShell);
  shell.position.set(cx, 0, cz);
  g.add(shell);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(pts[pts.length - 1].x, 0.35, 8, 48), n.towerShell);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(cx, T.h, cz);
  g.add(rim);

  // ---- distribution: riser in the middle, four spray arms, falling-water dots over the fill
  const arms = [0, 1, 2, 3].map((i) => (i * Math.PI) / 2);
  for (const a of arms) {
    pipe(g, vs([[cx, 9, cz], [cx + 8 * Math.cos(a), 9, cz + 8 * Math.sin(a)]]), 0.35, n.coolPipe);
    for (const r of [3, 5.5, 8]) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), n.blade);
      s.position.set(cx + r * Math.cos(a), 8.7, cz + r * Math.sin(a));
      g.add(s);
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const r = 4 + (i % 2) * 3;
    const x = cx + r * Math.cos(a), z = cz + r * Math.sin(a);
    flow(anim, g, vs([[x, 8.4, z], [x, 1.3, z]]), { color: 0x9fd8ff, speed: 5, spacing: 1.6, size: 0.16 });
  }

  // ---- cooling water pipes: warm out of the condenser east box -> riser; basin -> cold-water pumps -> condenser west box
  const warm: Pt[] = [[61.4, 3.5, Z], [62.2, 3.5, Z], [62.2, 3.5, -45], [cx, 3.5, -45], [cx, 3.5, cz], [cx, 9, cz]];
  pipe(g, vs(warm), 1.0, n.hotPipe);
  const cold: Pt[] = [[86, 3, -52], [30.3, 3, -52], [30.3, 3.5, Z - 2.8]];
  pipe(g, vs(cold), 1.0, n.coolPipe);
  const tubes: Pt[] = [[30.3, 3.5, Z - 2.8], [30.3, 3.5, Z], [60.7, 3.5, Z]];
  flow(anim, g, vs(warm), { color: 0xff9a4a, speed: 4, spacing: 3, size: 0.4 });
  flow(anim, g, vs(cold.slice().reverse()).reverse(), { color: 0x4cc9f0, speed: 4, spacing: 3, size: 0.4 });
  flow(anim, g, vs(tubes), { color: 0xffffff, speed: 4, spacing: 3, size: 0.25 });
  // pipe supports along the north side of the hall
  for (let x = 40; x <= 80; x += 20) box(g, 1.2, 2.6, 1.2, m.concreteDark, x, 0, -52);
  for (const x of [70, 90]) box(g, 1.2, 2.6, 1.2, m.concreteDark, x, 0, -45);
  // cold-water pumps next to the basin
  pump(g, m, 83, -53.5, 0, 0, 1.2);
  pump(g, m, 83, -56.5, 0, 0, 1.2);

  // ---- make-up water intake: trough from the east, trash screen, intake pump house
  box(g, 12, 1.6, 4, m.concreteDark, 110, 0, cz); // canal walls
  box(g, 12, 0.1, 3, n.basin, 110, 1.0, cz);
  for (let k = -3; k <= 3; k++) box(g, 0.12, 1.8, 0.4, m.steel, 115 + 0.0, 0, cz + k * 0.4); // trash screen bars
  box(g, 5, 3.2, 4, m.wall, 120, 0, cz + 6);
  box(g, 5.4, 0.3, 4.4, m.roof, 120, 3.2, cz + 6);
  flow(anim, g, vs([[122, 1.2, cz], [112, 1.2, cz], [103, 1.2, cz]]), { color: 0x4cc9f0, speed: 2.5, spacing: 2.4, size: 0.3 });

  // ---- plume: white puffs that rise from the top, grow, thin out and drift with the wind (+x)
  const plume = new THREE.Group();
  plume.name = 'fx';
  const puffs: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }[] = [];
  for (let i = 0; i < 16; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.5, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mat);
    plume.add(mesh);
    puffs.push({ mesh, mat });
  }
  g.add(plume);
  every(anim, (t) => {
    puffs.forEach((p, i) => {
      const ph = (t * 0.1 + i / puffs.length) % 1;
      const s = 3 + ph * 8;
      p.mesh.scale.setScalar(s);
      p.mesh.position.set(cx + ph * ph * 16 + Math.sin(i * 2.1) * 1.5, T.h + 1 + ph * 30, cz + Math.cos(i * 1.7) * 1.5);
      p.mat.opacity = 0.55 * (1 - ph) * Math.min(1, ph * 6);
    });
  });
  g.userData.disposables = puffs.map((p) => p.mat); // the plume's own materials: index.ts disposes them
  return { id: 'cooling', nameBn: 'Cooling Water Circuit, Cooling Tower & Make-up Intake', group: g };
}
