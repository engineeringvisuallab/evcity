import * as THREE from 'three';
import type { InfraPart } from '../core/types';
import type { Mats } from '../core/materials';
import type { AnimSet } from '../core/anim';
import { every } from '../core/anim';
import { box, building, cyl, cylH, lightPole, pipe, road, V } from '../core/prims';
import { makeSign } from '../core/Labels';
import { L } from './layout';
import type { NMats } from './ctx';

/**
 * N-7a: spent fuel building (south of the containment). Pool with fuel racks (blue glow), a fuel handling crane that moves and lowers an assembly,
 * a transfer tube to the containment, and dry storage casks on a pad to the west. Spent fuel stays under 7+ m of water for years: the water cools it and blocks the radiation.
 */
export function buildFuelBuilding(m: Mats, n: NMats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'fuel';
  const F = L.fuel, P = L.pool;
  building(g, m, { x: F.x, z: F.z, w: F.w, d: F.d, h: F.h, open: 'S', door: 'W' });
  road(g, m.asphalt, -70, 24, 70, 24, 6); // service road: fuel building, casks and the two diesel buildings
  // pool: walls, water, racks full of fuel assemblies with a blue glow at the top
  const wallT = 1.0, wh = 7;
  box(g, P.w + 2 * wallT, wh, wallT, m.concrete, P.x, 0, P.z - P.d / 2 - wallT / 2);
  box(g, P.w + 2 * wallT, wh, wallT, m.concrete, P.x, 0, P.z + P.d / 2 + wallT / 2);
  for (const s of [-1, 1]) box(g, wallT, wh, P.d, m.concrete, P.x + s * (P.w / 2 + wallT / 2), 0, P.z);
  box(g, P.w, 5.6, P.d, n.water, P.x, 0.5, P.z);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 5; j++) {
      if ((i * 7 + j * 3) % 5 === 0) continue;
      const x = P.x - 7.15 + i * 1.3, z = P.z - 2.6 + j * 1.3;
      box(g, 0.5, 4.2, 0.5, n.fuel, x, 0.6, z);
      box(g, 0.52, 0.25, 0.52, n.cherenkov, x, 4.75, z);
    }
  // transfer tube between the pool and the containment (fuel moves under water)
  cylH(g, 0.7, 12, n.vesselDark, P.x + 2, 3.5, -7.4, 'z', 12);
  // crane rails on the pool walls, bridge, trolley, mast with a hanging fuel assembly (all move)
  for (const dz of [-5.9, 5.9]) box(g, 26, 0.5, 0.6, m.steel, P.x, 7.0, P.z + dz);
  const crane = new THREE.Group();
  crane.name = 'crane';
  crane.position.set(P.x, 0, P.z);
  g.add(crane);
  box(crane, 0.9, 0.9, 12.6, m.yellow, 0, 7.5, -6.3);
  const trolley = new THREE.Group();
  trolley.position.set(0, 7.5, 0);
  crane.add(trolley);
  box(trolley, 1.8, 0.8, 1.8, m.red, 0, 0.9, 0);
  const mast = new THREE.Group();
  trolley.add(mast);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1, 8), m.steel);
  rod.position.y = -0.5;
  mast.add(rod);
  const grab = new THREE.Group();
  grab.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.2, 0.5), n.fuel));
  grab.children[0].position.y = -2.1;
  trolley.add(grab);
  every(anim, (t) => {
    crane.position.x = P.x + 7 * Math.sin(t * 0.25);
    trolley.position.z = 2.4 * Math.sin(t * 0.17);
    const len = 3.4 + 2.2 * (0.5 + 0.5 * Math.sin(t * 0.4));
    mast.scale.y = len;
    grab.position.y = -len;
  });
  // dry cask storage: concrete pad with two rows of casks
  const C = L.casks;
  box(g, 30, 0.5, 15, m.concrete, C.x, 0, C.z);
  for (let r = 0; r < 2; r++)
    for (let k = 0; k < 6; k++) {
      const x = C.x - 12.5 + k * 5, z = C.z - 3.8 + r * 7.6;
      cyl(g, 1.7, 5.5, n.shield, x, 0.5, z, 20);
      cyl(g, 1.75, 0.5, m.concreteDark, x, 6, z, 20);
      for (let v = 0; v < 4; v++) {
        const a = (v / 4) * Math.PI * 2;
        box(g, 0.5, 0.5, 0.2, m.steel, x + 1.7 * Math.cos(a), 0.7, z + 1.7 * Math.sin(a)).rotation.y = -a + Math.PI / 2;
      }
    }
  const lbl = makeSign('Dry Cask Storage', 8, 1.4);
  lbl.position.set(C.x, 8.6, C.z + 8.2);
  g.add(lbl);
  for (const x of [C.x - 14, C.x + 14]) lightPole(g, m, x, C.z + 8.5, 1);
  return { id: 'fuel', nameBn: 'Spent Fuel Pool, Fuel Crane & Dry Cask Storage', group: g };
}

/**
 * N-7b: two emergency diesel generators (each can carry the safety systems alone if all outside power is lost).
 * A test run every 40 s: the lamp turns orange, the engine shakes, black exhaust puffs rise from the stack.
 */
export function buildDiesel(m: Mats, n: NMats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'edg';
  const puffMats: THREE.Material[] = [];
  const engines: THREE.Group[] = [];
  const lamps: THREE.Mesh[] = [];
  const stacks: { x: number; z: number }[] = [];
  L.edg.forEach((E, idx) => {
    building(g, m, { x: E.x, z: E.z, w: 22, d: 12, h: 7, open: 'N', door: 'S' });
    const eng = new THREE.Group();
    eng.position.set(E.x, 0, E.z);
    g.add(eng);
    engines.push(eng);
    box(g, 16, 0.4, 3.6, m.concrete, E.x, 0.2, E.z);
    box(eng, 7, 2.4, 2.4, n.motor, -1.5, 0.6, 0);
    for (let r = -1; r <= 1; r += 2) for (let k = 0; k < 4; k++) cyl(eng, 0.4, 0.9, m.steel, -3.8 + k * 1.6, 3.0, r * 0.7, 10);
    cylH(eng, 0.5, 2, n.vesselDark, -5.6, 2.2, 0, 'x', 12); // turbocharger
    cylH(eng, 1.5, 4.5, n.generator, 3.8, 1.9, 0, 'x', 20); // generator
    box(g, 0.6, 3, 3.2, m.steel, E.x - 7.6, 0.4, E.z); // radiator
    box(g, 1.4, 2.4, 0.8, m.red, E.x + 8.5, 0.4, E.z - 4.8); // control cabinet
    // exhaust: pipe up through the roof, silencer, stack
    pipe(g, [V(E.x - 2.4, 3.6, E.z), V(E.x - 2.4, 6.4, E.z), V(E.x - 2.4, 10, E.z)], 0.35, n.vesselDark);
    cyl(g, 0.8, 2.4, n.vesselDark, E.x - 2.4, 4.8, E.z, 14);
    stacks.push({ x: E.x - 2.4, z: E.z });
    // fuel tank outside the east wall, status lamp on the road side
    cylH(g, 1.8, 7, n.condenser, E.x + 16, 1.9, E.z, 'x', 20);
    for (const dx of [-2, 2]) box(g, 0.8, 1.2, 3, m.concreteDark, E.x + 16 + dx, 0, E.z);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), n.lamp.clone());
    lamp.position.set(E.x + 9, 5.2, E.z - 6.3);
    g.add(lamp);
    lamps.push(lamp);
    puffMats.push(lamp.material as THREE.Material);
    const sign = makeSign('Emergency Diesel Generator ' + (idx === 0 ? 'A' : 'B'), 10, 1.5);
    sign.position.set(E.x, 8.6, E.z - 6.3);
    g.add(sign);
  });
  // exhaust puffs (dark), 6 per stack
  const puffs: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; s: number }[] = [];
  const fx = new THREE.Group();
  fx.name = 'fx';
  stacks.forEach((_s, si) => {
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 1, transparent: true, opacity: 0, depthWrite: false });
      puffMats.push(mat);
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat);
      fx.add(mesh);
      puffs.push({ mesh, mat, s: si });
    }
  });
  g.add(fx);
  every(anim, (t) => {
    const running = t % 40 < 16;
    engines.forEach((e, i) => {
      e.position.y = running ? 0.03 * Math.sin(t * 47 + i) : 0;
      e.position.x = L.edg[i].x + (running ? 0.02 * Math.sin(t * 53) : 0);
    });
    for (const l of lamps) {
      const mat = l.material as THREE.MeshStandardMaterial;
      mat.color.setHex(running ? 0xff8a1a : 0x22ff55);
      mat.emissive.setHex(running ? 0xff8a1a : 0x22ff55);
    }
    puffs.forEach((p, i) => {
      const st = stacks[p.s];
      const ph = (t * 0.35 + i / 6) % 1;
      p.mesh.scale.setScalar(0.5 + ph * 2.2);
      p.mesh.position.set(st.x + ph * 3, 10.5 + ph * 5, st.z);
      p.mat.opacity = running ? 0.5 * (1 - ph) : 0;
    });
  });
  g.userData.disposables = puffMats;
  return { id: 'edg', nameBn: 'Emergency Diesel Generators', group: g };
}

/**
 * N-7c: radiation zones. Rule: the closer to the reactor, the stricter. Green = supervised (admin, car park), yellow = controlled (inside the inner fence),
 * orange = radiation area (a painted line around the containment and the fuel building front), red = high radiation (inside the containment, no entry).
 * Contamination monitor portal at the fuel building door, zone legend board at the checkpoint.
 */
export function buildZones(m: Mats, n: NMats, _anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'zones';
  const R = L.reactor;
  // orange dashed line around the containment
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2;
    const d = box(g, 2.6, 0.05, 0.5, n.zoneO, R.x + 24.5 * Math.cos(a), 0.05, R.z - 24.5 * Math.sin(a));
    d.rotation.y = a;
  }
  // orange stripe in front of the fuel building, yellow stripe along the inner fence on the road side
  box(g, L.fuel.w, 0.05, 0.6, n.zoneO, L.fuel.x, 0.05, L.fuel.z + L.fuel.d / 2 + 1.2);
  // warning signs with the radiation trefoil, three around the containment
  for (const a of [Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
    const x = R.x + 26.5 * Math.cos(a), z = R.z - 26.5 * Math.sin(a);
    box(g, 0.2, 3.2, 0.2, m.steel, x, 0, z);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.1, 24), n.zoneY);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(x, 4.2, z);
    g.add(disc);
    const s = makeSign('RADIATION AREA', 5, 1);
    s.position.set(x, 5.7, z);
    s.rotation.y = a === Math.PI / 2 ? Math.PI : a === Math.PI ? -Math.PI / 2 : 0;
    g.add(s);
  }
  // contamination monitor portal at the fuel building door
  const px = L.fuel.x, pz = L.fuel.z + L.fuel.d / 2 + 3.5;
  for (const s of [-1, 1]) box(g, 0.35, 2.4, 0.8, m.steel, px + s * 1.2, 0, pz);
  box(g, 2.9, 0.4, 0.8, m.steel, px, 2.4, pz);
  box(g, 0.5, 0.3, 0.1, n.lamp, px, 2.5, pz + 0.45);
  const ps = makeSign('Contamination Monitor', 6, 1);
  ps.position.set(px, 4.1, pz);
  g.add(ps);
  // zone legend board at the checkpoint (outside the inner fence, east of the road)
  const bx = 16, bz = 51;
  box(g, 0.3, 4.6, 0.3, m.steel, bx - 3, 0, bz);
  box(g, 0.3, 4.6, 0.3, m.steel, bx + 3, 0, bz);
  const stripes = [n.zoneG, n.zoneY, n.zoneO, n.zoneR];
  stripes.forEach((mat, i) => box(g, 6, 0.85, 0.2, mat, bx, 0.9 + i * 0.95, bz));
  const title = makeSign('Radiation Zones', 6, 1);
  title.position.set(bx, 5.6, bz);
  g.add(title);
  return { id: 'zones', nameBn: 'Radiation Zones & Contamination Monitor', group: g };
}
