import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerBuiltinInfrastructure, getInfrastructureDef } from '../engineering';

/**
 * Dev-only viewer: one engineering site (or a prototype structure) on a flat ground.
 * /site-viewer.html?id=waste&az=160&el=35&d=380&tx=0&ty=0&tz=0&t=4
 *   az/el/d = camera azimuth (0 = south), elevation, distance; tx..tz = target; t = seconds of animation to run first.
 */
const q = new URLSearchParams(location.search);
const num = (k: string, d: number): number => (q.has(k) ? Number(q.get(k)) : d);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = q.get('shadow') !== '0';
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbcd7ee);
scene.add(new THREE.HemisphereLight(0xdfeeff, 0x7a6a56, 2.2));
const sun = new THREE.DirectionalLight(0xfff3d6, 2.6);
sun.position.set(300, 500, 250);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
const sc = sun.shadow.camera as THREE.OrthographicCamera;
sc.left = sc.bottom = -500; sc.right = sc.top = 500; sc.far = 2000;
scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshLambertMaterial({ color: 0x7e9a66 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = num('gy', -0.05);
ground.receiveShadow = true;
scene.add(ground);

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.5, 20000);
const target = new THREE.Vector3(num('tx', 0), num('ty', 0), num('tz', 0));
const az = (num('az', 160) * Math.PI) / 180, el = (num('el', 35) * Math.PI) / 180, d = num('d', 400);
camera.position.set(target.x + Math.sin(az) * Math.cos(el) * d, target.y + Math.sin(el) * d, target.z + Math.cos(az) * Math.cos(el) * d);
camera.lookAt(target);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(target);

let update: ((dt: number) => void) | undefined;
async function load(): Promise<void> {
  const id = q.get('id') ?? 'waste';
  if (id.startsWith('mod:')) {
    // custom module: mod:<path under src>#<export name>  (export is () => THREE.Object3D)
    const [path, exp] = id.slice(4).split('#');
    const m = (await import(/* @vite-ignore */ `/src/${path}`)) as Record<string, () => THREE.Object3D>;
    scene.add(m[exp]());
    return;
  }
  registerBuiltinInfrastructure();
  const def = getInfrastructureDef(id);
  if (!def) throw new Error('no site ' + id);
  const inf = def.create();
  inf.setLabelsVisible(q.get('labels') === '1');
  scene.add(inf.root);
  update = inf.update?.bind(inf);
}
load().then(() => {
  const pre = num('t', 0);
  if (update) for (let i = 0; i < pre * 30; i++) update(1 / 30);
  let last = performance.now();
  const loop = (): void => {
    const now = performance.now();
    update?.(Math.min(0.05, (now - last) / 1000));
    last = now;
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  loop();
  (window as unknown as { __ready: boolean }).__ready = true;
}).catch((e: unknown) => { document.title = 'ERR ' + String(e); (window as unknown as { __err: string }).__err = String(e); });
