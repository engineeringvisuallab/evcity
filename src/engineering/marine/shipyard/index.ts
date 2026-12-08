import * as THREE from 'three';
import type { InfraPart, InfrastructureDef } from '../../core/types';
import type { Mats } from '../../core/materials';
import type { Site } from '../../core/Site';
import { AnimSet, every, plume } from '../../core/anim';
import { accessDrive, beam, box, col, createSite, cyl, cylH, followLoop, padFence, part, person, sideGate, signBoard, stairs, truck } from '../../core/kit';
import { building, V } from '../../core/prims';
import { buildHull } from '../../../ships/HullGeometry';
import { shipyardVoice } from '../../../i18n/voice/shipyard.en';

/**
 * Shipyard (eng-shipyard). Pad 280 x 180 at world (530, 2975), floor ~4 m above the sea (lift -7.6), the sea starts ~55 m south of the pad. Local x east, z south.
 * Gate NORTH at local x 70 (between the hall and the stockyard) -> the R6-2 / R6-3 / R6-4 junction (world 571.7, 2593.4).
 *  graving (dry) dock x -60..-20, z -80..88, 9 m deep (pad pit), a 120 m bulk carrier on keel blocks, caisson gate on the south end, goliath crane over it
 *  block assembly hall x 0..60, z -80..-10 (open to the west), block transporter carrying a hull block to the dock
 *  steel stockyard + plate magnet crane x 80..135, z -85..-40;  blast + paint shop x 80..135, z -20..30
 *  slipway x 70..90 from the pad edge down the beach into the sea with a small ship hull on its cradle
 *  outfitting jetty on piles x 110..124 from z 90 to z 185 with a ship alongside (floating at sea level)
 */
export const PAD = { minX: -140, maxX: 140, minZ: -90, maxZ: 90 };
const SEA = -4; // sea level in the local frame (floor = 4 m)
const red = col(0xb3261e, 0.6, 0.2), hullGrey = col(0x5c6670, 0.6, 0.3), antifoul = col(0x8e2b22, 0.7, 0.1);

function hullMesh(L: number, B: number, draft: number, fb: number, sup = true): THREE.Group {
  const h = buildHull({ L, B, draft, freeboard: fb, bowStart: 0.72, sheerK: 0.006 });
  const g = new THREE.Group();
  g.add(new THREE.Mesh(h.lower, antifoul), new THREE.Mesh(h.upper, hullGrey), new THREE.Mesh(h.deck, col(0x7a6a55, 0.9)));
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; });
  if (sup) {
    // superstructure aft (accommodation block + bridge + funnel)
    const y = h.deckY(-L * 0.4);
    box(g, B * 0.8, 9, 10, col(0xf2f2f2), 0, y, -L * 0.38);
    box(g, B * 1.05, 2.6, 5, col(0xf2f2f2), 0, y + 9, -L * 0.36);
    box(g, B * 1.05, 1, 5.2, col(0x1e3345, 0.2, 0.3), 0, y + 9.8, -L * 0.36 + 0.1);
    cyl(g, 1.8, 7, col(0x263238), 0, y + 9, -L * 0.44, 14);
  }
  g.userData.bottom = new THREE.Box3().setFromObject(g).min.y;
  return g;
}

function dock(m: Mats, anim: AnimSet, site: Site): InfraPart {
  const p = part('dock', 'Graving Dock');
  const g = p.group;
  const D = { x: -40, z: 4, w: 40, l: 168, depth: 9 };
  site.addPit({ x: D.x, z: D.z, w: D.w, d: D.l, depth: D.depth });
  // dock walls + floor + altar steps + keel blocks
  box(g, D.w, 0.6, D.l, m.concreteDark, D.x, -D.depth, D.z);
  for (const s of [-1, 1]) box(g, 1.2, D.depth, D.l, m.concrete, D.x + s * (D.w / 2 - 0.6), -D.depth, D.z);
  box(g, D.w, D.depth, 1.2, m.concrete, D.x, -D.depth, D.z - D.l / 2 + 0.6);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(g, 1.2, 1, D.l - 4, m.concrete, D.x + s * (D.w / 2 - 1.8 - k * 1.2), -D.depth + 0.6, D.z).position.y = -D.depth + 0.6 + k * 2.5;
  for (let z = D.z - 70; z <= D.z + 60; z += 6) box(g, 2.2, 1.6, 1.2, col(0x8d6e63), D.x, -D.depth + 0.6, z);
  // caisson gate (south end) and a dock pump house
  box(g, D.w + 2, D.depth + 1, 4, col(0x546e7a, 0.5, 0.5), D.x, -D.depth, D.z + D.l / 2 + 1);
  box(g, 8, 4, 6, m.wall, D.x - 30, 0, 80);
  // the ship being built: 120 m bulk carrier, hull complete, superstructure not yet (a block on top), on the keel blocks
  const ship = hullMesh(120, 20, 7, 6, false);
  ship.position.set(D.x, -D.depth + 2.2 - (ship.userData.bottom as number), D.z - 4);
  g.add(ship);
  // scaffolding towers along the hull + stairs down into the dock
  for (let z = D.z - 50; z <= D.z + 40; z += 18) for (const s of [-1, 1]) {
    for (let y = -D.depth + 0.6; y < 2; y += 2) box(g, 2, 0.15, 2, m.yellow, D.x + s * 13, y + 2, z);
    for (const dx of [-0.9, 0.9]) box(g, 0.1, D.depth + 2, 0.1, m.yellow, D.x + s * 13 + dx, -D.depth + 0.6, z);
  }
  stairs(g, m, D.x + D.w / 2 - 1.5, -D.depth + 0.6, -70, D.depth - 0.6, 1.4, Math.PI / 2, m.steel);
  // welders with sparks
  for (const [x, y, z] of [[D.x + 11, -3, -10], [D.x - 11, -5, 20]] as const) {
    person(g, m, x, y, z, col(0x1565c0), 0, m.yellow);
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0xbfe6ff }));
    sp.position.set(x + (x > D.x ? -0.6 : 0.6), y + 1.2, z);
    g.add(sp);
    every(anim, (t) => { sp.visible = Math.sin(t * 23 + x) > 0.2; });
  }
  // goliath crane straddling the dock: 2 legs on rails, box girder 50 m up, trolley; travels along z
  const gc = new THREE.Group();
  for (const sx of [-40, 40]) { for (const dz of [-4, 4]) box(gc, 1.6, 50, 1.6, red, sx, 0, dz); box(gc, 3, 2, 12, red, sx, 0, 0); }
  box(gc, 86, 4, 5, red, 0, 50, 0);
  box(gc, 86, 1.2, 1.2, m.white, 0, 54.4, 0);
  const tro = new THREE.Group();
  box(tro, 6, 3, 7, m.yellow, 0, 46.5, 0);
  const rope = box(tro, 0.1, 1, 0.1, m.concreteDark, 0, 0, 0);
  const blk = box(tro, 14, 6, 12, hullGrey, 0, 0, 0);
  gc.add(tro);
  gc.position.set(D.x, 0, 0);
  gc.userData.dynamic = true;
  g.add(gc);
  for (const sx of [-40, 40]) box(g, 1, 0.2, 176, m.steel, D.x + sx, 0, 0);
  every(anim, (t) => {
    gc.position.z = Math.sin(t * 0.05) * 60;
    tro.position.x = Math.sin(t * 0.09) * 18;
    const drop = 20 + Math.sin(t * 0.13) * 12;
    blk.position.y = 46 - drop - 6;
    rope.scale.y = drop;
    rope.position.y = 46 - drop / 2;
  });
  signBoard(g, m, 'Graving Dock No. 1 (170 x 40 x 9 m)', D.x, -88, 14, 1.2, 2.4, Math.PI);
  return p;
}

function hall(m: Mats, anim: AnimSet): InfraPart {
  const p = part('hall', 'Block Assembly Hall');
  const g = p.group;
  building(g, m, { x: 30, z: -45, w: 60, d: 70, h: 26, open: 'W', door: 'E', wall: col(0x90a4ae) });
  // hull blocks inside + panel line (plates on rollers, welding portal moving)
  for (const [z, h] of [[-65, 8], [-45, 10], [-25, 7]] as const) box(g, 16, h, 14, hullGrey, 22, 0.2, z);
  for (let i = 0; i < 6; i++) cylH(g, 0.3, 10, m.steel, 45, 0.6, -70 + i * 6, 'x', 8);
  const portal = new THREE.Group();
  for (const dx of [-5.5, 5.5]) box(portal, 0.6, 5, 0.6, m.yellow, dx, 0, 0);
  box(portal, 12, 0.8, 1, m.yellow, 0, 5, 0);
  portal.position.set(45, 0.2, -50);
  portal.userData.dynamic = true;
  g.add(portal);
  every(anim, (t) => { portal.position.z = -50 + Math.sin(t * 0.3) * 18; });
  // self-propelled modular transporter carrying a hull block from the hall to the dock side
  const spmt = new THREE.Group();
  box(spmt, 14, 1.2, 8, m.yellow, 0, 0.4, 0);
  for (let i = 0; i < 6; i++) for (const dz of [-3.4, 3.4]) cylH(spmt, 0.45, 0.5, m.concreteDark, -6 + i * 2.4, 0.45, dz, 'z', 10);
  box(spmt, 12, 7, 7, hullGrey, 0, 1.6, 0);
  g.add(spmt);
  followLoop(anim, spmt, [[20, -5], [-12, -5], [-12, 60], [-14, 60], [-14, -3], [20, -3]], 1.5, 0.05);
  return p;
}

function steel(m: Mats, anim: AnimSet): InfraPart {
  const p = part('steel', 'Stockyard + Paint Shop');
  const g = p.group;
  for (let r = 0; r < 4; r++) for (let k = 0; k < 10; k++) box(g, 12, 0.05, 2.6, col(0x6d6d6d, 0.5, 0.6), 92 + r * 13, 0.2 + k * 0.06, -70);
  for (let i = 0; i < 10; i++) box(g, 12, 0.6, 0.4, col(0x5d4037, 0.6, 0.5), 108, 0.2 + (i % 3) * 0.62, -52 + Math.floor(i / 3) * 0.5);
  const mc = new THREE.Group();
  for (const dx of [-28, 28]) box(mc, 1, 12, 1, m.yellow, dx, 0, 0);
  box(mc, 58, 1.4, 1.6, m.yellow, 0, 12, 0);
  cylH(mc, 1.2, 0.5, m.steel, 0, 8, 0, 'x', 12);
  mc.position.set(110, 0, -70);
  mc.userData.dynamic = true;
  g.add(mc);
  every(anim, (t) => { mc.position.z = -70 + Math.sin(t * 0.2) * 14; });
  building(g, m, { x: 108, z: 5, w: 50, d: 44, h: 18, door: 'W', wall: col(0xb0bec5) });
  signBoard(g, m, 'Blast & Paint Shop', 108, 28, 9, 1, 19, 0);
  plume(anim, g, 128, 18.5, -5, { count: 3, rise: 6, life: 3, size0: 0.8, size1: 2, windX: 2, windZ: 0, spread: 0.5, opacity: 0.25, color: 0xd7d7d7 });
  cyl(g, 1, 4, m.steel, 128, 18, -5, 10);
  building(g, m, { x: 60, z: 62, w: 34, d: 14, h: 9, floors: 3, door: 'N' });
  signBoard(g, m, 'Shipyard Office & Design', 60, 54, 11, 1.1, 10.4, Math.PI);
  const tr = truck(m, m.motor, col(0x777777), 10);
  g.add(tr);
  followLoop(anim, tr, [[68, -88], [68, -36], [86, -36], [86, -32], [72, -32], [72, -88]], 4, 0.05);
  return p;
}

function waterfront(m: Mats, anim: AnimSet, groundY: (x: number, z: number) => number): InfraPart {
  const p = part('waterfront', 'Slipway + Jetty');
  const g = p.group;
  // slipway: two launching ways from the pad edge down the beach under the water, a coaster hull on its cradle
  const z0 = 90, z1 = 175;
  const y1 = Math.min(SEA - 2, groundY(80, z1) - 0.3);
  for (const dx of [-4, 4]) beam(g, V(80 + dx, 0.3, z0 - 20), V(80 + dx, y1, z1), 1.2, m.concrete);
  beam(g, V(80, 0.1, z0 - 20), V(80, y1 - 0.2, z1), 12, col(0x9e9e9e, 1));
  const slope = Math.atan2(0.3 - y1, z1 - z0 + 20);
  const coaster = hullMesh(60, 11, 3.5, 3.5, true);
  coaster.rotation.x = slope;
  coaster.position.set(80, 3.2 - (coaster.userData.bottom as number), z0 - 2);
  g.add(coaster);
  for (let z = z0 - 25; z < z0 + 20; z += 5) box(g, 9, 1.5, 0.8, col(0x8d6e63), 80, 0.3 - (z - z0 + 20) * Math.tan(slope), z);
  signBoard(g, m, 'Slipway', 96, 86, 5, 0.9, 2, 0);
  // outfitting jetty on piles from the pad edge into the sea; a ship alongside, floating at sea level
  const J = { x0: 110, x1: 124, z0: 90, z1: 190 };
  box(g, J.x1 - J.x0, 0.8, J.z1 - J.z0, m.concrete, (J.x0 + J.x1) / 2, -0.8, (J.z0 + J.z1) / 2);
  for (let z = J.z0 + 5; z < J.z1; z += 10) for (const x of [J.x0 + 1, J.x1 - 1]) { const gy = groundY(x, z); cyl(g, 0.45, Math.max(1, -0.8 - gy + 2), m.concreteDark, x, Math.min(gy - 2, -1.8), z, 10); }
  for (let z = J.z0 + 8; z < J.z1; z += 12) cyl(g, 0.3, 0.6, m.steel, J.x1 - 0.6, 0, z, 10);
  const ship = hullMesh(110, 18, 6, 6, true);
  ship.position.set(J.x1 + 10.5, SEA, (J.z0 + J.z1) / 2 + 10);
  g.add(ship);
  every(anim, (t) => { ship.position.y = SEA + Math.sin(t * 0.6) * 0.12; ship.rotation.z = Math.sin(t * 0.45) * 0.01; });
  // quay crane on the jetty (luffing jib) slewing between jetty and ship
  cyl(g, 1.2, 20, red, J.x0 + 4, 0, 150, 14);
  const jib = new THREE.Group();
  box(jib, 2.6, 2.6, 2.6, red, 0, 0, 0);
  const arm = box(jib, 26, 1, 1, red, 13, 0.5, 0);
  arm.rotation.z = 0.35;
  arm.position.set(12, 4.6, 0);
  jib.position.set(J.x0 + 4, 20, 150);
  g.add(jib);
  every(anim, (t) => { jib.rotation.y = -0.3 + Math.sin(t * 0.1) * 0.8; });
  person(g, m, J.x0 + 8, 0, 120, col(0xff6f00), 0, m.white);
  return p;
}

const LABELS: [string, number, number, number][] = [
  ['Graving Dock', -40, 8, -40], ['Bulk Carrier (building)', -40, 12, 4], ['Goliath Crane', -40, 58, 0], ['Block Assembly Hall', 30, 30, -45],
  ['Steel Stockyard', 110, 15, -70], ['Blast & Paint Shop', 108, 22, 5], ['Slipway', 80, 10, 110], ['Outfitting Jetty', 117, 6, 140],
];

export const shipyardDef: InfrastructureDef = {
  id: 'shipyard',
  nameBn: 'Shipyard',
  category: 'mechanical',
  create: (o) => createSite({
    id: 'shipyard', nameBn: 'Shipyard', category: 'mechanical', pad: PAD, labels: LABELS, voice: shipyardVoice,
    parts: (m, anim, site, opts) => {
      const ps = [dock(m, anim, site), hall(m, anim), steel(m, anim), waterfront(m, anim, opts.groundY)];
      const d = part('drive', 'Access Drive');
      accessDrive(d.group, m, opts.groundY, { x: 70, z: -90, dx: 0, dz: -1, half: 6 }, { x: 41.7, z: -381.6, dx: 0, dz: 1, half: 10 });
      box(d.group, 10, 0.06, 56, m.asphalt, 70, 0, -62);
      const f = part('fence', 'Fence');
      padFence(f.group, m, PAD, 70, 14, 'N');
      sideGate(f.group, m, anim, 70, -89, 10, 'EVC Shipyard', 'N');
      ps.push(d, f);
      return ps;
    },
    stops: [
      { id: 'intro', title: 'Shipyard', az: 200, el: 35, dist: 330, target: [0, 0, 20] },
      { id: 'dock', part: 'dock', title: 'The Graving Dock', az: 160, el: 30, dist: 150, target: [-40, -3, 0] },
      { id: 'hull', part: 'dock', title: 'Hull on the Keel Blocks', az: 110, el: 12, dist: 60, target: [-40, -3, 20] },
      { id: 'goliath', part: 'dock', title: 'The Goliath Crane', az: 150, el: 15, dist: 120, target: [-40, 30, 0] },
      { id: 'blocks', part: 'hall', title: 'Block Assembly', az: 270, el: 15, dist: 70, target: [25, 5, -45] },
      { id: 'steel', part: 'steel', title: 'Steel Stockyard and Paint Shop', az: 0, el: 25, dist: 90, target: [108, 3, -35] },
      { id: 'slipway', part: 'waterfront', title: 'The Slipway', az: 90, el: 15, dist: 80, target: [80, 0, 110] },
      { id: 'jetty', part: 'waterfront', title: 'Outfitting Jetty', az: 80, el: 15, dist: 120, target: [128, 2, 150] },
    ],
  }, o),
};
