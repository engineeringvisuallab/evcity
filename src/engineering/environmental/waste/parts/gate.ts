import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { AnimSet, every } from '../../../core/anim';
import { box, building, cyl, lightPole, road } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L, SITE } from '../layout';

/** A waste collection truck: blue cab, grey compactor body with a yellow hopper, 6 wheels. Faces +z (rotate by PI to face north). */
export function truck(m: Mats): THREE.Group {
  const t = new THREE.Group();
  box(t, 2.4, 0.5, 8, m.steel, 0, 0.5, 0);
  box(t, 2.4, 2.0, 2.1, m.motor, 0, 1.0, 3.0);
  box(t, 2.0, 0.8, 0.1, m.glass, 0, 1.9, 4.08);
  box(t, 2.6, 2.4, 5, m.casing, 0, 1.0, -1.1);
  box(t, 2.6, 0.7, 1.4, m.yellow, 0, 3.2, -2.7);
  for (const z of [3, -1.6, -3.6]) for (const x of [-1.25, 1.25]) cyl(t, 0.5, 0.35, m.concreteDark, x, 0.5, z, 12).rotation.z = Math.PI / 2;
  t.clear(); // no decorative vehicles (user)
  return t;
}

/**
 * Gate, 26 m haul road with two lanes, cross road, gate house, two weighbridges (in lane + out lane), wheel wash on the out lane,
 * and 4 collection trucks that drive in (north), turn at the end of the haul road and drive out (south).
 */
export function buildGate(m: Mats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'gate';
  const { gate, laneIn, laneOut, haulHalf, crossZ, weigh, wash } = L;

  // roads: haul road (full length of the site), cross road, dashed centre line
  road(g, m.asphalt, 0, L.haulZ0, 0, L.haulZ1, haulHalf * 2);
  road(g, m.asphalt, SITE.minX - 4, crossZ, SITE.maxX + 4, crossZ, 10);
  for (let z = L.haulZ0 - 4; z > L.haulZ1; z -= 10) if (z < crossZ - 8 || z > crossZ + 8) box(g, 0.2, 0.02, 4, m.white, 0, 0.07, z);
  for (let x = SITE.minX; x < SITE.maxX; x += 10) if (Math.abs(x) > 16) box(g, 4, 0.02, 0.2, m.white, x, 0.07, crossZ);

  // gate house on the island between the lanes, barriers on both lanes, name sign on two posts
  building(g, m, { x: 0, z: gate.z - 3, w: 4, d: 6, h: 3.2, door: 'N' });
  for (const lx of [laneIn, laneOut]) {
    box(g, 0.4, 3.4, 0.4, m.steel, lx > 0 ? lx - 3.4 : lx + 3.4, 0, gate.z - 1);
    box(g, 5.6, 0.2, 0.2, m.red, lx > 0 ? lx - 0.6 : lx + 0.6, 3.0, gate.z - 1);
  }
  for (const dx of [-14, 14]) box(g, 0.6, 7.4, 0.6, m.steel, dx, 0, gate.z + 3);
  const sign = makeSign('Waste Management Complex', 28, 2.4);
  sign.position.set(0, 7.2, gate.z + 3);
  g.add(sign);

  // weighbridges: a steel platform level with the road (4 load cells under it), a cabin and a display, one per lane
  for (const [lx, name] of [[laneIn, 'IN'], [laneOut, 'OUT']] as const) {
    box(g, weigh.w, 0.25, weigh.len, m.steel, lx, 0.0, weigh.z);
    box(g, weigh.w - 0.5, 0.05, weigh.len - 0.5, m.concreteDark, lx, 0.27, weigh.z);
    const sx = lx > 0 ? lx + weigh.w / 2 + 3 : lx - weigh.w / 2 - 3;
    building(g, m, { x: sx, z: weigh.z - weigh.len / 2 - 1, w: 3, d: 3, h: 2.8, door: lx > 0 ? 'W' : 'E' });
    box(g, 0.2, 3.6, 0.2, m.steel, lx > 0 ? lx + weigh.w / 2 + 0.6 : lx - weigh.w / 2 - 0.6, 0, weigh.z - weigh.len / 2 - 1);
    const d = makeSign('WEIGHBRIDGE ' + name, 6, 0.9);
    d.position.set(lx, 4.4, weigh.z - weigh.len / 2 - 2);
    g.add(d);
  }

  // wheel wash on the out lane: a trough with water, two spray bars, a ramp at each end
  box(g, wash.w, 0.15, wash.len, m.concreteDark, laneOut, 0, wash.z);
  box(g, wash.w - 0.8, 0.05, wash.len - 1.6, m.waterClear, laneOut, 0.15, wash.z);
  for (const dx of [-wash.w / 2 - 0.2, wash.w / 2 + 0.2]) box(g, 0.15, 1.4, wash.len - 2, m.steel, laneOut + dx, 0, wash.z);
  box(g, 0.1, 0.1, wash.len - 2, m.yellow, laneOut - wash.w / 2 - 0.2, 1.4, wash.z);
  box(g, 0.1, 0.1, wash.len - 2, m.yellow, laneOut + wash.w / 2 + 0.2, 1.4, wash.z);

  // 4 trucks: in lane north to the turning point, half circle, out lane south, repeat
  const R = (laneOut - laneIn) / 2;
  const north = gate.z + 4, turn = L.turnZ;
  const seg1 = north - turn, arc = Math.PI * R, per = seg1 * 2 + arc;
  const v = 4.5;
  const trucks = [0, 1, 2, 3].map((i) => ({ grp: truck(m), s0: (per / 4) * i }));
  for (const tr of trucks) g.add(tr.grp);
  every(anim, (t) => {
    for (const tr of trucks) {
      const u = (tr.s0 + v * t) % per;
      let x: number, z: number, yaw: number;
      if (u < seg1) { x = laneIn; z = north - u; yaw = Math.PI; }
      else if (u < seg1 + arc) { const a = (u - seg1) / R; x = Math.cos(Math.PI - a) * R; z = turn - Math.sin(a) * R; yaw = Math.PI - a; }
      else { x = laneOut; z = turn + (u - seg1 - arc); yaw = 0; }
      tr.grp.position.set(x, 0.08, z);
      tr.grp.rotation.y = yaw;
      tr.grp.visible = z < gate.z + 1; // the truck leaves through the gate and comes back in at the start (hidden outside)
    }
  });

  // street lights along the haul road
  for (let z = 88; z > L.haulZ1 + 10; z -= 30) {
    lightPole(g, m, -haulHalf - 1.5, z, 1);
    lightPole(g, m, haulHalf + 1.5, z, -1);
  }
  return { id: 'gate', nameBn: 'Gate, Weighbridge & Wheel Wash', group: g };
}
