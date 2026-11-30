import * as THREE from 'three';
import type { InfraPart } from '../../../core/types';
import type { Mats } from '../../../core/materials';
import { box, lightPole } from '../../../core/prims';
import { L } from '../layout';

/**
 * Access drive: from the pad edge (local z 90) straight south to the 6-lane road R6-7, a T-junction with a widening mouth.
 * It is part of the SITE, not of the road network (no AI traffic, no minimap line, no signs). It follows the real ground (`groundY`) 7 cm above it.
 * The road R6-7 passes south of the pad along the line z(local) = 177 + (x + 102) * 0.396 (edge of its asphalt + shoulder, measured on the road data in C1b);
 * the last cross-section follows that line, 0.8 m short of it, so the drive never fights the road surface.
 */
export function buildDrive(m: Mats, groundY: (lx: number, lz: number) => number): InfraPart {
  const g = new THREE.Group();
  g.name = 'drive';
  const X = L.gate.x;
  const Z0 = 88, ZM = 168;
  const edgeZ = (x: number): number => 177 + (x + 102) * 0.396 - 0.8;
  type Sec = { xl: number; zl: number; xr: number; zr: number };
  const secs: Sec[] = [];
  for (let z = Z0; z <= ZM; z += 6) secs.push({ xl: X - 4, zl: z, xr: X + 4, zr: z });
  // mouth: from 8 m to 24 m wide over the last stretch, ending on the road edge line
  secs.push({ xl: X - 8, zl: edgeZ(X - 8) - 8, xr: X + 8, zr: edgeZ(X + 8) - 8 });
  secs.push({ xl: X - 12, zl: edgeZ(X - 12), xr: X + 12, zr: edgeZ(X + 12) });
  const pos: number[] = [];
  const idx: number[] = [];
  secs.forEach((s, i) => {
    pos.push(s.xl, groundY(s.xl, s.zl) + 0.07, s.zl, s.xr, groundY(s.xr, s.zr) + 0.07, s.zr);
    if (i > 0) {
      const a = (i - 1) * 2, b = a + 1, c = i * 2, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const ribbon = new THREE.Mesh(geo, m.asphalt);
  ribbon.name = 'drive-asphalt';
  g.add(ribbon);
  // dashed centre line and street lights on both sides
  for (let z = Z0 + 4; z < ZM - 4; z += 10) {
    const d = box(g, 0.2, 0.02, 3.5, m.white, X, groundY(X, z) + 0.1, z);
    d.name = 'dash';
  }
  for (let z = Z0 + 12; z < ZM - 10; z += 30) {
    const side = Math.round((z - Z0) / 30) % 2 ? 1 : -1;
    const pole = new THREE.Group();
    lightPole(pole, m, 0, 0, -side);
    pole.position.set(X + side * 6, groundY(X + side * 6, z), z);
    g.add(pole);
  }
  return { id: 'drive', nameBn: 'Access Drive', group: g };
}
