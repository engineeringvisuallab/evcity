import * as THREE from 'three';
import { buildPrototype } from '../../src/protokit';
for (const [id, L] of [['bridge-01', 60], ['bridge-04', 80], ['bridge-05', 70], ['bridge-15', 60], ['bridge-17', 100], ['bridge-06', 120], ['bridge-09',150],['bridge-10',180],['bridge-11',180],['bridge-12',200],['bridge-14',150]] as [string, number][]) {
  const g = buildPrototype(id, L);
  const b = new THREE.Box3().setFromObject(g);
  console.log(id, L, 'min', b.min.toArray().map((v) => v.toFixed(1)).join(','), 'max', b.max.toArray().map((v) => v.toFixed(1)).join(','), JSON.stringify(g.userData.proto));
}
