/**
 * পাহাড়ি হাইওয়ে (আলাদা প্রিভিউ পাতা: /valley.html)। মূল গেমে হাত দেওয়া হয়নি।
 * গেমের TreeAssets, RockAssets, VehicleModel ও Noise2D আবার ব্যবহার করা হয়েছে।
 */
import * as THREE from 'three';
import { Noise2D } from '../terrain/Noise';
import { mulberry32 } from '../world/Seed';
import { TreeAssets } from '../vegetation/TreeAssets';
import { RockAssets } from '../vegetation/RockAssets';
import { TreeKind, RockKind } from '../vegetation/TreeTypes';
import { VehicleModel } from '../vehicles/VehicleModel';
import { SPECS } from '../vehicles/VehicleSpec';

const LEN = 2400;
const noise = new Noise2D(41);
const rnd = mulberry32(7);
const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
const ridge = (x: number, y: number) => 1 - Math.abs(noise.noise(x, y));

const roadX = (z: number) => 38 * Math.sin(z / 170) + 16 * Math.sin(z / 67);
const roadY = (z: number) => 5 * Math.sin(z / 260);

/** উচ্চতা (রাস্তার সাপেক্ষে)। d = রাস্তার মাঝ থেকে দূরত্ব, + ডান দিক (পাহাড়ের দেয়াল), - বাঁ দিক (নদী)। */
function height(d: number, z: number): number {
  const a = Math.abs(d);
  if (a < 8) return -0.05;
  const rough = ridge(d / 55, z / 55) * 0.6 + ridge(d / 19, z / 19) * 0.28 + ridge(d / 7, z / 7) * 0.12;
  if (d > 0) {
    const near = smooth(-0.1, 0.35, noise.noise(z / 190, 3)); // কোথাও রাস্তা ঘেঁষে খাড়া পাথর
    const cliff = smooth(9, 22 + (1 - near) * 60, d) * (30 + 55 * near);
    return cliff * (0.6 + rough * 0.6) + smooth(40, 330, d) * 260 * (0.45 + rough * 0.75);
  }
  const river = -smooth(10, 34, a) * 18;
  return river + smooth(75, 420, a) * 320 * (0.35 + rough * 0.85);
}

function terrain(): THREE.Mesh {
  const ds: number[] = [];
  for (let d = -520; d <= 420; d += Math.abs(d) < 110 ? 3 : 10) ds.push(d);
  const zs = LEN / 6 + 1;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const c = new THREE.Color();
  for (let j = 0; j < zs; j++) {
    const z = -j * 6;
    for (const d of ds) {
      const h = height(d, z), a = Math.abs(d);
      const jag = a < 12 ? 0 : noise.noise(h / 11, z / 13) * 6 * smooth(12, 30, a);
      pos.push(roadX(z) + d + jag, roadY(z) + h, z);
      const strata = noise.noise(h / 17 + noise.noise(d / 60, z / 60), 9);
      c.setHSL(0.07 + strata * 0.035, 0.34 + strata * 0.2, 0.31 + noise.noise(d / 13, z / 13) * 0.12);
      if (a < 9) c.set(0x8a7d68);
      if (d < -30 && h < 45 && noise.noise(d / 40, z / 40) > -0.1) c.set(0x5d7234); // নদী-তীরের সবুজ ধাপ
      if (h > 235 + noise.noise(d / 30, z / 30) * 45) c.set(0xf2f5f8); // তুষার চূড়া
      col.push(c.r, c.g, c.b);
    }
  }
  const n = ds.length;
  for (let j = 0; j < zs - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const p = j * n + i;
      idx.push(p, p + 1, p + n, p + 1, p + n + 1, p + n);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
}

/** রাস্তা বরাবর ফিতা: d0..d1 প্রস্থ, dash দিলে ভাঙা দাগ। */
function ribbon(d0: number, d1: number, lift: number, color: number, dash = 0): THREE.Mesh {
  const pos: number[] = [];
  for (let z = 0; z > -LEN; z -= 3) {
    if (dash && Math.floor(-z / dash) % 2) continue;
    const q = (zz: number, d: number) => [roadX(zz) + d, roadY(zz) + lift, zz];
    pos.push(...q(z, d0), ...q(z, d1), ...q(z - 3, d0), ...q(z, d1), ...q(z - 3, d1), ...q(z - 3, d0));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
}

function scatter(geo: THREE.BufferGeometry, mat: THREE.Material, count: number,
  place: (m: THREE.Object3D, i: number) => void): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const o = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    o.rotation.set(0, rnd() * 6.28, 0);
    place(o, i);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.frustumCulled = false;
  return mesh;
}

export function startValley(host: HTMLElement): void {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x7d93aa);
  scene.fog = new THREE.Fog(0x8e9fb0, 250, 1100);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.3, 1600);
  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x6b5846, 2.2));
  const sun = new THREE.DirectionalLight(0xffc98a, 2.8); // বিকেলের সোনালি আলো
  sun.position.set(-220, 160, 90);
  scene.add(sun);

  scene.add(terrain(), ribbon(-5, 5, 0.05, 0x2b2d30), ribbon(-4.5, -4.3, 0.08, 0xf2b824),
    ribbon(4.3, 4.5, 0.08, 0xf2b824), ribbon(-0.09, 0.09, 0.08, 0xeeeeee, 6));

  // গাছ: debdaru = পপলারের মতো সরু লম্বা সারি; বাকিগুলো উপত্যকার ঝোপ-গাছ
  const trees = new TreeAssets();
  const tints: { mesh: THREE.InstancedMesh }[] = [];
  const grove = (kind: number, count: number, d0: number, d1: number, s: number) => {
    const mesh = scatter(trees.geometries[kind][1], trees.materialFor(kind), count, (o) => {
      let z = -rnd() * LEN;
      for (let t = 0; t < 8 && noise.noise(z / 130, d0 / 9) < -0.05; t++) z = -rnd() * LEN; // ঝাঁকে ঝাঁকে
      const d = d0 + rnd() * (d1 - d0);
      o.position.set(roadX(z) + d, roadY(z) + height(d, z) - 0.3, z);
      o.scale.setScalar(s * (0.7 + rnd() * 0.6));
    });
    tints.push({ mesh });
    scene.add(mesh);
  };
  grove(TreeKind.debdaru, 260, -11, -7.5, 1.15);
  grove(TreeKind.debdaru, 120, 6.8, 8.6, 1);
  grove(TreeKind.slender, 500, -70, -12, 1);
  grove(TreeKind.broadleaf, 350, -90, -30, 0.9);

  const rocks = new RockAssets();
  scene.add(scatter(rocks.geometries[RockKind.round][1], rocks.material, 900, (o) => {
    const z = -rnd() * LEN, d = rnd() < 0.6 ? 6.5 + rnd() * 22 : -(7 + rnd() * 30);
    o.position.set(roadX(z) + d, roadY(z) + height(d, z), z);
    o.scale.setScalar(0.3 + rnd() ** 3 * 3);
  }));

  // নদী, গার্ড রেল, বিদ্যুতের খুঁটি
  scene.add(ribbon(-68, -36, -15, 0x3f8f93));
  const box = new THREE.BoxGeometry(1, 1, 1);
  const steel = new THREE.MeshLambertMaterial({ color: 0xb9bec4 });
  scene.add(ribbon(-5.9, -5.75, 0.75, 0xb9bec4));
  const stand = (every: number, d: number, sx: number, sy: number, lift: number) =>
    scene.add(scatter(box, steel, Math.floor(LEN / every), (o, i) => {
      const z = -i * every;
      o.rotation.set(0, 0, 0);
      o.position.set(roadX(z) + d, roadY(z) + lift, z);
      o.scale.set(sx, sy, 0.16);
    }));
  stand(3, -5.85, 0.14, 0.8, 0.4);
  stand(45, 6.2, 0.22, 11, 5.5);
  stand(45, 6.2, 2.2, 0.14, 10.6);

  const cars = (['jeep', 'sedan', 'truck', 'bus', 'pickup'] as const).map((id, i) => {
    const m = new VehicleModel(SPECS[id]);
    const lift = -new THREE.Box3().setFromObject(m.root).min.y; // চাকা রাস্তায় বসাতে
    scene.add(m.root);
    return { m, lift, z: -90 - i * 210, dir: i % 2 ? 1 : -1, v: 9 + i };
  });

  let autumn = false, paused = false, camZ = -20;
  const tint = () => {
    const c = new THREE.Color();
    for (const { mesh } of tints) {
      for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, autumn ? c.setRGB(2.6, 1.2 + (i % 5) * 0.14, 0.35) : c.setRGB(1, 1, 1));
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  };
  tint();

  const hud = document.createElement('div');
  hud.style.cssText = 'position:fixed;left:8px;top:8px;display:flex;gap:6px';
  const button = (text: string, fn: () => void) => {
    const b = document.createElement('button');
    b.textContent = text;
    b.style.cssText = 'padding:10px 14px;border:0;border-radius:8px;background:rgba(0,0,0,.65);color:#fff';
    b.onclick = fn;
    hud.appendChild(b);
  };
  button('শরৎ / গ্রীষ্ম', () => { autumn = !autumn; tint(); });
  button('থামো / চলো', () => { paused = !paused; });
  host.appendChild(hud);

  const resize = () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  resize();

  const timer = new THREE.Timer();
  renderer.setAnimationLoop((now) => {
    timer.update(now);
    const dt = Math.min(timer.getDelta(), 0.05);
    if (!paused) camZ -= 11 * dt;
    if (camZ < -LEN + 500) camZ = -20;
    camera.position.set(roadX(camZ) + 2, roadY(camZ) + 3.4, camZ);
    camera.lookAt(roadX(camZ - 60), roadY(camZ - 60) + 17, camZ - 60);
    for (const car of cars) {
      if (!paused) car.z += car.dir * car.v * dt;
      if (car.z > 0) car.z = -LEN + 10;
      if (car.z < -LEN + 10) car.z = 0;
      // বাঁ-হাতি ট্রাফিক; মডেলের সামনে = +Z
      const x = roadX(car.z) + car.dir * 2.3;
      car.m.root.position.set(x, roadY(car.z) + car.lift, car.z);
      car.m.root.lookAt(roadX(car.z + car.dir * 4) + car.dir * 2.3, roadY(car.z + car.dir * 4) + car.lift, car.z + car.dir * 4);
    }
    renderer.render(scene, camera);
  });
}
