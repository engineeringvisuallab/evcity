// SELL HUBS (2026-12-19): the small bazaars / hats where the load of a pickup is sold (FishMarket.ts EXTRA_HUBS, one at every town and village seed of the map).
// This file moves every hub onto a real road (snapHubs) and builds what the player sees: a tall sign board and a few stalls beside the road. The stalls are drawn
// only while the player is within ~700 m (a small group of boxes each: no physics, no collision, like the fish vans of FishTrade.ts). Hubs also give the minimap its markers.
import * as THREE from 'three';
import { EXTRA_HUBS, SELL_HUBS, snapHubs, type FishMarketSpot, type HubRoad } from '../hunting/FishMarket';

export interface SellHubDeps {
  root: THREE.Object3D; // world.root (absolute world coordinates)
  roads: HubRoad[];
  heightAt: (x: number, z: number) => number;
}

const SHOW = 700;
const HIDE = 900;

const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(0.1, 0.12, 1, 6);
const matPost = new THREE.MeshLambertMaterial({ color: 0x4b3a2a });
const matTable = new THREE.MeshLambertMaterial({ color: 0x9a7b52 });
const matFish = new THREE.MeshLambertMaterial({ color: 0x4fc3f7 });
const matMeat = new THREE.MeshLambertMaterial({ color: 0xb23a3a });
const matVeg = new THREE.MeshLambertMaterial({ color: 0x5fa845 });
const roofMats = [0xc62828, 0x1565c0, 0xf9a825, 0x2e7d32].map((c) => new THREE.MeshLambertMaterial({ color: c }));

function signTexture(name: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0d3b66'; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = '#ffd21f'; g.lineWidth = 8; g.strokeRect(6, 6, 500, 148);
  g.fillStyle = '#ffd21f'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 30px sans-serif'; g.fillText('🐟 আড়ত · মাংস · মাছ 🥩', 256, 40);
  g.fillStyle = '#fff';
  let size = 46;
  g.font = `800 ${size}px sans-serif`;
  while (g.measureText(name).width > 470 && size > 20) { size -= 2; g.font = `800 ${size}px sans-serif`; }
  g.fillText(name, 256, 102);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface Shown { g: THREE.Group; tex: THREE.Texture; mat: THREE.Material; geo: THREE.BufferGeometry }

export class SellHubs {
  /** Hubs that found no ordinary road within 450 m (they are dropped). */
  readonly lost: string[];
  private readonly shown = new Map<string, Shown>();
  private t = 0;

  constructor(private readonly d: SellHubDeps) {
    this.lost = snapHubs(EXTRA_HUBS, d.roads, d.heightAt);
    if (this.lost.length) {
      // a hub that no vehicle can drive to is of no use: it is taken out of the game (a console note says which)
      console.warn('[SellHubs] no ordinary road within 450 m, hub dropped:', this.lost.join(', '));
      for (const list of [EXTRA_HUBS, SELL_HUBS]) for (let i = list.length - 1; i >= 0; i--) if (this.lost.includes(list[i].id)) list.splice(i, 1);
    }
  }

  /** Every hub, for the minimap. */
  markers(): { x: number; z: number }[] { return EXTRA_HUBS.map((h) => ({ x: h.x, z: h.z })); }

  private build(h: FishMarketSpot): Shown {
    const g = new THREE.Group();
    const side = h.side ?? { nx: 0, nz: 1, off: 12 };
    const tx = -side.nz, tz = side.nx; // along the road
    const yaw = Math.atan2(-side.nx, -side.nz); // the boards face the road
    const at = (along: number, back: number): THREE.Vector3 => {
      const x = h.x + side.nx * (side.off + back) + tx * along, z = h.z + side.nz * (side.off + back) + tz * along;
      return new THREE.Vector3(x, this.d.heightAt(x, z), z);
    };
    const put = (geo: THREE.BufferGeometry, mat: THREE.Material, p: THREE.Vector3, sx: number, sy: number, sz: number, y0: number, ry = yaw): THREE.Mesh => {
      const m = new THREE.Mesh(geo, mat);
      m.scale.set(sx, sy, sz);
      m.position.set(p.x, p.y + y0 + sy / 2, p.z);
      m.rotation.y = ry;
      g.add(m);
      return m;
    };
    // the sign: two posts and a board, 6 m high so it is seen from far away
    const tex = signTexture(h.bn);
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    for (const a of [-2.6, 2.6]) put(cyl, matPost, at(a, 0), 1, 6.4, 1, 0);
    const bp = at(0, 0);
    const geo = new THREE.PlaneGeometry(5.6, 1.75);
    const board = new THREE.Mesh(geo, mat);
    board.position.set(bp.x, bp.y + 5.5, bp.z);
    board.rotation.y = yaw;
    g.add(board);
    // three stalls behind the sign: fish crates, meat hooks, vegetables
    const goods = [matFish, matMeat, matVeg];
    for (let i = 0; i < 3; i++) {
      const p = at((i - 1) * 6.2, 4.5);
      put(box, matTable, p, 3.4, 0.9, 1.5, 0);
      put(box, goods[i], p, 3.0, 0.3, 1.1, 0.9);
      for (const a of [-1.6, 1.6]) put(cyl, matPost, new THREE.Vector3(p.x + tx * a, p.y, p.z + tz * a), 1, 2.6, 1, 0);
      put(box, roofMats[(i + h.id.length) % roofMats.length], p, 3.9, 0.14, 2.3, 2.6);
    }
    this.d.root.add(g);
    return { g, tex, mat, geo };
  }

  /** Every frame: stalls appear within 700 m of the player and go away beyond 900 m. */
  update(dt: number, px: number, pz: number): void {
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.8;
    for (const h of EXTRA_HUBS) {
      const dist = Math.hypot(h.x - px, h.z - pz);
      const on = this.shown.get(h.id);
      if (!on && dist < SHOW) this.shown.set(h.id, this.build(h));
      else if (on && dist > HIDE) { this.free(on); this.shown.delete(h.id); }
    }
  }

  dispose(): void {
    for (const on of this.shown.values()) this.free(on);
    this.shown.clear();
  }

  private free(on: Shown): void {
    on.g.removeFromParent();
    on.tex.dispose();
    on.mat.dispose();
    on.geo.dispose();
  }
}
