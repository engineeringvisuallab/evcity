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

function height(d: number, z: number): number {
  const a = Math.abs(d);
  if (a < 8) return -0.05;
  const wz = z + noise.noise(d / 70, z / 70) * 35; // ক্ষয়ের নালাগুলো আঁকাবাঁকা
  const gully = ridge(wz / 48, d / 260) ** 3 * 26 + ridge(wz / 17, d / 90) ** 3 * 8;
  const big = noise.noise(d / 150, z / 150), fine = noise.noise(d / 14, z / 14) * 4;
  if (d > 0) {
    const near = smooth(-0.3, 0.25, noise.noise(z / 210, 3));
    const cliff = smooth(9, 24 + (1 - near) * 55, d) * (45 + 75 * near);
    const up = smooth(35, 290, d);
    return cliff + up * (230 + big * 130) + (fine - gully) * smooth(12, 60, d);
  }
  const up = smooth(70, 330, a);
  return -smooth(10, 34, a) * 18 + up * (290 + big * 170) + (fine - gully) * up;
}

/** পাহাড়ের গায়ে প্রতি পিক্সেলে পাথরের স্তর, ফাটল ও উঁচু-নিচু (রাস্তার অংশ বাদে)। */
function rockSkin(m: THREE.MeshLambertMaterial): THREE.MeshLambertMaterial {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `varying vec3 vW;
float hs(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x), mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x), f.y),
             mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x), mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x), f.y), f.z); }
float rockH(vec3 p){ return vn(p*vec3(.09,.04,.09))*4.0 + (1.0-abs(vn(p*vec3(.3,.12,.3))*2.0-1.0))*1.8 + vn(p*.8)*.2; }
` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float rh = rockH(vW);
        float band = vn(vec3(vW.x*.012, (vW.y + vW.z*.35 + vn(vW*.03)*25.0)*.09, vW.z*.012));
        diffuseColor.rgb *= mix(vec3(.55,.55,.6), vec3(1.4,1.12,.82), smoothstep(.3,.72,band)) * (.45 + rh*.17);`)
      .replace('#include <normal_fragment_maps>', `
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
        vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1);
        float hh = rockH(vW);
        normal = normalize(abs(det)*normal - sign(det)*(dFdx(hh)*r1 + dFdy(hh)*r2)*.8);`);
  };
  return m;
}

function terrain(): THREE.Mesh {
  const ds: number[] = [];
  for (let d = -480; d <= 400; d += Math.abs(d) < 70 ? 2.5 : Math.abs(d) < 200 ? 6 : 14) ds.push(d);
  const zs = LEN / 5 + 1;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const c = new THREE.Color();
  for (let j = 0; j < zs; j++) {
    const z = -j * 5;
    for (const d of ds) {
      const h = height(d, z), a = Math.abs(d);
      // খাড়া পাথরের গায়ে বের হয়ে থাকা স্তম্ভ ও খাঁজ
      let x = d + (ridge(z / 38, h / 80) ** 2 * -14 + noise.noise(z / 11, h / 9) * 4) * smooth(10, 26, a);
      if (d > 9) x = Math.max(x, 8);
      pos.push(roadX(z) + x, roadY(z) + h, z);
      c.setHSL(0.065 + noise.noise(d / 90, z / 90) * 0.035, 0.42, 0.34 + noise.noise(h / 40, z / 80) * 0.1);
      if (a < 9) c.set(0x8a7d68);
      if (d < -30 && h < 55 && noise.noise(d / 40, z / 40) > -0.2) c.set(0x66802c);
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
  return new THREE.Mesh(g, rockSkin(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
}

/** দূরের বরফঢাকা পাহাড় (ক্যামেরার সাথে সরে)। */
function massif(): THREE.Mesh {
  const g = new THREE.PlaneGeometry(2200, 650, 220, 80);
  const p = g.attributes.position, col: number[] = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = p.getY(i) / 650 + 0.5;
    const top = 250 + ridge(x / 260, 1) ** 2 * 260 + ridge(x / 70, 4) * 50 + smooth(0, 500, Math.abs(x)) * 80;
    const rib = ridge(x / 90 + t * 1.6, t * 2) ** 2;
    const y = t * top;
    p.setXYZ(i, x, y - 40, (1 - t) * 260 + rib * 80);
    c.set(y > 330 + noise.noise(x / 25, y / 25) * 60 - rib * 70 ? 0xf4f7fb : 0x6d5f5c);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, rockSkin(new THREE.MeshLambertMaterial({ vertexColors: true })));
}

/** মেঘলা আকাশ। */
function sky(): THREE.Mesh {
  return new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 v;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec3 d = normalize(v); vec2 q = d.xz/(d.y+.25)*2.2;
        float c = n(q)*.5 + n(q*2.3)*.3 + n(q*5.1)*.2;
        vec3 col = mix(vec3(.50,.62,.74), vec3(.07,.18,.36), smoothstep(0.0,.7,d.y));
        col = mix(col, mix(vec3(.28,.30,.34), vec3(.85,.80,.74), smoothstep(.55,.8,c)), smoothstep(.42,.68,c));
        gl_FragColor = vec4(col,1.0); }`,
  }));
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  scene.fog = new THREE.Fog(0x8798ac, 250, 2000);
  const camera = new THREE.PerspectiveCamera(64, 1, 0.3, 2600);
  scene.add(new THREE.HemisphereLight(0xb9ccee, 0x5a4636, 1.7));
  const sun = new THREE.DirectionalLight(0xffbd70, 4.2); // বিকেলের সোনালি আলো
  sun.position.set(-220, 130, 120);
  scene.add(sun);

  const far = massif(), dome = sky();
  scene.add(far, dome, terrain(), ribbon(-5, 5, 0.05, 0x2b2d30), ribbon(-4.5, -4.3, 0.08, 0xf2b824),
    ribbon(4.3, 4.5, 0.08, 0xf2b824), ribbon(-0.09, 0.09, 0.08, 0xeeeeee, 6));

  // গাছ: debdaru = পপলারের মতো সরু লম্বা সারি; বাকিগুলো উপত্যকার ঝোপ-গাছ
  const trees = new TreeAssets();
  const tints: { mesh: THREE.InstancedMesh }[] = [];
  const grove = (kind: number, count: number, d0: number, d1: number, s: number) => {
    const mesh = scatter(trees.geometries[kind][Math.abs(d0) < 14 ? 0 : 1], trees.materialFor(kind), count, (o) => {
      let z = -rnd() * LEN;
      for (let t = 0; t < 8 && noise.noise(z / 130, d0 / 9) < -0.05; t++) z = -rnd() * LEN; // ঝাঁকে ঝাঁকে
      const d = d0 + rnd() * (d1 - d0);
      o.position.set(roadX(z) + d, roadY(z) + height(d, z) - 0.3, z);
      const k = s * (0.7 + rnd() * 0.6);
      o.scale.setScalar(k);
    });
    tints.push({ mesh });
    scene.add(mesh);
  };
  // গেমের আসল গাছ, সমান মাপে (চ্যাপ্টা বা সরু করা হয়নি): debdaru দেখতে পপলারের মতো
  grove(TreeKind.debdaru, 190, -13, -8.5, 1.8);
  grove(TreeKind.debdaru, 40, 8, 10, 1.5);
  grove(TreeKind.debdaru, 500, -80, -14, 1.6);
  grove(TreeKind.vase, 350, -85, -16, 0.8);
  grove(TreeKind.broadleaf, 350, -115, -28, 0.8);
  grove(TreeKind.shrub, 500, -34, -8, 1.2);

  // নদীর ওপারের ধাপে গ্রামের ঘর
  const house = new THREE.BoxGeometry(1, 1, 1), roof = new THREE.ConeGeometry(0.8, 1, 4);
  const spots = Array.from({ length: 50 }, () => { const z = -rnd() * LEN, d = -(75 + rnd() * 30); return { z, x: roadX(z) + d, y: roadY(z) + height(d, z) }; });
  for (const [geo, color, up, h] of [[house, 0xd9cdb8, 1.5, 3], [roof, 0xa8402f, 4, 2]] as const)
    scene.add(scatter(geo, new THREE.MeshLambertMaterial({ color }), spots.length, (o, i) => {
      o.rotation.set(0, Math.PI / 4, 0);
      o.position.set(spots[i].x, spots[i].y + up, spots[i].z);
      o.scale.set(5, h, 5);
    }));

  const rocks = new RockAssets();
  scene.add(scatter(rocks.geometries[RockKind.slab][0], rocks.material, 1400, (o) => {
    const z = -rnd() * LEN, d = rnd() < 0.6 ? 7 + rnd() * 14 : -(7 + rnd() * 30);
    o.position.set(roadX(z) + d, roadY(z) + height(d, z), z);
    o.rotation.set(rnd() - 0.5, rnd() * 6.28, rnd() - 0.5);
    o.scale.setScalar(0.25 + rnd() ** 4 * 2.2);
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
    if (camZ < -LEN + 700) camZ = -20;
    camera.position.set(roadX(camZ) + 2, roadY(camZ) + 3.4, camZ);
    camera.lookAt(roadX(camZ - 60), roadY(camZ - 60) + 21, camZ - 60);
    far.position.set(roadX(camZ - 900), 0, camZ - 1100);
    dome.position.copy(camera.position);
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
