import * as THREE from 'three';
import type { InfraPart, InfrastructureDef } from '../core/types';
import type { Mats } from '../core/materials';
import { AnimSet, every, plume, spin } from '../core/anim';
import { accessDrive, beam, box, col, createSite, cyl, cylH, frustum, padFence, part, person, sideGate, signBoard, sphere, treeRow } from '../core/kit';
import { building, V } from '../core/prims';
import { aerospaceVoice } from '../../i18n/voice/aerospace.en';

/**
 * Aerospace Engineering Centre (eng-aerospace). Pad 300 x 200 at world (1675, -2865), yaw 0. Local x east, z south. Gate south at local x 50 -> R2-12.
 *  closed-circuit wind tunnel x -140..-40, z -90..-30 (fan spins, model wing in the test section)
 *  jet engine test cell x -20..50, z -90..-50 (open-air run-up: turbofan on a thrust frame, exhaust stack, blast fence)
 *  rocket engine static test stand x 80..140, z -95..-40 (tower, flame trench, firing flame every 30 s)
 *  hangar with a trainer aircraft x -140..-60, z 5..60;  satellite clean room + flight simulator dome x 0..80, z 0..50;  tracking antenna (115, 30)
 */
export const PAD = { minX: -150, maxX: 150, minZ: -100, maxZ: 100 };
const GX = 50;

function tunnel(m: Mats, anim: AnimSet): InfraPart {
  const p = part('tunnel', 'Wind Tunnel');
  const g = p.group;
  const sh = col(0xb0b8c0, 0.5, 0.5);
  // loop: two long legs (z -80 and -40) joined by corner ducts; contraction cone, transparent test section, diffuser, fan section
  cylH(g, 6, 70, sh, -90, 7, -80, 'x', 24);
  for (const x of [-125, -55]) box(g, 12, 12, 52, sh, x, 1, -60);
  // test leg: settling chamber (big), contraction (cone), test section (glass box), diffuser
  cylH(g, 7, 14, sh, -112, 8, -40, 'x', 24);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(3, 7, 12, 24), sh);
  cone.rotation.z = Math.PI / 2;
  cone.position.set(-99, 8, -40);
  g.add(cone);
  box(g, 14, 6, 6, col(0x9fd3ff, 0.1, 0.1, 0.35), -86, 5, -40);
  const diff = new THREE.Mesh(new THREE.CylinderGeometry(6, 3, 24, 24), sh);
  diff.rotation.z = Math.PI / 2;
  diff.position.set(-67, 8, -40);
  g.add(diff);
  // model wing in the test section + smoke streaks
  box(g, 0.4, 0.1, 4, m.white, -86, 8, -40);
  for (let i = 0; i < 5; i++) box(g, 10, 0.04, 0.04, col(0xffffff, 1, 0, 0.6), -86, 7.6 + i * 0.2, -40);
  // fan in the return leg
  const fan = new THREE.Group();
  for (let i = 0; i < 6; i++) { const b = box(fan, 0.3, 5.4, 1.2, m.steel, 0, 0, 0); b.position.y = 0; b.rotation.x = (i / 6) * Math.PI * 2; b.translateY(2.7); }
  fan.position.set(-95, 7, -80);
  g.add(fan);
  spin(anim, fan, 'x', 6);
  for (const x of [-120, -100, -80, -60]) for (const z of [-80, -40]) box(g, 1, z === -80 ? 1 : 2, 6, m.concrete, x, 0, z);
  building(g, m, { x: -86, z: -24, w: 22, d: 8, h: 5, door: 'S' });
  signBoard(g, m, 'Closed-Circuit Wind Tunnel', -90, -18, 11, 1.1, 6);
  return p;
}

function jet(m: Mats, anim: AnimSet): InfraPart {
  const p = part('jet', 'Jet Engine Test Cell');
  const g = p.group;
  box(g, 70, 0.2, 40, m.concreteDark, 15, 0, -70);
  // thrust frame + turbofan (nacelle, spinning fan, core, nozzle)
  for (const dz of [-2.5, 2.5]) { box(g, 0.6, 6, 0.6, m.yellow, 5, 0, -70 + dz); box(g, 0.6, 6, 0.6, m.yellow, 15, 0, -70 + dz); }
  box(g, 11, 0.6, 5.6, m.yellow, 10, 6, -70);
  cylH(g, 1.6, 6, col(0xdfe3e6, 0.3, 0.6), 10, 4.2, -70, 'x', 24);
  const fan = new THREE.Group();
  for (let i = 0; i < 18; i++) { const b = box(fan, 0.05, 1.4, 0.25, m.steel, 0, 0, 0); b.rotation.x = (i / 18) * Math.PI * 2; b.translateY(0.75); }
  fan.position.set(7.1, 4.2, -70);
  g.add(fan);
  spin(anim, fan, 'x', 25);
  const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, 2, 20), m.steel);
  noz.rotation.z = Math.PI / 2;
  noz.position.set(14, 4.2, -70);
  g.add(noz);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.6, 6, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fd7ff, transparent: true, opacity: 0.35 }));
  flame.rotation.z = -Math.PI / 2;
  flame.position.set(18, 4.2, -70);
  g.add(flame);
  every(anim, (t) => { flame.scale.set(1, 0.9 + 0.2 * Math.sin(t * 30), 1); });
  // blast deflector fence + exhaust heat haze, control room with a window
  for (let i = 0; i < 8; i++) { const s = box(g, 1, 6, 30, m.steel, 32 + i * 0.3, 0, -70); s.rotation.z = -0.5; s.position.y = 2.6; s.position.x = 32 + i * 1.2; }
  plume(anim, g, 30, 3, -70, { count: 6, rise: 8, life: 2, size0: 1, size1: 3, windX: 6, windZ: 0, spread: 1, opacity: 0.15, color: 0xeeeeee });
  building(g, m, { x: -8, z: -56, w: 14, d: 8, h: 4.5, door: 'S' });
  box(g, 8, 1.4, 0.2, m.glass, -8, 2, -60.1);
  person(g, m, -8, 0, -51, m.white, 0);
  return p;
}

function rocket(m: Mats, anim: AnimSet): InfraPart {
  const p = part('rocket', 'Rocket Test Stand');
  const g = p.group;
  // concrete stand on the edge of a flame trench; steel tower; rocket engine firing DOWN into the trench every 30 s; water deluge
  box(g, 22, 10, 12, m.concrete, 110, 0, -80);
  box(g, 22, 0.4, 14, col(0x5a5a5a), 110, 0, -64).position.y = -0.1;
  for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) box(g, 0.6, 26, 0.6, m.red, 110 + dx, 10, -80 + dz);
  for (let y = 12; y < 36; y += 4) box(g, 8.6, 0.3, 8.6, m.red, 110, y, -80);
  cyl(g, 1.3, 9, m.white, 110, 20, -80, 20);
  cyl(g, 1.0, 5, col(0xcfd8dc), 110, 15, -80, 16);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.2, 2, 20, 1, true), m.steel);
  bell.position.set(110, 13.5, -80);
  g.add(bell);
  const fl = new THREE.Group();
  const core = new THREE.Mesh(new THREE.ConeGeometry(1.1, 9, 16), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9 }));
  core.rotation.x = Math.PI;
  core.position.y = -4.5;
  fl.add(core);
  const glow = new THREE.Mesh(new THREE.ConeGeometry(2.2, 12, 16), new THREE.MeshBasicMaterial({ color: 0xff7b1a, transparent: true, opacity: 0.4 }));
  glow.rotation.x = Math.PI;
  glow.position.y = -6;
  fl.add(glow);
  fl.position.set(110, 12.5, -80);
  g.add(fl);
  const steam = plume(anim, g, 110, 1, -66, { count: 10, rise: 25, life: 4, size0: 3, size1: 10, windX: 5, windZ: 6, spread: 4, opacity: 0.45, color: 0xffffff });
  every(anim, (t) => { const on = t % 30 < 8; fl.visible = on; steam.visible = on; fl.scale.set(1, 0.9 + 0.15 * Math.sin(t * 40), 1); });
  // propellant tanks (LOX white, kerosene grey) and bunker
  for (const [x, c] of [[90, m.white], [96, col(0x9e9e9e)]] as const) { cylH(g, 1.6, 10, c, x, 2.2, -92, 'z', 16); }
  box(g, 10, 3, 6, m.concrete, 130, 0, -50);
  frustum(g, 12, 8, 10, 6, 1, m.lawn, 130, 3, -50);
  signBoard(g, m, 'Rocket Engine Test Stand', 110, -54, 10, 1.1, 2.4);
  return p;
}

function hangar(m: Mats, anim: AnimSet): InfraPart {
  const p = part('hangar', 'Hangar + Clean Room');
  const g = p.group;
  // arched hangar (half cylinder), open to the south, with a small trainer aircraft
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 50, 28, 1, true, -Math.PI / 2, Math.PI), col(0xa9b4be, 0.5, 0.5));
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.position.set(-100, 0, 32);
  (arch.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  g.add(arch);
  const ac = new THREE.Group();
  cylH(ac, 0.8, 8, m.white, 0, 1.6, 0, 'z', 14);
  box(ac, 11, 0.2, 1.6, m.white, 0, 1.8, -0.5);
  box(ac, 3.6, 0.15, 1, m.white, 0, 2.0, 3.6);
  box(ac, 0.15, 1.4, 1, m.red, 0, 2.0, 3.6);
  sphere(ac, 0.5, m.glass, 0, 2.3, -1.6);
  const prop = box(ac, 2, 0.15, 0.1, m.concreteDark, 0, 1.6, -4.1);
  spin(anim, prop, 'z', 2);
  for (const dx of [-1.2, 1.2]) cyl(ac, 0.25, 0.5, m.concreteDark, dx, 0, 0.3, 10);
  ac.position.set(-100, 0, 40);
  g.add(ac);
  person(g, m, -95, 0, 44, m.motor, 0);
  // clean room (white, airlock) with a satellite on a stand seen through a window; flight simulator dome on legs
  building(g, m, { x: 40, z: 20, w: 40, d: 24, h: 10, door: 'S', wall: m.white });
  box(g, 18, 5, 0.2, m.glass, 40, 2, 32.2);
  box(g, 2.4, 2.4, 2.4, col(0xd4af37, 0.3, 0.8), 40, 1, 26);
  for (const s of [-1, 1]) box(g, 4, 0.08, 1.8, col(0x1a237e, 0.3, 0.5), 40 + s * 3.2, 2.2, 26);
  const dome = sphere(g, 4, m.white, 80, 5, 30);
  dome.scale.y = 0.8;
  for (const [dx, dz] of [[-2.5, -2.5], [2.5, -2.5], [0, 3]]) beam(g, V(80 + dx, 0, 30 + dz), V(80, 2.5, 30), 0.3, m.steel, true);
  // tracking antenna: dish on a turntable that turns slowly
  cyl(g, 1.5, 6, m.concrete, 120, 0, 40, 16);
  const head = new THREE.Group();
  const dish = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 10, 0, Math.PI * 2, 0, 0.9), m.white);
  (dish.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  dish.rotation.x = -1.0;
  head.add(dish);
  beam(head, V(0, 0, 0), V(0, 3, 3.5), 0.15, m.steel, true);
  head.position.set(120, 8, 40);
  g.add(head);
  every(anim, (t) => { head.rotation.y = t * 0.1; });
  treeRow(g, m, -140, 92, 30, 92, 10, 11);
  return p;
}

const LABELS: [string, number, number, number][] = [
  ['Wind Tunnel', -90, 17, -60], ['Test Section', -86, 13, -40], ['Jet Engine Test Cell', 15, 11, -70], ['Rocket Test Stand', 110, 40, -80],
  ['Hangar', -100, 25, 32], ['Satellite Clean Room', 40, 13, 20], ['Flight Simulator', 80, 11, 30], ['Tracking Antenna', 120, 17, 40],
];

export const aerospaceDef: InfrastructureDef = {
  id: 'aerospace',
  nameBn: 'Aerospace Engineering Centre',
  category: 'mechanical',
  create: (o) => createSite({
    id: 'aerospace', nameBn: 'Aerospace Engineering Centre', category: 'mechanical', pad: PAD, labels: LABELS, voice: aerospaceVoice,
    parts: (m, anim, _s, opts) => {
      const ps = [tunnel(m, anim), jet(m, anim), rocket(m, anim), hangar(m, anim)];
      const d = part('drive', 'Access Drive');
      accessDrive(d.group, m, opts.groundY, { x: GX, z: 100, dx: 0, dz: 1, half: 5 }, { x: 54.5, z: 198.9, dx: 0, dz: -1, half: 4.5 });
      box(d.group, 10, 0.06, 100, m.asphalt, GX, 0, 50);
      box(d.group, 240, 0.06, 10, m.asphalt, -10, 0, -12);
      const f = part('fence', 'Fence');
      padFence(f.group, m, PAD, GX, 14, 'S');
      sideGate(f.group, m, anim, GX, 99, 10, 'Aerospace Engineering Centre', 'S');
      ps.push(d, f);
      return ps;
    },
    stops: [
      { id: 'intro', title: 'Aerospace Engineering Centre', az: 160, el: 38, dist: 330, target: [0, 0, -10] },
      { id: 'tunnel', part: 'tunnel', title: 'The Wind Tunnel', az: 170, el: 25, dist: 110, target: [-90, 6, -60] },
      { id: 'section', part: 'tunnel', title: 'The Test Section', az: 180, el: 10, dist: 25, target: [-86, 6, -40] },
      { id: 'jet', part: 'jet', title: 'Jet Engine Test Cell', az: 150, el: 15, dist: 45, target: [12, 4, -70] },
      { id: 'rocket', part: 'rocket', title: 'Rocket Engine Test Stand', az: 160, el: 15, dist: 80, target: [110, 15, -78] },
      { id: 'hangar', part: 'hangar', title: 'The Hangar', az: 0, el: 15, dist: 60, target: [-100, 4, 40] },
      { id: 'clean', part: 'hangar', title: 'Satellite Clean Room', az: 0, el: 12, dist: 40, target: [40, 3, 26] },
      { id: 'antenna', part: 'hangar', title: 'Tracking Antenna', az: 20, el: 20, dist: 45, target: [120, 8, 40] },
    ],
  }, o),
};
