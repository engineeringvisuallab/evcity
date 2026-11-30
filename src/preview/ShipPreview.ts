import * as THREE from 'three';
import { ContainerShipModel } from '../ships/ContainerShipModel';
import { ShipModel } from '../ships/ShipModel';
import type { ShipLike } from '../ships/ShipTypes';
import { SHIPS, SHIP_KINDS, type ShipKind } from '../ships/ShipSpec';
import type { WalkState } from '../ships/ShipInterior';

/**
 * Dev-only viewer for the ship models (not part of the game build). Open /preview-ships.html while `npm run dev` is running.
 * Drag = turn, wheel = zoom, buttons = pick a ship (grey button = model not built yet).
 * "Bhitore dhuko" = walk inside (SH-2): W A S D move, Shift run, drag = look, Esc / same button = back to the outside view. Stairs: walk up the ramp.
 */
export function startShipPreview(host: HTMLElement): void {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;touch-action:none';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbcd7ee);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 6000);
  scene.add(new THREE.HemisphereLight(0xdfeeff, 0x4a6a80, 0.9 * Math.PI));
  const sun = new THREE.DirectionalLight(0xfff3d6, 1.4);
  sun.position.set(180, 300, 120);
  scene.add(sun);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshLambertMaterial({ color: 0x2c6a8f }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.05;
  scene.add(sea);

  const hud = document.createElement('div');
  hud.style.cssText = 'position:fixed;left:8px;top:8px;padding:8px 12px;border-radius:10px;background:rgba(0,0,0,.6);color:#fff;font:14px Arial,sans-serif;max-width:70vw';
  host.appendChild(hud);
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:8px;right:8px;top:64px;display:flex;gap:6px;flex-wrap:wrap';
  host.appendChild(bar);

  let model: ShipLike | null = null;
  let walk: (WalkState & { yaw: number; pitch: number }) | null = null;
  const keys: Record<string, boolean> = {};
  window.addEventListener('keydown', (e: KeyboardEvent) => { keys[e.key.toLowerCase()] = true; if (e.key === 'Escape') walk = null; });
  window.addEventListener('keyup', (e: KeyboardEvent) => { keys[e.key.toLowerCase()] = false; });
  const view = { yaw: 0.9, pitch: 0.22, dist: 300 };
  const show = (k: ShipKind): void => {
    const spec = SHIPS[k];
    if (model) {
      scene.remove(model.root);
      model.dispose();
      model = null;
    }
    hud.textContent = `${spec.nameBn} · ${spec.nameEn} · ${spec.L} m × ${spec.B} m, draft ${spec.draft} m` + (spec.built ? '' : ' · (model SH-1 e ekhono hoy ni)');
    if (!spec.built) return;
    model = spec.id === 'container' ? new ContainerShipModel(spec) : new ShipModel(spec, { hollow: true });
    walk = null;
    scene.add(model.root);
    view.dist = spec.L * 1.6;
  };
  for (const k of SHIP_KINDS) {
    const b = document.createElement('button');
    b.textContent = SHIPS[k].nameEn;
    b.style.cssText = `padding:6px 10px;border:0;border-radius:8px;font:13px Arial;cursor:pointer;background:${SHIPS[k].built ? '#fff' : '#9aa'}`;
    b.onclick = (): void => show(k);
    bar.appendChild(b);
  }
  const wb = document.createElement('button');
  wb.textContent = 'Bhitore dhuko (walk)';
  wb.style.cssText = 'padding:6px 10px;border:0;border-radius:8px;font:13px Arial;cursor:pointer;background:#ffd24a';
  wb.onclick = (): void => {
    if (walk) { walk = null; return; }
    if (!model?.interior) return;
    walk = { ...model.interior.entry('port'), yaw: -Math.PI / 2, pitch: 0 };
  };
  bar.appendChild(wb);
  show('cruise');

  let drag = false;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e: PointerEvent) => { drag = true; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointerup', () => { drag = false; });
  el.addEventListener('pointermove', (e: PointerEvent) => {
    if (!drag) return;
    if (walk) {
      walk.yaw -= e.movementX * 0.004;
      walk.pitch = Math.max(-1.3, Math.min(1.3, walk.pitch - e.movementY * 0.004));
      return;
    }
    view.yaw -= e.movementX * 0.005;
    view.pitch = Math.max(-0.1, Math.min(1.4, view.pitch + e.movementY * 0.005));
  });
  el.addEventListener('wheel', (e: WheelEvent) => { view.dist = Math.max(20, Math.min(2000, view.dist * (e.deltaY > 0 ? 1.1 : 0.9))); e.preventDefault(); }, { passive: false });

  const resize = (): void => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();
  let last = performance.now();
  const loop = (): void => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (walk && model?.interior) {
      const sp = (keys['shift'] ? 7 : 3.5) * dt;
      const f = (keys['w'] || keys['arrowup'] ? 1 : 0) - (keys['s'] || keys['arrowdown'] ? 1 : 0);
      const r = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
      // heading yaw: forward = (sin yaw, cos yaw) in x, z; right = (-cos yaw, sin yaw)... (camera looks along +z at yaw 0, so right = -x)
      const fx = Math.sin(walk.yaw), fz = Math.cos(walk.yaw);
      const dx = fx * f - fz * r, dz = fz * f + fx * r;
      const n = model.interior.move(walk, walk.x + dx * sp, walk.z + dz * sp);
      walk.x = n.x; walk.y = n.y; walk.z = n.z; walk.deck = n.deck;
      camera.position.set(walk.x, walk.y + 1.7, walk.z);
      camera.lookAt(walk.x + fx * Math.cos(walk.pitch), walk.y + 1.7 + Math.sin(walk.pitch), walk.z + fz * Math.cos(walk.pitch));
      hud.textContent = `Bhitore · deck ${walk.deck} · W A S D hnata, Shift dour, drag = dekha, Esc = bahire`;
      camera.near = 0.1;
    } else {
      camera.near = 0.5;
      const ty = model ? model.topY * 0.35 : 0;
      camera.position.set(Math.sin(view.yaw) * Math.cos(view.pitch) * view.dist, ty + Math.sin(view.pitch) * view.dist, Math.cos(view.yaw) * Math.cos(view.pitch) * view.dist);
      camera.lookAt(0, ty, 0);
    }
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  loop();
}
