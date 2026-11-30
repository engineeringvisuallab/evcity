import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { AnimSet, every } from '../../../core/anim';
import { box, cyl, sphere } from '../../../core/prims';
import { makeSign } from '../../../core/Labels';
import { L } from '../layout';

const R_OUT = 18, R_IN = 12, HALF = 17, R_MID = 15;

function stadium(r: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-HALF, r);
  s.lineTo(HALF, r);
  s.absarc(HALF, 0, r, Math.PI / 2, -Math.PI / 2, true);
  s.lineTo(-HALF, -r);
  s.absarc(-HALF, 0, r, -Math.PI / 2, Math.PI / 2, true);
  return s;
}

/** Sports ground: red running track (stadium shape), football pitch with lines and goals, 4 floodlights, bleachers, 5 runners on the track. */
export function buildSports(m: Mats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'sports';
  const { x: cx, z: cz } = L.sports;
  const shape = stadium(R_OUT);
  shape.holes.push(new THREE.Path(stadium(R_IN).getPoints(24)));
  const track = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), m.red);
  track.rotation.x = -Math.PI / 2;
  track.position.set(cx, 0.05, cz);
  g.add(track);

  // pitch: lawn, white lines, centre line, two goals
  box(g, 56, 0.05, 22, m.lawn, cx, 0.02, cz);
  for (const dz of [-11, 11]) box(g, 56, 0.02, 0.2, m.white, cx, 0.08, cz + dz);
  for (const dx of [-28, 28]) box(g, 0.2, 0.02, 22, m.white, cx + dx, 0.08, cz);
  box(g, 0.2, 0.02, 22, m.white, cx, 0.08, cz);
  cyl(g, 3, 0.02, m.white, cx, 0.07, cz, 24);
  cyl(g, 2.6, 0.03, m.lawn, cx, 0.075, cz, 24);
  for (const dx of [-28, 28]) {
    for (const dz of [-3.6, 3.6]) box(g, 0.14, 2.4, 0.14, m.white, cx + dx, 0, cz + dz);
    box(g, 0.14, 0.14, 7.4, m.white, cx + dx, 2.4, cz);
  }

  // 4 floodlight masts at the corners
  for (const [dx, dz] of [[-31, -20], [31, -20], [-31, 20], [31, 20]]) {
    cyl(g, 0.2, 15, m.steel, cx + dx, 0, cz + dz, 8);
    box(g, 2.4, 1, 0.4, m.yellow, cx + dx, 15, cz + dz);
  }

  // bleachers on the north side: 3 tiers, back to the north
  for (let i = 0; i < 3; i++) box(g, 30, 0.5 + 0.5 * i, 1.2, m.concrete, cx, 0, cz - R_OUT - 1.6 - i * 1.2);
  const sg = makeSign('Sports Ground', 12, 1.6);
  sg.position.set(cx, 3.4, cz - R_OUT - 5.4);
  g.add(sg);

  // 5 runners (body + head) go round the middle lane at different speeds
  const per = 2 * 2 * HALF + 2 * Math.PI * R_MID;
  const runners: { grp: THREE.Group; v: number; s0: number }[] = [];
  for (let i = 0; i < 5; i++) {
    const grp = new THREE.Group();
    box(grp, 0.4, 1.0, 0.3, i % 2 ? m.motor : m.yellow, 0, 0.6, 0);
    sphere(grp, 0.22, m.sand, 0, 1.8, 0);
    box(grp, 0.15, 0.6, 0.15, m.steel, 0, 0, 0);
    g.add(grp);
    runners.push({ grp, v: 2.6 + i * 0.35, s0: i * 18 });
  }
  const place = (grp: THREE.Group, s: number): void => {
    const u = ((s % per) + per) % per;
    const top = 2 * HALF, arc = Math.PI * R_MID;
    let x: number, z: number, yaw: number;
    if (u < top) { x = -HALF + u; z = R_MID; yaw = 0; }
    else if (u < top + arc) { const a = Math.PI / 2 - (u - top) / R_MID; x = HALF + Math.cos(a) * R_MID; z = Math.sin(a) * R_MID; yaw = Math.atan2(Math.cos(a), Math.sin(a)); }
    else if (u < 2 * top + arc) { x = HALF - (u - top - arc); z = -R_MID; yaw = Math.PI; }
    else { const a = -Math.PI / 2 - (u - 2 * top - arc) / R_MID; x = -HALF + Math.cos(a) * R_MID; z = Math.sin(a) * R_MID; yaw = Math.atan2(Math.cos(a), Math.sin(a)); }
    grp.position.set(cx + x, 0.06, cz + z);
    grp.rotation.y = yaw;
  };
  every(anim, (t) => {
    for (const r of runners) place(r.grp, r.s0 + r.v * t);
  });
  return { id: 'sports', nameBn: 'Sports Ground', group: g };
}
