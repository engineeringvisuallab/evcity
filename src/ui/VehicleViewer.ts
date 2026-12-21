// N menu 3D viewer: a dark studio with its own small renderer. It builds its OWN VehicleModel (no physics, nothing in the game world is
// touched), so the player can turn the vehicle round, zoom, try body colours and then call it with that colour.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { VehicleModel } from '../vehicles/VehicleModel';
import { SPECS, suspSag, groundY, type VehicleId } from '../vehicles/VehicleSpec';
import { VEHICLE_PAINTS } from '../vehicles/VehiclePaints';
import { UI_FONT } from './theme';

export interface ViewerItem {
  /** A VehicleSpec id, or one without a 3D model here (helicopter, speedboat): it can only be called. */
  id: string;
  label: string;
}

const GOLD = '#d4be94';
const STORE = 'evc-vehicle-paint';

/** Chosen colour per vehicle id (kept between visits when the browser allows it). */
function loadPaints(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

export class VehicleViewer {
  private root = document.createElement('div');
  private stage = document.createElement('div');
  private title = document.createElement('div');
  private list = document.createElement('div');
  private swatches = document.createElement('div');
  private paintName = document.createElement('div');
  private note = document.createElement('div');
  private turnBtn: HTMLButtonElement;

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  private envTex: THREE.Texture | null = null;
  private model: VehicleModel | null = null;
  private raf = 0;
  private index = 0;
  private paints = loadPaints();

  private yaw = 0.8;
  private pitch = 0.22;
  private zoom = 1;
  private radius = 3;
  private turntable = true;
  private pointers = new Map<number, { x: number; y: number }>();
  private last = 0;

  constructor(
    parent: HTMLElement,
    private items: ViewerItem[],
    private onCall: (id: string) => void,
    private onExit: () => void,
  ) {
    Object.assign(this.root.style, {
      position: 'fixed', inset: '0', zIndex: '86', display: 'none', flexDirection: 'column', pointerEvents: 'auto', color: '#fff',
      fontFamily: UI_FONT, background: 'radial-gradient(120% 90% at 50% 40%,#33363d 0%,#14161b 55%,#08090c 100%)',
    });
    Object.assign(this.stage.style, { flex: '1', position: 'relative', minHeight: '0', touchAction: 'none', cursor: 'grab' });
    Object.assign(this.title.style, {
      position: 'absolute', left: '24px', top: '18px', fontSize: '30px', fontWeight: '700', pointerEvents: 'none', textShadow: '0 2px 12px #000',
    });
    this.stage.appendChild(this.title);
    // big < > buttons on both sides of the vehicle
    for (const [d, sign, label] of [[-1, '‹', 'আগের গাড়ি'], [1, '›', 'পরের গাড়ি']] as const) {
      const b = this.button(sign, () => this.step(d));
      b.title = label;
      b.setAttribute('aria-label', label);
      Object.assign(b.style, {
        position: 'absolute', top: '50%', transform: 'translateY(-50%)', [d < 0 ? 'left' : 'right']: 'clamp(8px,12vw,240px)', zIndex: '1',
        width: '56px', height: '72px', padding: '0 0 6px', borderRadius: '16px', font: `400 48px/1 ${UI_FONT}`, color: GOLD, touchAction: 'manipulation',
      });
      b.addEventListener('pointerdown', (e) => e.stopPropagation()); // a press on the button must not start turning the vehicle
      this.stage.appendChild(b);
    }

    const dock = document.createElement('div');
    Object.assign(dock.style, {
      margin: '0 12px 12px', padding: '12px', borderRadius: '18px', background: 'rgba(18,20,26,.92)', border: '1px solid rgba(255,255,255,.1)',
      display: 'flex', flexDirection: 'column', gap: '10px', boxShadow: '0 16px 50px rgba(0,0,0,.5)',
    });
    this.list.style.cssText = 'display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;scrollbar-width:thin;scrollbar-color:rgba(212,190,148,.5) transparent;';
    items.forEach((it, i) => this.list.appendChild(this.button(it.label, () => this.show(i))));

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;align-items:center;';
    this.swatches.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;';
    Object.assign(this.paintName.style, { fontSize: '13px', color: GOLD, minWidth: '130px' });
    const spacer = document.createElement('div');
    spacer.style.flex = '1';
    this.turnBtn = this.button('⟳ ঘোরানো', () => { this.turntable = !this.turntable; this.mark(this.turnBtn, this.turntable); });
    this.mark(this.turnBtn, true);
    const call = this.button('গাড়ি ডাকুন (Enter)', () => this.call());
    this.mark(call, true);
    row.append(this.swatches, this.paintName, spacer, this.turnBtn, this.button('✕ বন্ধ (N)', () => this.onExit()), call);
    Object.assign(this.note.style, { display: 'none', fontSize: '13px', color: '#ff9d9d' });
    dock.append(this.list, row, this.note);
    this.root.append(this.stage, dock);
    parent.appendChild(this.root);

    this.stage.addEventListener('pointerdown', this.onDown);
    this.stage.addEventListener('pointermove', this.onMove);
    this.stage.addEventListener('pointerup', this.onUp);
    this.stage.addEventListener('pointercancel', this.onUp);
    this.stage.addEventListener('wheel', this.onWheel, { passive: false });
  }

  get isOpen(): boolean {
    return this.root.style.display === 'flex';
  }

  /** Colour the player picked for this vehicle, or undefined for the factory colour. */
  paintOf(id: string): number | undefined {
    return this.paints[id];
  }

  open(): void {
    this.root.style.display = 'flex';
    this.note.style.display = 'none';
    try {
      this.createRenderer();
    } catch {
      this.showNote('এই ডিভাইসে 3D ভিউ চালু করা গেল না।');
      return;
    }
    this.show(this.index);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  close(): void {
    if (!this.isOpen) return;
    this.root.style.display = 'none';
    cancelAnimationFrame(this.raf);
    this.pointers.clear();
    this.disposeModel();
    this.scene?.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    this.scene = null;
    this.envTex?.dispose();
    this.envTex = null;
    if (this.renderer) {
      this.renderer.domElement.remove();
      this.renderer.dispose();
      this.renderer.forceContextLoss(); // phones allow only a few WebGL contexts
      this.renderer = null;
    }
  }

  showNote(text: string): void {
    this.note.textContent = text;
    this.note.style.display = 'block';
  }

  /** Bring the vehicle on show to the player. */
  call(): void {
    this.onCall(this.items[this.index].id);
  }

  /** Next / previous vehicle (arrow keys). */
  step(d: number): void {
    this.show((this.index + d + this.items.length) % this.items.length);
  }

  dispose(): void {
    this.close();
    this.root.remove();
  }

  private button(text: string, onClick: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    Object.assign(b.style, {
      flex: '0 0 auto', padding: '8px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,.12)', cursor: 'pointer',
      background: 'rgba(255,255,255,.06)', color: '#fff', font: `600 13px ${UI_FONT}`,
    });
    b.addEventListener('click', () => { onClick(); b.blur(); });
    return b;
  }

  private mark(b: HTMLElement, on: boolean): void {
    b.style.background = on ? GOLD : 'rgba(255,255,255,.06)';
    b.style.color = on ? '#14161b' : '#fff';
  }

  private createRenderer(): void {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
    this.stage.prepend(r.domElement);
    this.renderer = r;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(r);
    const room = new RoomEnvironment();
    this.envTex = pmrem.fromScene(room, 0.04).texture;
    pmrem.dispose();
    room.dispose();
    scene.environment = this.envTex;
    scene.environmentIntensity = 0.75;
    scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a1712, 0.9));
    const key = new THREE.DirectionalLight(0xfff1dc, 2.2);
    key.position.set(5, 8, 6);
    const rim = new THREE.DirectionalLight(0xbcd0ff, 1.6);
    rim.position.set(-6, 4, -7);
    scene.add(key, rim);
    this.scene = scene;
  }

  /** Round plinth with a gold ring, sized to the vehicle. */
  private plinth = new THREE.Group();
  private buildPlinth(r: number): void {
    this.plinth.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    this.plinth.clear();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, 0.12, 72), new THREE.MeshStandardMaterial({ color: 0x15171d, metalness: 0.35, roughness: 0.62 }));
    disc.position.y = -0.065;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.94, 0.014, 8, 120), new THREE.MeshBasicMaterial({ color: 0xc5a876 }));
    ring.rotation.x = Math.PI / 2;
    this.plinth.add(disc, ring);
    this.scene?.add(this.plinth);
  }

  private disposeModel(): void {
    if (!this.model) return;
    this.model.root.removeFromParent();
    this.model.dispose();
    this.model = null;
  }

  private show(i: number): void {
    // keep the chosen name visible in the list below
    const chip = this.list.children[i] as HTMLElement | undefined;
    chip?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    this.index = i;
    this.note.style.display = 'none';
    const item = this.items[i];
    Array.from(this.list.children).forEach((c, k) => this.mark(c as HTMLElement, k === i));
    (this.list.children[i] as HTMLElement).scrollIntoView({ block: 'nearest', inline: 'nearest' });
    this.title.textContent = item.label;
    if (!this.scene) return;

    this.disposeModel();
    const base = SPECS[item.id as VehicleId] as (typeof SPECS)[VehicleId] | undefined;
    this.plinth.visible = !!base;
    if (!base) {
      this.swatches.replaceChildren();
      this.paintName.textContent = '';
      this.showNote('এটার 3D ভিউ এখানে নেই — "গাড়ি ডাকুন" চাপলেই চলে আসবে।');
      return;
    }
    const paint = this.paints[item.id];
    const spec = paint === undefined ? base : { ...base, look: { ...base.look, body: paint } };
    const model = new VehicleModel(spec);
    for (const w of model.wheels) w.pivot.position.y = spec.connY - spec.susp.rest + suspSag(spec); // loaded suspension: tyres touch the floor
    // the game's sunny-sky reflection cube would look wrong indoors: these materials are this viewer's own, so use the studio instead
    let paintable = false;
    const bodyColor = new THREE.Color(spec.look.body);
    model.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        const s = m as THREE.MeshStandardMaterial;
        if (s.color?.equals(bodyColor)) paintable = true;
        if (s.isMeshStandardMaterial && s.envMap) { s.envMap = null; s.needsUpdate = true; }
      }
    });
    model.root.position.y = -groundY(spec);
    this.scene.add(model.root);
    this.model = model;

    this.radius = Math.hypot(base.half.x, base.half.z) + 0.3;
    this.buildPlinth(this.radius * 1.12);
    this.buildSwatches(item.id as VehicleId, base.look.body, paintable);
  }

  private buildSwatches(id: VehicleId, factory: number, paintable: boolean): void {
    this.swatches.replaceChildren();
    if (!paintable) {
      this.paintName.textContent = 'এই গাড়ির রং বদলায় না';
      return;
    }
    const current = this.paints[id];
    for (const p of VEHICLE_PAINTS) {
      const on = (p.hex ?? undefined) === current;
      const b = document.createElement('button');
      b.type = 'button';
      b.title = p.name;
      b.setAttribute('aria-label', p.name);
      Object.assign(b.style, {
        width: '34px', height: '34px', borderRadius: '10px', cursor: 'pointer', background: `#${(p.hex ?? factory).toString(16).padStart(6, '0')}`,
        border: on ? `2px solid ${GOLD}` : '1px solid rgba(255,255,255,.25)', boxShadow: on ? '0 0 0 2px rgba(212,190,148,.35)' : 'none',
      });
      b.textContent = p.hex === null ? '★' : '';
      b.style.color = '#fff';
      b.addEventListener('click', () => {
        if (p.hex === null) delete this.paints[id];
        else this.paints[id] = p.hex;
        try {
          localStorage.setItem(STORE, JSON.stringify(this.paints));
        } catch {
          /* private mode: the colour is kept until the page is closed */
        }
        this.show(this.index);
      });
      this.swatches.appendChild(b);
    }
    this.paintName.textContent = VEHICLE_PAINTS.find((p) => (p.hex ?? undefined) === current)?.name ?? '';
  }

  private tick = (now: number): void => {
    if (!this.isOpen || !this.renderer || !this.scene) return;
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (this.turntable && this.pointers.size === 0) this.yaw += dt * 0.35;

    const w = this.stage.clientWidth || 1, h = this.stage.clientHeight || 1;
    const size = this.renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) {
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    // distance that keeps the whole vehicle in view on wide screens and on narrow phones
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const dist = (this.radius * 1.05 / (half * Math.min(this.camera.aspect, 1.5))) * this.zoom;
    const cp = Math.cos(this.pitch);
    this.camera.position.set(Math.sin(this.yaw) * cp * dist, Math.sin(this.pitch) * dist + 0.8, Math.cos(this.yaw) * cp * dist);
    this.camera.lookAt(0, 0.75, 0);
    this.renderer.render(this.scene, this.camera);
  };

  private onDown = (e: PointerEvent): void => {
    this.stage.setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };

  private onMove = (e: PointerEvent): void => {
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    if (this.pointers.size === 1) {
      this.yaw -= (e.clientX - p.x) * 0.008;
      this.pitch = THREE.MathUtils.clamp(this.pitch + (e.clientY - p.y) * 0.005, 0.02, 1.2);
    } else {
      const other = [...this.pointers.entries()].find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(p.x - other.x, p.y - other.y);
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (after > 1) this.zoom = THREE.MathUtils.clamp(this.zoom * (before / after), 0.6, 1.8);
    }
    p.x = e.clientX;
    p.y = e.clientY;
  };

  private onUp = (e: PointerEvent): void => {
    this.pointers.delete(e.pointerId);
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    this.zoom = THREE.MathUtils.clamp(this.zoom * (e.deltaY > 0 ? 1.08 : 0.92), 0.6, 1.8);
  };
}
