import * as THREE from 'three';
import type { InfraPart } from '../core/types';
import type { Mats } from '../core/materials';
import { box, cyl } from '../core/prims';
import { every, type AnimSet } from '../core/anim';
import { VESSEL } from './layout';
import type { OMats } from './ctx';

/**
 * The platform supply vessel (PSV) lying at the boat landing: a ship hull with the cargo deck aft (towards the platform) and the bridge forward. It rolls and heaves gently on the swell.
 * The deck plate is a solid, so the player can step from the pontoon onto it.
 */
export function buildVessel(_mats: Mats, om: OMats, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'vessel';
  const ship = new THREE.Group();
  ship.position.set(VESSEL.x, 0, VESSEL.z);
  g.add(ship);
  const L = VESSEL.len;
  const W = VESSEL.wid;
  // hull: plan view with a pointed bow (+z), extruded 7 m from -4.5 up to +2.5 (draught 4.5 m, freeboard 2.5 m)
  const s = new THREE.Shape();
  const hw = W / 2;
  const pts: [number, number][] = [[-hw, -L / 2], [hw, -L / 2], [hw, L / 2 - 14], [hw * 0.6, L / 2 - 5], [0, L / 2], [-hw * 0.6, L / 2 - 5], [-hw, L / 2 - 14]];
  // shape (sx, sy) -> world (x = sx, z = -sy) after rotateX(-90deg): use -z as sy
  s.moveTo(pts[0][0], -pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], -pts[i][1]);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 7, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -4.5, 0);
  const hull = new THREE.Mesh(geo, om.vessel);
  ship.add(hull);
  anim.disposables.push(geo);
  // red anti-fouling band under the waterline is hidden by the sea; white boot-top stripe above it
  box(ship, W + 0.05, 0.5, L - 20, om.white, 0, 1.2, -4);
  // main deck plate (solid) over the aft 40 m, bulwark rails
  box(ship, W - 0.6, 0.4, 40, om.deckGrate, 0, 2.1, -L / 2 + 20);
  box(ship, 0.2, 1.2, 40, om.vessel, -W / 2 + 0.2, 2.5, -L / 2 + 20);
  box(ship, 0.2, 1.2, 40, om.vessel, W / 2 - 0.2, 2.5, -L / 2 + 20);
  // deck cargo: containers and pipe racks
  const cols = [om.container, om.container2, om.container3];
  for (let i = 0; i < 6; i++) {
    for (const sx of [-1, 1]) {
      if ((i + (sx > 0 ? 1 : 0)) % 3 === 2) continue;
      box(ship, 2.6, 2.6, 6, cols[(i + (sx > 0 ? 1 : 0)) % 3], sx * 3.2, 2.5, -L / 2 + 5 + i * 6.2);
    }
  }
  // accommodation + bridge forward, funnel
  box(ship, W - 3, 5.5, 11, om.white, 0, 2.5, 6);
  box(ship, W - 4, 3.2, 6, om.white, 0, 8.0, 7.5);
  box(ship, W - 4.2, 1.2, 0.2, om.glass, 0, 9.0, 10.55);
  box(ship, 2.2, 3.2, 2.2, om.lifeboat, 3, 8.0, 2);
  cyl(ship, 0.15, 5, om.deckGrate, 0, 11.2, 7.5, 6);
  box(ship, 0.4, 0.4, 0.4, om.lampRed, 0, 16.2, 7.5);
  // bow: anchor winch and mast
  box(ship, 2.4, 1.2, 2.4, om.deckGrate, 0, 2.3, L / 2 - 12);
  // swell: heave, roll and pitch
  every(anim, (t) => {
    ship.position.y = 0.22 * Math.sin(t * 0.7);
    ship.rotation.z = 0.018 * Math.sin(t * 0.55 + 0.6);
    ship.rotation.x = 0.012 * Math.sin(t * 0.43);
  });
  return { id: 'vessel', nameBn: 'Supply vessel at the boat landing', group: g };
}
