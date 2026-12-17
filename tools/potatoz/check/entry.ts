import * as THREE from 'three';
import { VehicleModel } from '../../../src/vehicles/VehicleModel';
import { SPECS, groundY, suspSag } from '../../../src/vehicles/VehicleSpec';

const id = (new URLSearchParams(location.search).get('id') ?? 'potatoz') as keyof typeof SPECS;
const spec = SPECS[id];
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(900, 560);
renderer.shadowMap.enabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.style.margin = '0';
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fb4c8);
const model = new VehicleModel(spec);
for (const w of model.wheels) w.pivot.position.y = spec.connY - spec.susp.rest + suspSag(spec);
model.root.position.y = -groundY(spec);
scene.add(model.root);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x4a5058, roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
scene.add(new THREE.HemisphereLight(0xffffff, 0x555566, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.position.set(6, 10, 7);
sun.castShadow = true;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);
const cam = new THREE.PerspectiveCamera(35, 900 / 560, 0.1, 100);
const views: Record<string, [number[], number[]]> = {
  front34: [[4.6, 1.9, 5.2], [0, 0.8, 0]],
  rear34: [[-4.8, 1.9, -5.0], [0, 0.8, 0]],
  side: [[8.5, 0.9, 0], [0, 0.8, 0]],
  top: [[0.01, 9, 0.01], [0, 0.8, 0]],
  front: [[0, 1.0, 8.5], [0, 0.8, 0]],
  cabin: [[2.6, 2.3, 1.6], [0, 1.0, -0.2]],
};
(window as any).view = (n: string) => {
  const [p, t] = views[n];
  cam.position.set(p[0], p[1], p[2]);
  cam.lookAt(t[0], t[1], t[2]);
  renderer.render(scene, cam);
};
(window as any).ready = true;
(window as any).info = () => {
  const b = new THREE.Box3().setFromObject(model.root);
  return JSON.stringify({ min: b.min.toArray(), max: b.max.toArray(), wheels: model.wheels.length, parts: model.parts.length });
};
