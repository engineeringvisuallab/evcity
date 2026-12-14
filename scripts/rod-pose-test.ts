import * as THREE from 'three';
import { PlayerModel } from '../src/characters/PlayerModel';
import { RodModel } from '../src/hunting/RodModel';
const p = new PlayerModel(), rod = new RodModel(); p.root.add(rod.root);
const G = new THREE.Vector3(0.08, 1.11, 0.23), k = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
let worstR = 0, worstL = 0;
const rig = (p as any).rig;
for (const elev of [0.35, 0.65, 0.95, 1.3, 2.2]) for (const yaw of [-0.8, 0, 0.8]) for (let i = 0; i < 8; i++) {
  p.update(0.016, 0, 'idle'); rod.place(G, elev, yaw); rod.spin(13, 0.06); rod.knob(k); p.holdRod(G, k);
  p.root.updateMatrixWorld(true);
  for (const [hand, fore, target, isR] of [[rig.handR, rig.foreR, G, true], [rig.handL, rig.foreL, k, false]] as const) {
    if (hand) hand.getWorldPosition(a); else fore.localToWorld(a.set(0, -0.31, 0));
    // palm is 0.33 below the elbow
    fore.localToWorld(b.set(0, -0.33, 0));
    const d = b.distanceTo(target); if (isR) worstR = Math.max(worstR, d); else worstL = Math.max(worstL, d);
  }
}
for (let i = 0; i < 120; i++) rod.bend(new THREE.Vector3(0, -0.5, 1), 1, 1 / 60);
rod.place(G, 0.95, 0);
for (let i = 0; i < 120; i++) rod.bend(new THREE.Vector3(0, -0.5, 1), 1, 1 / 60);
p.root.updateMatrixWorld(true);
const bent = rod.tip(new THREE.Vector3());
for (let i = 0; i < 240; i++) rod.bend(new THREE.Vector3(0, -0.5, 1), 0, 1 / 60);
const straight = rod.tip(new THREE.Vector3());
console.log('hand gap right', worstR.toFixed(3), 'left', worstL.toFixed(3), 'skinned', !!rig.handR, '\ntip bent', bent.toArray().map((v) => v.toFixed(2)), 'straight', straight.toArray().map((v) => v.toFixed(2)));
