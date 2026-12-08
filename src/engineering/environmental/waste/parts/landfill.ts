import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { AnimSet, every, plume, spin } from '../../../core/anim';
import { box, cyl, cylH, lightPole, pipe, V } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L } from '../layout';
import { rng } from './helpers';

/**
 * W4: engineered sanitary landfill (area-fill type, built ABOVE the pad so nothing digs through the game ground) x 25..150, z -95..-40.
 *  - perimeter bund (clay embankment, 3 m, side slopes 1:2) round the cell x 32..114, z -92..-44, black HDPE liner
 *  - base liner system (seen at the open west end): compacted clay 0.6 m, HDPE 2 mm, geotextile, 0.3 m drainage gravel with perforated leachate pipes
 *  - active west part (beside the haul road): today's working face, a steel-wheel compactor running up and down it, a dozer, daily cover soil heap
 *  - closed east part: waste in 2 lifts (slopes 1:3), final cover (clay + topsoil + grass), 6 landfill gas wells with a header to the gas flare
 *  - leachate: sump + riser pipe on the bund -> lined leachate pond x 122..148 with 2 aerators -> leachate treatment container (MBR + RO) -> clean tank
 *  - 4 groundwater monitoring wells round the cell (upstream / downstream)
 *  - ramp road from the haul road (x 13, z -68) through the west bund gap up onto the working face
 */
const F = L.fill;

/** truncated pyramid (frustum) with a w0 x d0 base and w1 x d1 top, y = bottom */
function frustum(parent: THREE.Object3D, w0: number, d0: number, w1: number, d1: number, h: number, mat: THREE.Material, x: number, y: number, z: number): THREE.Mesh {
  const g = new THREE.BoxGeometry(1, h, 1);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const top = p.getY(i) > 0;
    p.setX(i, p.getX(i) * (top ? w1 : w0));
    p.setZ(i, p.getZ(i) * (top ? d1 : d0));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y + h / 2, z);
  parent.add(m);
  return m;
}

export function buildLandfill(m: Mats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'landfill';
  const clay = new THREE.MeshStandardMaterial({ color: 0x9a7b55, roughness: 1 });
  const hdpe = new THREE.MeshStandardMaterial({ color: 0x151719, roughness: 0.35, metalness: 0.1 });
  const geotex = new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 1 });
  const waste = new THREE.MeshStandardMaterial({ color: 0x6d6a5c, roughness: 1 });
  const cover = new THREE.MeshStandardMaterial({ color: 0x86774f, roughness: 1 });
  const pond = new THREE.MeshStandardMaterial({ color: 0x5b5a38, roughness: 0.15, transparent: true, opacity: 0.9 });
  const hdpePipe = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5 });
  const R = rng(4242);
  const cx = (F.x0 + F.x1) / 2, cz = (F.z0 + F.z1) / 2, W = F.x1 - F.x0, D = F.z1 - F.z0;

  // 1. perimeter bund (3 m high, crest 3 m, 1:2 slopes) with the HDPE liner on its inner face; the WEST side has a 10 m gap for the ramp
  const bh = 3, crest = 3, base = crest + 2 * bh * 2;
  const side = (len: number, along: 'x' | 'z', x: number, z: number): void => {
    const w0 = along === 'x' ? len : base, d0 = along === 'x' ? base : len;
    const w1 = along === 'x' ? len : crest, d1 = along === 'x' ? crest : len;
    frustum(g, w0, d0, w1, d1, bh, clay, x, 0, z);
  };
  side(W + base, 'x', cx, F.z0); // north
  side(W + base, 'x', cx, F.z1); // south
  side(D - base, 'z', F.x1, cz); // east
  const gapZ = F.rampZ, gap = 10;
  const n1 = gapZ - gap / 2 - (F.z0 + base / 2), n2 = F.z1 - base / 2 - (gapZ + gap / 2);
  side(n1, 'z', F.x0, F.z0 + base / 2 + n1 / 2);
  side(n2, 'z', F.x0, gapZ + gap / 2 + n2 / 2);
  // liner skin on the cell floor and on the bund crests (anchor trench line)
  box(g, W - 2, 0.04, D - 2, hdpe, cx, 0.02, cz);
  box(g, W, 0.04, 0.6, hdpe, cx, bh, F.z0 + 0.6);
  box(g, W, 0.04, 0.6, hdpe, cx, bh, F.z1 - 0.6);
  box(g, 0.6, 0.04, D - 2, hdpe, F.x1 - 0.6, bh, cz);

  // 2. base liner layers, shown cut at the open west end beside the ramp: compacted clay 0.6, HDPE 2 mm, geotextile, 0.3 m drainage gravel
  const lx0 = F.x0 + 6, lw = F.workX1 - 26 - lx0 + 20;
  box(g, lw, 0.6, D - 16, clay, lx0 + lw / 2, 0, cz);
  box(g, lw - 0.6, 0.05, D - 16.6, hdpe, lx0 + lw / 2 + 0.3, 0.6, cz);
  box(g, lw - 1.2, 0.04, D - 17.2, geotex, lx0 + lw / 2 + 0.6, 0.65, cz);
  box(g, lw - 1.8, 0.3, D - 17.8, m.gravelBed, lx0 + lw / 2 + 0.9, 0.69, cz);
  // perforated leachate collection pipes (herring-bone): main pipe along x falling east to the sump, laterals every 12 m
  const pipeY = 0.85;
  pipe(g, [V(F.x0 + 6, pipeY, cz), V(F.x1 - 3, pipeY, cz)], 0.16, hdpePipe);
  for (let x = F.x0 + 8; x < lx0 + lw - 4; x += 8) {
    pipe(g, [V(x, pipeY, cz - (D / 2 - 9)), V(x + 5, pipeY, cz)], 0.1, hdpePipe);
    pipe(g, [V(x, pipeY, cz + (D / 2 - 9)), V(x + 5, pipeY, cz)], 0.1, hdpePipe);
  }

  // 3. closed east part: waste in 2 lifts (side slopes 1:3), final cover (clay + topsoil + grass), landfill gas wells
  const c0 = F.workX1, cw = F.x1 - 4 - c0;
  const ccx = c0 + cw / 2;
  frustum(g, cw, D - 8, cw - 14, D - 22, 5, waste, ccx, 0.3, cz);
  frustum(g, cw - 14, D - 22, cw - 30, D - 34, 4, waste, ccx, 5.3, cz);
  frustum(g, cw + 0.6, D - 7.4, cw - 13.4, D - 21.4, 5.05, m.lawn, ccx, 0.3, cz);
  frustum(g, cw - 13.4, D - 21.4, cw - 29.4, D - 33.4, 4.05, m.grass, ccx, 5.32, cz);
  // gas wells: vertical HDPE pipes with yellow well heads, laterals to a header on the crown
  for (const dx of [-8, 0, 8]) for (const dz of [-4.5, 4.5]) {
    const w = V(ccx + dx, 9.35, cz + dz);
    cyl(g, 0.15, 1.4, hdpePipe, w.x, w.y, w.z, 10);
    box(g, 0.5, 0.5, 0.5, m.yellow, w.x, w.y + 1.4, w.z);
    pipe(g, [V(w.x, w.y + 1.2, w.z), V(w.x, w.y + 1.2, cz)], 0.07, m.pipe.biogas);
  }
  // header: along the crown, down the east slope, over the east bund, south of the leachate pond to the flare
  pipe(g, [V(ccx - 10, 10.55, cz), V(ccx + 10, 10.55, cz), V(ccx + 18, 5.6, cz), V(F.x1 - 4, 1.2, cz), V(F.x1, 3.6, cz), V(F.x1 + 6, 0.6, cz),
    V(F.x1 + 6, 0.6, L.leach.z1 + 4), V(F.flare.x - 4, 0.6, L.leach.z1 + 4), V(F.flare.x - 4, 0.6, F.flare.z), V(F.flare.x - 1.2, 0.6, F.flare.z)], 0.12, m.pipe.biogas, m.concreteDark);
  // enclosed ground flare: steel stack with a flickering flame, knock-out pot, blower skid
  cyl(g, 1.1, 8, m.steel, F.flare.x, 0, F.flare.z, 16);
  cyl(g, 1.25, 0.6, m.casing, F.flare.x, 8, F.flare.z, 16);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2, 10), new THREE.MeshBasicMaterial({ color: 0xff8a1e, transparent: true, opacity: 0.85 }));
  flame.position.set(F.flare.x, 9.6, F.flare.z);
  g.add(flame);
  every(anim, (t) => { const k = 0.8 + 0.25 * Math.sin(t * 11) + 0.1 * Math.sin(t * 23); flame.scale.set(k, k * 1.2, k); });
  cyl(g, 0.7, 2.2, m.steel, F.flare.x, 0, F.flare.z - 3.2, 12);
  box(g, 1.6, 1.6, 2.4, m.motor, F.flare.x - 2.4, 0, F.flare.z - 3.2);
  const fs = makeSign('Landfill Gas Flare', 6, 0.9);
  fs.position.set(F.flare.x, 2.6, F.flare.z + 1.4);
  g.add(fs);

  // 4. active west part: today's working face (loose waste), daily cover soil heap, compactor and dozer
  const wx0 = F.x0 + 6, wx1 = F.workX1;
  frustum(g, wx1 - wx0 - 6, D - 12, wx1 - wx0 - 12, D - 20, 2.2, waste, (wx0 + wx1) / 2 + 3, 1.0, cz);
  for (let i = 0; i < 40; i++) {
    const s = 0.6 + R() * 1.4;
    const bx = box(g, s, s * 0.6, s * (0.7 + R() * 0.6), [waste, m.white, m.motor, m.trunk, m.soil][i % 5], wx0 + 6 + R() * (wx1 - wx0 - 12), 3.1, cz - (D / 2 - 11) + R() * (D - 22));
    bx.rotation.y = R() * 3;
  }
  frustum(g, 10, 8, 3, 2, 3.2, cover, wx0 + 8, 1.0, F.z0 + 9);
  const comp = new THREE.Group();
  box(comp, 2.8, 1.6, 6, m.yellow, 0, 1.3, 0);
  box(comp, 2.2, 1.6, 2.0, m.glass, 0, 2.9, -0.6);
  box(comp, 3.6, 0.6, 0.5, m.yellow, 0, 0.6, -3.6);
  const wheels: THREE.Mesh[] = [];
  for (const dz of [-2.1, 2.1]) for (const dx of [-1.55, 1.55]) wheels.push(cylH(comp, 0.85, 0.9, m.steel, dx, 0.85, dz, 'x', 12));
  comp.position.set((wx0 + wx1) / 2 + 6, 3.2, cz);
  g.add(comp);
  every(anim, (t) => {
    const span = D - 30, p = (t * 2.2) % (2 * span), fwd = p < span;
    comp.position.z = cz - span / 2 + (fwd ? p : 2 * span - p);
    comp.rotation.y = fwd ? Math.PI : 0;
    for (const w of wheels) w.rotation.x = t * 2.6 * (fwd ? 1 : -1);
  });
  const doz = new THREE.Group();
  box(doz, 2.4, 1.3, 4, m.yellow, 0, 0.6, 0);
  box(doz, 1.6, 1.4, 1.6, m.glass, 0, 1.9, 0.6);
  box(doz, 3.4, 1.2, 0.3, m.steel, 0, 0.1, -2.4);
  for (const dx of [-1.3, 1.3]) box(doz, 0.6, 0.8, 4.2, m.casing, dx, 0, 0);
  doz.rotation.y = -Math.PI / 2;
  doz.position.set(wx0 + 14, 3.2, cz + 8);
  g.add(doz);
  every(anim, (t) => {
    const p = (t * 1.5) % 16;
    doz.position.x = wx0 + 10 + (p < 8 ? p : 16 - p) * 1.2;
  });
  // ramp from the haul road through the west bund gap, rising to the face level
  const rx0 = L.haulHalf + 0.5, rx1 = F.x0 - 2;
  box(g, rx1 - rx0, 0.3, 8, m.gravel, (rx0 + rx1) / 2, 0, gapZ);
  const up = box(g, 14, 0.3, 8, m.gravel, F.x0 + 5, 0, gapZ);
  up.rotation.z = 0.2;
  up.position.y = 1.55;

  // 5. leachate: sump + riser on the east bund, pipe to the lined pond, 2 floating aerators, treatment container (MBR + RO), clean water tank
  const P = L.leach;
  cyl(g, 0.6, 3.6, m.concrete, F.x1 - 2, 0, F.z1 - 6, 14);
  pump(g, m, F.x1 - 2, F.z1 - 6);
  pipe(g, [V(F.x1 - 2, 3.4, F.z1 - 6), V(F.x1 + 3, 3.4, F.z1 - 6), V(F.x1 + 3, 1.2, F.z1 - 6), V(P.x0 + 1, 1.2, F.z1 - 6)], 0.12, hdpePipe, m.concreteDark);
  // the pond is built UP: an embankment ring with the black liner and the leachate inside (the game pad cannot be dug)
  const pw = P.x1 - P.x0, pd = P.z1 - P.z0, pcx = (P.x0 + P.x1) / 2, pcz = (P.z0 + P.z1) / 2;
  frustum(g, pw, pd, pw - 2, pd - 2, 2.2, clay, pcx, 0, pcz);
  frustum(g, pw - 2.2, pd - 2.2, pw - 2.3, pd - 2.3, 0.04, hdpe, pcx, 2.2, pcz);
  const water = box(g, pw - 3, 0.05, pd - 3, pond, pcx, 2.22, pcz);
  water.name = 'leachate';
  for (const dz of [-pd / 5, pd / 5]) {
    const a = new THREE.Group();
    cyl(a, 1.1, 0.4, m.white, 0, 0, 0, 12);
    const imp = box(a, 2.6, 0.12, 0.3, m.steel, 0, 0.45, 0);
    spin(anim, imp, 'y', 6);
    a.position.set(pcx, 2.1, pcz + dz);
    g.add(a);
    plume(anim, g, pcx, 2.5, pcz + dz, { color: 0xe8e4d8, count: 3, rise: 1.2, size0: 0.5, size1: 1.0, life: 1.6, spread: 0.6, windX: 0.3, windZ: 0, opacity: 0.5 });
  }
  // treatment container (MBR + reverse osmosis) and the clean (permeate) tank
  box(g, 12, 2.9, 2.5, m.white, P.tx, 0, P.tz);
  box(g, 12.1, 0.3, 2.6, m.motor, P.tx, 2.9, P.tz);
  cyl(g, 2.2, 4, m.waterClear, P.tx + 9, 0, P.tz, 16);
  pipe(g, [V(pcx, 2.0, P.z1 - 1), V(pcx, 1.0, P.tz - 2), V(P.tx - 6, 1.0, P.tz - 2), V(P.tx - 6, 1.0, P.tz)], 0.1, hdpePipe);
  pipe(g, [V(P.tx + 6, 1.2, P.tz), V(P.tx + 6.8, 1.2, P.tz)], 0.1, m.pipe.feedwater);
  const ls = makeSign('Leachate Treatment (MBR + RO)', 10, 1);
  ls.position.set(P.tx, 3.8, P.tz + 1.3);
  g.add(ls);

  // 6. groundwater monitoring wells (white casing with a lockable cap) upstream and downstream of the cell
  for (const [x, z] of [[F.x0 - 7, F.z0 + 4], [F.x0 - 7, F.z1 - 4], [F.x1 + 5, F.z0 - 1], [P.x1 - 3, P.z0 - 2]] as const) {
    cyl(g, 0.12, 1.0, m.white, x, 0, z, 10);
    box(g, 0.34, 0.3, 0.34, m.red, x, 1.0, z);
  }
  const sign = makeSign('Sanitary Landfill Cell 1', 10, 1.3);
  sign.position.set(cx, 4.2, F.z1 + 6.5);
  g.add(sign);
  for (const dx of [-4.6, 4.6]) box(g, 0.25, 4.2, 0.25, m.steel, cx + dx, 0, F.z1 + 6.4);
  for (const x of [F.x0 + 10, F.x1 - 10]) lightPole(g, m, x, F.z1 + 8, -1);
  return { id: 'landfill', nameBn: 'Sanitary Landfill', group: g };
}

/** small submersible pump head on the sump */
function pump(g: THREE.Object3D, m: Mats, x: number, z: number): void {
  box(g, 0.8, 0.6, 0.8, m.motor, x, 3.6, z);
}
