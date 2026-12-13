/**
 * মূল গেমের হাইওয়ে R4-24 এর দুই পাশে পাহাড়ি দৃশ্য। শুধু চোখে দেখার স্তর: গেমের terrain, রাস্তা ও physics বদলায় না।
 */
import * as THREE from 'three';
import type { TerrainGenerator } from '../terrain/TerrainGenerator';
import { Noise2D } from '../terrain/Noise';
import { mulberry32 } from '../world/Seed';
import { TreeAssets } from '../vegetation/TreeAssets';
import { TreeKind } from '../vegetation/TreeTypes';
import { rockSkin } from './RockSkin';

const FROM = 150, TO = 354; // R4-24 রাস্তার এই অংশটুকু
const CLEAR = 38;           // রাস্তা থেকে এত মিটারের ভেতরে পাহাড় নেই

export function addPahari(root: THREE.Object3D, terrain: TerrainGenerator): { x: number; y: number; z: number; vehicle: { id: string; yaw: number } } {
  const road = terrain.roads.roads.find((r) => r.name === 'R4-24');
  if (!road) throw new Error('R4-24 road not found');
  const noise = new Noise2D(41), rnd = mulberry32(7);
  const ridge = (x: number, y: number) => 1 - Math.abs(noise.noise(x, y));
  const smooth = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);
  const to = Math.min(TO, road.xs.length - 2);

  // যেকোনো রাস্তার কাছে পাহাড় উঠবে না (বাঁকে ভাঁজ হয়ে রাস্তা ঢাকাও আটকায়)
  const near: number[] = [];
  for (const r of terrain.roads.roads)
    for (let i = 0; i < r.xs.length; i += 2)
      if (Math.hypot(r.xs[i] - road.xs[(FROM + to) >> 1], r.zs[i] - road.zs[(FROM + to) >> 1]) < 1500) near.push(r.xs[i], r.zs[i]);
  const roadDist = (x: number, z: number) => {
    let best = 1e12;
    for (let i = 0; i < near.length; i += 2) best = Math.min(best, (x - near[i]) ** 2 + (z - near[i + 1]) ** 2);
    return Math.sqrt(best);
  };

  const group = new THREE.Group();
  group.name = 'pahari';
  const c = new THREE.Color();
  const offsets: number[] = [];
  for (let d = CLEAR - 8; d <= 380; d += d < 100 ? 5 : 14) offsets.push(d);
  for (const side of [-1, 1]) {
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    for (let i = FROM; i <= to; i++) {
      const end = smooth(0, 25, i - FROM) * smooth(0, 25, to - i); // দুই মাথায় ঢালু হয়ে মাটিতে মেশে
      for (const d of offsets) {
        const x = road.xs[i] + road.nx[i] * d * side, z = road.zs[i] + road.nz[i] * d * side;
        const a = roadDist(x, z), up = smooth(CLEAR, 290, a);
        const wx = x + noise.noise(x / 70, z / 70) * 35;
        const gully = ridge(wx / 48, z / 140) ** 3 * 26 + ridge(wx / 17, z / 60) ** 3 * 8;
        const cliff = smooth(CLEAR, CLEAR + 30, a) * 35 * smooth(-0.3, 0.3, noise.noise(x / 160, z / 160));
        const rise = (cliff + up * (190 + noise.noise(x / 150, z / 150) * 110) - gully * up) * end;
        // পেছনের কিনারা আবার নিচে নামে
        const h = terrain.heightAt(x, z) + (a < CLEAR || d > 370 ? -2 : rise * (1 - smooth(300, 370, d) * 0.6) - 1);
        pos.push(x, h, z);
        c.setHSL(0.065 + noise.noise(x / 90, z / 90) * 0.035, 0.42, 0.34 + noise.noise(h / 40, z / 80) * 0.1);
        col.push(c.r, c.g, c.b);
      }
    }
    const n = offsets.length;
    for (let j = 0; j < to - FROM; j++)
      for (let k = 0; k < n - 1; k++) {
        const p = j * n + k;
        idx.push(p, p + 1, p + n, p + 1, p + n + 1, p + n);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    group.add(new THREE.Mesh(g, rockSkin(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))));
  }

  // রাস্তার দুই ধারে গেমের নিজের debdaru গাছের সারি
  const trees = new TreeAssets(), spots: THREE.Matrix4[] = [], o = new THREE.Object3D();
  for (let i = FROM; i < to; i++)
    for (const side of [-1, 1]) {
      const d = road.halfWidth + road.shoulder + 4 + rnd() * 3;
      const x = road.xs[i] + road.nx[i] * d * side, z = road.zs[i] + road.nz[i] * d * side;
      if (terrain.roads.roadHeightAt(x, z) !== null || rnd() < 0.25) continue;
      o.position.set(x, terrain.heightAt(x, z) - 0.3, z);
      o.rotation.y = rnd() * 6.28;
      o.scale.setScalar(1.4 + rnd() * 0.6);
      o.updateMatrix();
      spots.push(o.matrix.clone());
    }
  const row = new THREE.InstancedMesh(trees.geometries[TreeKind.debdaru][0], trees.materialFor(TreeKind.debdaru), spots.length);
  spots.forEach((m, i) => row.setMatrixAt(i, m));
  row.computeBoundingSphere();
  group.add(row);
  root.add(group);

  // শুরু: অংশের মাথায়, বাঁ লেনে জিপ
  const s = FROM + 15;
  const yaw = Math.atan2(road.xs[s + 1] - road.xs[s], road.zs[s + 1] - road.zs[s]);
  const x = road.xs[s] + Math.cos(yaw) * road.halfWidth * 0.5, z = road.zs[s] - Math.sin(yaw) * road.halfWidth * 0.5;
  return { x, y: road.ys[s] + 1, z, vehicle: { id: 'jeep', yaw } };
}
