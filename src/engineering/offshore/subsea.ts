import * as THREE from 'three';
import type { InfraPart } from '../core/types';
import type { Mats } from '../core/materials';
import { box, cyl, sphere, V } from '../core/prims';
import { flow, type AnimSet } from '../core/anim';
import { P, PL, SITE, SUBSEA_WELL, TURBINES } from './layout';
import { strut, type OCtx, type OMats } from './ctx';

/** A pipe lying on the sea bed along a polyline of (x, z) points: follows the real sea bed height (ctx.seabed) every `step` m and sits 0.15 m above it. Returns the 3D points (for flow dots). */
function seabedLine(parent: THREE.Object3D, ctx: OCtx, way: [number, number][], r: number, mat: THREE.Material, step = 12): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let k = 0; k + 1 < way.length; k++) {
    const a = way[k];
    const b = way[k + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let i = k === 0 ? 0 : 1; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n;
      const z = a[1] + ((b[1] - a[1]) * i) / n;
      pts.push(V(x, ctx.seabed(x, z) + r + 0.15, z));
    }
  }
  for (let i = 0; i + 1 < pts.length; i++) strut(parent, pts[i], pts[i + 1], r, mat, 10);
  for (let i = 1; i + 1 < pts.length; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
    m.position.copy(pts[i]);
    parent.add(m);
  }
  return pts;
}

/**
 * Everything on the sea bed: the oil and gas export pipelines (riser base -> north edge of the area, towards the shore), a satellite well with its own flowline to the
 * platform riser, the wind farm's inter-array cables and the power cable up to the platform's J-tube. The flow dots (oil orange, gas yellow, electricity gold) show what flows.
 */
export function buildSubsea(mats: Mats, om: OMats, ctx: OCtx, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'subsea';
  const north = SITE.minZ + 10; // the lines end 10 m inside the fence line (the buoy 3 m further north)

  // --- export pipelines: they leave the riser bases and run north along the sea bed (about 4 m apart), end at a pipeline end manifold (PLEM) at the edge of the area
  const lines: { x: number; mat: THREE.Material; color: number; name: string }[] = [
    { x: PL.x + P.oilRiser.x, mat: om.pipeOil, color: 0xff9a3c, name: 'oil' },
    { x: PL.x + P.gasRiser.x, mat: om.pipeGas, color: 0xfff176, name: 'gas' },
  ];
  for (const L of lines) {
    const z0 = PL.z + P.oilRiser.z;
    const pts = seabedLine(g, ctx, [[L.x, z0], [L.x, north]], 0.5, L.mat, 14);
    flow(anim, g, pts, { color: L.color, speed: 4, spacing: 7, size: 0.5 });
    // concrete weight-coat collars every 28 m (they keep the pipe from floating and protect it)
    for (let i = 2; i < pts.length; i += 2) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 2.2, 12), mats.concreteDark);
      c.position.copy(pts[i]);
      c.quaternion.setFromUnitVectors(V(0, 1, 0), V(0, 0, 1));
      g.add(c);
    }
    // PLEM at the end: a small steel frame with a valve block and an isolation valve wheel
    const e = pts[pts.length - 1];
    box(g, 2.6, 0.5, 3.6, om.subseaFrame, e.x, e.y - 0.6, e.z - 1.2);
    box(g, 1.0, 1.4, 1.0, om.tree, e.x, e.y - 0.2, e.z - 1.2);
    cyl(g, 0.3, 0.2, om.wheel, e.x, e.y + 1.2, e.z - 1.2, 10);
  }
  // pipe-line marker buoy at the northern end so boats see where the lines leave (the lines stay far below the surface)
  for (const L of lines) {
    const e = ctx.seabed(L.x, north - 3.2);
    cyl(g, 0.05, -e - 0.2, om.deckGrate, L.x, e, north - 3.2, 6); // mooring line
    sphere(g, 0.9, om.lifeboat, L.x, 0.3, north - 3.2); // the buoy floats
  }

  // --- satellite (subsea) well: a Christmas tree ON the sea bed, with a flowline to the platform's oil riser base (route: round the west side of the jacket, then south -> north)
  {
    const wx = SUBSEA_WELL.x;
    const wz = SUBSEA_WELL.z;
    const wy = ctx.seabed(wx, wz);
    box(g, 6.5, 0.6, 6.5, om.mudmat, wx, wy - 0.3, wz);
    box(g, 4.4, 0.25, 4.4, om.subseaFrame, wx, wy + 3.2, wz);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.25, 3.4, 0.25, om.subseaFrame, wx + sx * 2.1, wy + 0.2, wz + sz * 2.1);
    cyl(g, 0.7, 1.0, om.tree, wx, wy + 0.3, wz, 12);
    box(g, 1.2, 1.8, 1.0, om.tree, wx, wy + 1.3, wz);
    cyl(g, 0.3, 0.6, om.tree, wx, wy + 3.1, wz, 10);
    cyl(g, 0.3, 0.16, om.wheel, wx + 0.9, wy + 2.0, wz, 8);
    const rx = PL.x + P.oilRiser.x - 3;
    const rz = PL.z + P.oilRiser.z;
    const way: [number, number][] = [[wx + 3.5, wz], [-112, -14], [rx, -14], [rx, rz]];
    const pts = seabedLine(g, ctx, way, 0.3, om.pipeMulti, 10);
    flow(anim, g, pts, { color: 0xc67c3a, speed: 3, spacing: 5, size: 0.3 });
    // umbilical (thin black line, 1.5 m beside the flowline: hydraulics, power and chemicals from the platform)
    seabedLine(g, ctx, way.map(([x, z]) => [x - 1.5, z + (z === rz ? -1 : 0)] as [number, number]), 0.1, om.cable, 10);
    // jumper from the flowline end to the riser base
    seabedLine(g, ctx, [[rx, rz], [PL.x + P.oilRiser.x, rz]], 0.25, om.pipeMulti, 3);
  }

  // --- wind farm cables: turbine 1 -> turbine 2 -> turbine 3, and a power cable from turbine 2 to the platform J-tube
  {
    const T = TURBINES;
    for (let i = 0; i + 1 < T.length; i++) {
      const pts = seabedLine(g, ctx, [[T[i].x, T[i].z], [T[i + 1].x, T[i + 1].z]], 0.17, om.cable, 16);
      flow(anim, g, pts, { color: 0xffd54a, speed: 8, spacing: 9, size: 0.3 });
    }
    const jx = PL.x + P.jTube.x;
    const jz = PL.z + P.jTube.z;
    const pts = seabedLine(g, ctx, [[T[1].x, T[1].z], [jx + 2, jz]], 0.17, om.cable, 16);
    flow(anim, g, pts, { color: 0xffd54a, speed: 8, spacing: 9, size: 0.3 });
  }

  return { id: 'subsea', nameBn: 'Sea-bed pipelines, cables and subsea well', group: g };
}
