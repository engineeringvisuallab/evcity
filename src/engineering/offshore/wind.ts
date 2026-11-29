import * as THREE from 'three';
import type { InfraPart } from '../core/types';
import type { Mats } from '../core/materials';
import { box, cyl } from '../core/prims';
import { every, spin, type AnimSet } from '../core/anim';
import { TURBINES, WT } from './layout';
import type { OCtx, OMats } from './ctx';

/** A rotor blade lying in the XY plane (length along +y, chord along x), thin along z. */
function bladeGeometry(len: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-1.5, 0);
  s.lineTo(1.5, 0);
  s.lineTo(1.2, 0.14 * len);
  s.lineTo(0.55, 0.55 * len);
  s.lineTo(0.18, len);
  s.lineTo(-0.1, len);
  s.lineTo(-0.5, 0.55 * len);
  s.lineTo(-1.2, 0.14 * len);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false });
  geo.translate(0, 0, -0.17);
  return geo;
}

/**
 * Three offshore wind turbines on monopiles (5 MW class: hub 95 m, blade 55 m, rotor diameter about 112 m). Every turbine: steel monopile driven into the sea bed, yellow transition piece with
 * boat landing and ladder, platform, tapered tower, nacelle that turns to the wind, hub and three blades that spin.
 */
export function buildWind(mats: Mats, om: OMats, ctx: OCtx, anim: AnimSet): InfraPart {
  const g = new THREE.Group();
  g.name = 'wind';
  const blade = bladeGeometry(WT.blade);
  anim.disposables.push(blade);
  TURBINES.forEach((T, idx) => {
    const tg = new THREE.Group();
    tg.position.set(T.x, 0, T.z);
    g.add(tg);
    const sb = ctx.seabed(T.x, T.z);
    // monopile (one big steel tube: 6.6 m across, driven 30 m or more into the sea bed) and transition piece
    cyl(tg, WT.monoR, WT.tpTop - sb, om.jacket, 0, sb, 0, 24);
    cyl(tg, WT.monoR + 0.25, 17, om.transition, 0, 5.5, 0, 24); // transition piece (yellow: the part that is hit by waves and ships)
    cyl(tg, WT.monoR + 0.4, 0.5, om.transition, 0, WT.platformY - 0.25, 0, 24);
    // work platform with railing round it
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 0.4, 24), om.deckSlab);
    plat.position.y = WT.platformY;
    tg.add(plat);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      box(tg, 0.06, 1.1, 0.06, mats.yellow, Math.cos(a) * 5.1, WT.platformY + 0.2, Math.sin(a) * 5.1);
    }
    const rail = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.04, 6, 32), mats.yellow);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = WT.platformY + 1.2;
    tg.add(rail);
    // boat landing: ladder from the water to the platform on the south side + fenders
    box(tg, 1.2, WT.platformY + 1.5, 0.12, om.deckGrate, 0, -1.5, WT.monoR + 0.6);
    for (let y = -0.5; y < WT.platformY; y += 0.9) box(tg, 1.0, 0.06, 0.2, om.anode, 0, y, WT.monoR + 0.75);
    box(tg, 0.5, 6, 0.5, om.mudmat, -1.2, -3, WT.monoR + 0.9);
    box(tg, 0.5, 6, 0.5, om.mudmat, 1.2, -3, WT.monoR + 0.9);
    // J-tube for the cable on the side facing the platform (west)
    cyl(tg, 0.3, WT.platformY + 3 - sb, om.cable, -WT.monoR - 0.7, sb, 0, 8);
    // tower
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(WT.tower.rTop, WT.tower.rBase, WT.hub - WT.platformY - 2, 24), om.towerWhite);
    tower.position.y = WT.platformY + 0.2 + (WT.hub - WT.platformY - 2) / 2;
    tg.add(tower);
    const hubY = WT.hub;
    // nacelle on a yaw bearing: turns slowly to follow the wind
    const nac = new THREE.Group();
    nac.position.y = hubY;
    tg.add(nac);
    cyl(nac, WT.tower.rTop + 0.3, 1.0, om.beam, 0, -2.2, 0, 16);
    box(nac, 4.2, 4.4, 12, om.towerWhite, 0, -2.0, 3.5); // housing: gearbox + generator inside
    box(nac, 3.2, 0.5, 4, om.deckGrate, 0, 2.6, 5); // cooling radiator / anemometer deck
    cyl(nac, 0.06, 2.2, om.deckGrate, 0.8, 2.6, 7, 6); // wind sensor mast
    box(nac, 0.5, 0.5, 0.5, om.lampRed, 0, 2.7, 8.4); // aviation light
    // rotor: hub (spinner) + 3 blades; rotor axis = z, it faces -z (north)
    const rotor = new THREE.Group();
    rotor.position.set(0, 0, -3.2);
    nac.add(rotor);
    const spinner = new THREE.Mesh(new THREE.SphereGeometry(2.3, 20, 14), om.towerWhite);
    spinner.scale.z = 1.5;
    rotor.add(spinner);
    for (let b = 0; b < 3; b++) {
      const arm = new THREE.Group();
      arm.rotation.z = (b * Math.PI * 2) / 3;
      rotor.add(arm);
      const m = new THREE.Mesh(blade, om.blade);
      m.position.y = 2.0;
      m.rotation.y = 0.22; // blade twist (pitch)
      arm.add(m);
    }
    spin(anim, rotor, 'z', 0.7 + 0.08 * idx); // about 7 turns per minute: the real 5 MW range is 6-12
    const yaw0 = 0.1 * idx;
    every(anim, (t) => {
      nac.rotation.y = yaw0 + 0.18 * Math.sin(t * 0.05 + idx * 2) + 0.07 * Math.sin(t * 0.17 + idx);
    });
  });
  return { id: 'wind', nameBn: 'Offshore wind turbines', group: g };
}
