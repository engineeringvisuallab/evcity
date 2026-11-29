import * as THREE from 'three';
import type { InfraPart } from '../core/types';
import type { Mats } from '../core/materials';
import type { AnimSet } from '../core/anim';
import { box, cyl, road } from '../core/prims';
import { every } from '../core/anim';
import { L } from './layout';
import { power, rodPos } from './state';
import type { NMats } from './ctx';

const CUT = 0.9; // half-angle (rad) of the opening, centred on +x (east): about 103 degrees

/** N-3: reactor containment (cut open so the inside shows), reactor vessel, fuel core, control rods that go up and down, polar crane, hatch. */
export function buildReactor(m: Mats, n: NMats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'reactor';
  const R = L.reactor;
  const root = new THREE.Group();
  root.position.set(R.x, 0, R.z);
  g.add(root);

  // access road from the spine
  road(g, m.asphalt, R.x + R.r + 2, R.z, 0, R.z, 6);

  // foundation raft and ring footing
  cyl(root, R.r + 3, 1.2, m.concreteDark, 0, 0, 0, 48);

  // containment wall: open cylinder with a wedge missing; theta 0 = +z, grows towards +x, so +x opening is at theta = pi/2
  const start = Math.PI / 2 + CUT;
  const len = Math.PI * 2 - 2 * CUT;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R.r, R.r, R.wallH, 48, 1, true, start, len), n.shell);
  wall.position.y = 1.2 + R.wallH / 2;
  root.add(wall);
  const liner = new THREE.Mesh(new THREE.CylinderGeometry(R.r - 1.4, R.r - 1.4, R.wallH, 48, 1, true, start, len), n.shellInner);
  liner.position.y = 1.2 + R.wallH / 2;
  root.add(liner);
  // the two cut faces (wall thickness) so the wall looks 1.4 m thick
  for (const s of [-1, 1]) {
    const a = Math.PI / 2 + s * CUT;
    const face = box(root, 1.4, R.wallH, 0.3, n.cutFace, Math.sin(a) * (R.r - 0.7), 1.2, Math.cos(a) * (R.r - 0.7));
    face.rotation.y = a - Math.PI / 2;
  }
  // dome: top half of a sphere, scaled to the dome height; sphere phi 0 = -x, so +x is phi = pi
  const dStart = Math.PI + CUT;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R.r, 48, 16, dStart, len, 0, Math.PI / 2), n.shell);
  dome.scale.set(1, R.domeH / R.r, 1);
  dome.position.y = 1.2 + R.wallH;
  root.add(dome);
  const domeIn = new THREE.Mesh(new THREE.SphereGeometry(R.r - 1.4, 48, 16, dStart, len, 0, Math.PI / 2), n.shellInner);
  domeIn.scale.set(1, (R.domeH - 1) / (R.r - 1.4), 1);
  domeIn.position.y = 1.2 + R.wallH;
  root.add(domeIn);
  // floor inside
  cyl(root, R.r - 1.4, 0.3, m.concrete, 0, 1.2, 0, 48);

  // primary shield (thick concrete ring around the vessel) and the reactor cavity
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 11, 32, 1, true), n.shield);
  sh.position.y = 1.5 + 5.5;
  root.add(sh);
  cyl(root, 7, 0.6, n.shield, 0, 1.5 + 11 - 0.6, 0, 32).name = 'shieldTop';

  // reactor vessel: steel cylinder with a rounded bottom and a domed head
  const vy = 1.5;
  cyl(root, 2.4, 11, n.vessel, 0, vy + 0.5, 0, 28);
  const bottom = new THREE.Mesh(new THREE.SphereGeometry(2.4, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), n.vessel);
  bottom.position.y = vy + 0.5;
  root.add(bottom);
  const head = new THREE.Mesh(new THREE.SphereGeometry(2.5, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), n.vessel);
  head.position.y = vy + 11.5;
  root.add(head);
  cyl(root, 2.7, 0.7, n.vesselDark, 0, vy + 11.2, 0, 28); // closure flange
  // inlet / outlet nozzles (4 loops, hot and cold legs get connected in N-4)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const nz = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.4, 14), n.vesselDark);
    nz.rotation.z = Math.PI / 2;
    const holder = new THREE.Group();
    holder.rotation.y = a;
    nz.position.set(3.3, vy + 8.3, 0);
    holder.add(nz);
    root.add(holder);
  }
  // water around the core (see-through) and the fuel core
  cyl(root, 2.2, 7, n.water, 0, vy + 1.2, 0, 28);
  const core = cyl(root, 1.9, 4.2, n.core, 0, vy + 2.4, 0, 24);
  core.name = 'fx';
  // fuel assemblies: a grid of tall thin boxes (square lattice, round outline)
  const fuel = new THREE.Group();
  const pitch = 0.46;
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      if (Math.hypot(i, j) > 4.2) continue;
      box(fuel, 0.38, 4.3, 0.38, n.fuel, i * pitch, 0, j * pitch);
    }
  fuel.position.y = vy + 2.35;
  root.add(fuel);
  // control rods: dark rods above the core, a few of them, all slide together between "inserted" (down) and "withdrawn" (up)
  const rods = new THREE.Group();
  rods.name = 'rods';
  const rodList: THREE.Mesh[] = [];
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      if (Math.hypot(i, j) > 2.3 || (i + j) % 2 !== 0) continue;
      const r = cyl(rods, 0.09, 9, n.rod, i * pitch * 1.9, 0, j * pitch * 1.9, 8);
      rodList.push(r);
    }
  rods.position.y = vy + 6.8;
  root.add(rods);
  // control rod drive mechanisms on the head
  for (const r of rodList) cyl(root, 0.16, 3.2, n.vesselDark, r.position.x, vy + 14, r.position.z, 8);

  // polar crane: ring girder + bridge inside the dome (used to lift the vessel head at refuelling)
  const cr = R.r - 3;
  const ringHolder = new THREE.Group();
  ringHolder.rotation.y = -CUT;
  ringHolder.position.y = 1.2 + R.wallH - 3;
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(cr, 0.35, 6, 48, len), n.crane);
  ringMesh.rotation.x = Math.PI / 2;
  ringHolder.add(ringMesh);
  root.add(ringHolder);
  box(root, 2 * cr - 2, 0.9, 1.4, n.crane, 0, 1.2 + R.wallH - 3.9, 0);

  // equipment hatch + personnel airlock on the outside wall (north-west, away from the opening)
  const ha = Math.PI * 1.25;
  const hatchHolder = new THREE.Group();
  hatchHolder.rotation.y = ha;
  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 1.2, 24), n.hatch);
  hatch.rotation.x = Math.PI / 2;
  hatch.position.set(0, 8, R.r);
  hatchHolder.add(hatch);
  root.add(hatchHolder);
  box(root, 3, 4.5, 3, n.hatch, Math.sin(ha + 0.55) * (R.r + 1), 1.2, Math.cos(ha + 0.55) * (R.r + 1));

  // animation: rods slide up and down every 16 s (a power manoeuvre); every 90 s a scram demonstration drops them all (see state.ts). The core glow follows the rods.
  every(anim, (t) => {
    const up = rodPos(t);
    rods.position.y = vy + 6.8 + up * 2.6;
    const p = power(t);
    n.core.emissiveIntensity = 0.3 + 1.7 * p;
    n.core.color.setRGB(1, 0.45 + 0.35 * p, 0.15 + 0.1 * p);
  });
  return { id: 'reactor', nameBn: 'Reactor Containment, Vessel, Fuel & Control Rods', group: g };
}
