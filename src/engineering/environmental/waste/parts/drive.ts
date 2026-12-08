import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { box, lightPole } from '../../../core/prims';

/**
 * W4 access drive: from the gate (local z 104) to the END of the 6-lane road R6-13, which stops 55 m south of the pad at world (192, -2575) = local (-18, 160)
 * heading north-north-east (direction (3.7, -9.2) per 10 m). The drive starts 26 m wide (the haul road), leaves the gate straight south, bends onto the road's
 * line and ends 32 m wide on the road's last cross-section, so the 6-lane road now flows straight into the complex.
 * Like the campus drive it is part of the SITE (no AI traffic, no minimap line): a ribbon 7 cm above the real ground (`groundY`).
 */
export const DRIVE_END = { x: -18, z: 160, dx: 3.7 / Math.hypot(3.7, 9.2), dz: -9.2 / Math.hypot(3.7, 9.2), half: 16 };

export function buildDrive(m: Mats, groundY: (lx: number, lz: number) => number): InfraPart {
  const g = new THREE.Group();
  g.name = 'drive';
  const E = DRIVE_END;
  // centre line: cubic Bezier from the gate (0, 104) heading +z to the road end heading -dir
  const p0 = new THREE.Vector2(0, 104), p3 = new THREE.Vector2(E.x, E.z);
  const p1 = new THREE.Vector2(0, 122), p2 = new THREE.Vector2(E.x + E.dx * 18, E.z + E.dz * 18);
  const N = 24;
  const pos: number[] = [], idx: number[] = [];
  const pts: { c: THREE.Vector2; n: THREE.Vector2; half: number }[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    const c = new THREE.Vector2(
      u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    );
    const d = new THREE.Vector2(
      3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
      3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y),
    ).normalize();
    const n = new THREE.Vector2(-d.y, d.x);
    const half = 13 + (E.half - 13) * t * t;
    pts.push({ c, n, half });
    for (const s of [-1, 1]) {
      const x = c.x + n.x * half * s, z = c.y + n.y * half * s;
      pos.push(x, groundY(x, z) + 0.07, z);
    }
    if (i > 0) {
      const a = (i - 1) * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // make sure the ribbon faces up whatever the winding
  const nrm = geo.attributes.normal as THREE.BufferAttribute;
  if (nrm.getY(0) < 0) { idx.reverse(); geo.setIndex(idx); geo.computeVertexNormals(); }
  const rib = new THREE.Mesh(geo, m.asphalt);
  rib.name = 'drive-asphalt';
  g.add(rib);
  // centre median line (double yellow) and dashed lane lines, kerb-side lamps
  pts.forEach((p, i) => {
    if (i === 0 || i === N) return;
    const ang = Math.atan2(p.n.y, -p.n.x) + Math.PI / 2;
    const yc = groundY(p.c.x, p.c.y) + 0.1;
    const cl = box(g, 0.35, 0.02, 3.2, m.yellow, p.c.x, yc, p.c.y);
    cl.rotation.y = ang;
    if (i % 2 === 0) for (const s of [-1, 1]) {
      const x = p.c.x + p.n.x * p.half * 0.5 * s, z = p.c.y + p.n.y * p.half * 0.5 * s;
      const d = box(g, 0.2, 0.02, 3, m.white, x, groundY(x, z) + 0.1, z);
      d.rotation.y = ang;
    }
    if (i % 6 === 3) for (const s of [-1, 1]) {
      const x = p.c.x + p.n.x * (p.half + 1.5) * s, z = p.c.y + p.n.y * (p.half + 1.5) * s;
      const pole = new THREE.Group();
      lightPole(pole, m, 0, 0, 1);
      pole.rotation.y = Math.atan2(-p.n.y * s, p.n.x * s) ;
      pole.position.set(x, groundY(x, z), z);
      g.add(pole);
    }
  });
  return { id: 'drive', nameBn: 'Access Drive', group: g };
}
