// Both hands on a fishing rod: two-bone IK (HumanAim.solveArm) puts the right palm on the grip and the left palm on the reel crank.
import * as THREE from 'three';
import type { HumanRig } from './HumanBody';
import { solveArm, type ArmSolution } from './HumanAim';

const AX = new THREE.Vector3(1, 0, 0);
const sol: ArmSolution = { q: new THREE.Quaternion(), bend: 0 };
const t = new THREE.Vector3();
const m = new THREE.Matrix4();

/** `right` / `left` are in the space of the model's root. Call AFTER the normal limb animation of the frame. */
export function reachArms(rig: HumanRig, root: THREE.Object3D, right: THREE.Vector3, left: THREE.Vector3): void {
  const torso = rig.armR.parent!;
  torso.updateWorldMatrix(true, false);
  m.copy(torso.matrixWorld).invert().multiply(root.matrixWorld);
  for (const [arm, fore, hand, sx, target] of [[rig.armR, rig.foreR, rig.handR, 1, right], [rig.armL, rig.foreL, rig.handL, -1, left]] as const) {
    solveArm(arm.position, sx, t.copy(target).applyMatrix4(m), sol);
    arm.quaternion.copy(sol.q);
    fore.quaternion.setFromAxisAngle(AX, -sol.bend);
    hand?.quaternion.identity();
  }
}

/** Undo the twist of reachArms so the normal animation takes over again. */
export function releaseArms(rig: HumanRig): void {
  for (const o of [rig.armL, rig.armR, rig.foreL, rig.foreR]) o.rotation.y = o.rotation.z = 0;
}
