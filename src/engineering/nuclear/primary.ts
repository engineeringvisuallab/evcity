import * as THREE from 'three';
import type { InfraPart } from '../core/types';
import type { Mats } from '../core/materials';
import type { AnimSet } from '../core/anim';
import { flow, spin } from '../core/anim';
import { box, cyl, pipe, sphere, V } from '../core/prims';
import { L, LOOP } from './layout';
import type { NMats } from './ctx';

/** point relative to the containment centre (the group is placed at the centre) */
const P = (rho: number, ang: number, y: number): THREE.Vector3 => V(rho * Math.cos(ang), y, -rho * Math.sin(ang));
/** tangent direction (increasing angle) at ang */
const T = (ang: number): THREE.Vector3 => V(-Math.sin(ang), 0, -Math.cos(ang));

/**
 * N-4: primary loop. 4 loops: reactor vessel -> hot leg -> steam generator (U-tubes, see-through lower shell) -> cold leg -> reactor coolant pump -> vessel.
 * One pressurizer (on loop 0's hot leg via the surge line). Orange dots = hot water (about 325 C), blue dots = cooled water (about 290 C).
 * Water stays at about 155 bar so it does not boil; it never leaves this closed loop.
 */
export function buildPrimaryLoop(_m: Mats, n: NMats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'primary';
  const root = new THREE.Group();
  root.position.set(L.reactor.x, 0, L.reactor.z);
  g.add(root);
  const vessel = V(0, 0, 0);
  void vessel;

  for (let i = 0; i < LOOP.count; i++) {
    const a = LOOP.a0 + (i * Math.PI * 2) / LOOP.count;
    const sgA = a + LOOP.sgOff;
    const c = P(LOOP.sgRho, sgA, 0);
    const tan = T(sgA);
    // ---- steam generator: lower shell (see-through, U-tubes inside), upper steam drum, dome
    const lower = cyl(root, 2.1, 9, n.sgGlass, c.x, 2, c.z, 20);
    lower.name = 'sg-lower-' + i;
    cyl(root, 2.2, 1.0, n.sgShell, c.x, 1.2, c.z, 20); // channel head (bowl) with the divider plate
    sphere(root, 2.2, n.sgShell, c.x, 1.7, c.z).scale.set(1, 0.5, 1);
    box(root, 0.15, 1.0, 4.2, n.vesselDark, c.x, 1.2, c.z).rotation.y = Math.atan2(tan.x, tan.z) + Math.PI / 2;
    for (let k = -3; k <= 3; k++) {
      // U-tubes: two thin verticals (hot side and cold side) joined at the top
      for (const s of [-1, 1]) {
        const off = tan.clone().multiplyScalar(s * (0.5 + Math.abs(k) * 0.2 + 0.2));
        const side = V(-tan.z, 0, tan.x).multiplyScalar(k * 0.45);
        cyl(root, 0.05, 8, n.tube, c.x + off.x + side.x, 2.6, c.z + off.z + side.z, 6);
      }
    }
    cyl(root, 3.0, 8.5, n.sgShell, c.x, 11, c.z, 24); // steam drum (wider)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.0, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), n.sgShell);
    dome.position.set(c.x, 19.5, c.z);
    root.add(dome);
    cyl(root, 0.5, 2.2, n.sgShell, c.x, 22.3, c.z, 10); // main steam outlet nozzle (pipes in N-5)
    // support columns
    for (const s of [-1, 1]) cyl(root, 0.35, 1.4, n.vesselDark, c.x + tan.x * 1.6 * s, 0, c.z + tan.z * 1.6 * s, 8);

    // ---- hot leg: nozzle -> out -> down -> into the hot side of the steam generator bowl
    const hotPort = c.clone().addScaledVector(tan, -1.1).setY(2.6);
    const hot = [P(3.4, a, LOOP.hotY), P(9.2, a, LOOP.hotY), P(9.2, a, 6.5), V(hotPort.x, 6.5, hotPort.z), hotPort];
    pipe(root, hot, 0.5, n.hotPipe);
    // ---- cold leg: SG cold side -> down -> pump -> up -> vessel cold nozzle
    const coldPort = c.clone().addScaledVector(tan, 1.1).setY(2.4);
    const pumpA = a + LOOP.pumpOff;
    const pumpPos = P(LOOP.pumpRho, pumpA, 0);
    const cold1 = [coldPort, V(coldPort.x, 0.9, coldPort.z), V(pumpPos.x + 2.2 * Math.cos(pumpA), 0.9, pumpPos.z - 2.2 * Math.sin(pumpA)), V(pumpPos.x, 0.9, pumpPos.z)];
    pipe(root, cold1, 0.5, n.coldPipe);
    // reactor coolant pump: casing + tall motor + spinning flywheel
    sphere(root, 1.4, n.pump, pumpPos.x, 1.9, pumpPos.z);
    cyl(root, 1.0, 4.2, n.motor, pumpPos.x, 3.0, pumpPos.z, 16);
    const fw = cyl(root, 0.9, 0.25, n.flywheel, pumpPos.x, 7.3, pumpPos.z, 16);
    const mark = box(fw, 0.18, 0.28, 1.6, n.rod, 0, 0.0, 0);
    mark.position.y = 0.2;
    spin(anim, fw, 'y', 7);
    cyl(root, 0.35, 0.8, n.vesselDark, pumpPos.x, 7.2, pumpPos.z, 8);
    // cold leg from the pump up to the vessel
    const nozA = pumpA;
    const cold2 = [V(pumpPos.x, 1.9, pumpPos.z), P(LOOP.pumpRho, pumpA, LOOP.coldY), P(3.4, nozA, LOOP.coldY)];
    pipe(root, cold2, 0.5, n.coldPipe);
    // cold-leg nozzle on the vessel (the hot-leg nozzles are built in reactor.ts)
    const nz = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.0, 14), n.vesselDark);
    nz.rotation.z = Math.PI / 2;
    const holder = new THREE.Group();
    holder.rotation.y = nozA;
    nz.position.set(3.3, LOOP.coldY, 0);
    holder.add(nz);
    root.add(holder);

    // ---- flow dots: hot water along the hot leg and UP the hot side of the tubes, cold water down the cold side, along the cold leg, through the pump
    const hotFlow = [...hot, V(hotPort.x, 9.5, hotPort.z)];
    flow(anim, root, hotFlow, { color: 0xff7a1a, speed: 4.2, spacing: 2.4, size: 0.22 });
    const coldFlow = [V(coldPort.x, 9.5, coldPort.z), coldPort, ...cold1.slice(1), ...cold2.slice(1)];
    flow(anim, root, coldFlow, { color: 0x4cc9f0, speed: 4.2, spacing: 2.4, size: 0.22 });
  }

  // ---- pressurizer on loop 0: keeps the loop at about 155 bar. Heaters raise the pressure, spray lowers it. Surge line joins the hot leg.
  const pa = LOOP.a0 + 1.05;
  const pp = P(11.2, pa, 0);
  cyl(root, 1.5, 12, n.vessel, pp.x, 3, pp.z, 20);
  const top = new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), n.vessel);
  top.position.set(pp.x, 15, pp.z);
  root.add(top);
  const bot = new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), n.vessel);
  bot.position.set(pp.x, 3, pp.z);
  root.add(bot);
  // see-through window band showing water (below) and steam (above); heaters glow at the bottom
  cyl(root, 1.56, 3.0, n.sgGlass, pp.x, 4.0, pp.z, 20);
  const heater = cyl(root, 1.1, 0.6, n.heater, pp.x, 3.4, pp.z, 16);
  heater.name = 'fx';
  const surge = [P(9.2, LOOP.a0, 6.5), V(pp.x * 0.85, 5.2, pp.z * 0.85), V(pp.x, 3.0, pp.z)];
  void surge;
  pipe(root, [P(9.2, LOOP.a0, 6.5), P(10.2, LOOP.a0 + 0.55, 5.2), V(pp.x, 3.0, pp.z)], 0.3, n.hotPipe);
  // spray line from the top back to a cold leg (shown as a thin blue pipe)
  pipe(root, [V(pp.x, 16.6, pp.z), V(pp.x, 18.2, pp.z), V(pp.x - 1.5, 18.2, pp.z - 1.5)], 0.18, n.coldPipe);
  // safety valves on top
  for (const s of [-0.6, 0.6]) cyl(root, 0.22, 1.2, n.rod, pp.x + s, 16.3, pp.z, 8);

  return { id: 'primary', nameBn: 'Primary Loop: Steam Generators, Coolant Pumps, Pressurizer', group: g };
}
