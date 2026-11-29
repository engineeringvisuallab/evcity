// Finds solid objects of the nuclear plant that push into each other (different parts or different objects of one part).
// Usage: node --import ./scripts/img-stub.mjs --import tsx scripts/nuclear-clash.ts
import * as THREE from 'three';
import { registerBuiltinInfrastructure, getInfrastructureDef } from '../src/engineering';
registerBuiltinInfrastructure();
const inf = getInfrastructureDef('nuclear')!.create({ withEnvironment: false, skirtDepth: 3 });
for (let i = 0; i < 20; i++) inf.update!(0.1);
inf.root.updateWorldMatrix(true, true);
type Item = { part: string; name: string; box: THREE.Box3; vol: number; kind: string };
const items: Item[] = [];
for (const part of inf.parts) {
  part.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || (o as THREE.InstancedMesh).isInstancedMesh) return;
    const mat = o.material as THREE.Material;
    if (mat.transparent) return; // water, glass, casings, plume
    let p: THREE.Object3D | null = o;
    while (p) { if (p.name === 'fx') return; p = p.parent; }
    const gp = (o.geometry as THREE.CylinderGeometry).parameters as { openEnded?: boolean } | undefined;
    if (o.geometry.type === 'TorusGeometry' || o.geometry.type === 'LatheGeometry' || gp?.openEnded) return; // hollow shells: the box is not the object
    const b = new THREE.Box3().setFromObject(o);
    const s = b.getSize(new THREE.Vector3());
    const vol = s.x * s.y * s.z;
    if (vol < 0.5 || Math.min(s.x, s.y, s.z) < 0.12) return; // road paint, rails, wires
    if (s.y < 0.3 && Math.max(s.x, s.z) > 5) return; // roads and pads lying on the ground
    items.push({ part: part.id, name: o.geometry.type.replace('Geometry', '') + (o.name ? ':' + o.name : ''), box: b, vol, kind: o.geometry.type });
  });
}
console.log('solid items:', items.length);
const hits: { a: Item; b: Item; ov: THREE.Vector3 }[] = [];
for (let i = 0; i < items.length; i++)
  for (let j = i + 1; j < items.length; j++) {
    const A = items[i], B = items[j];
    if (!A.box.intersectsBox(B.box)) continue;
    const ix = Math.min(A.box.max.x, B.box.max.x) - Math.max(A.box.min.x, B.box.min.x);
    const iy = Math.min(A.box.max.y, B.box.max.y) - Math.max(A.box.min.y, B.box.min.y);
    const iz = Math.min(A.box.max.z, B.box.max.z) - Math.max(A.box.min.z, B.box.min.z);
    if (Math.min(ix, iy, iz) < 0.35) continue; // touching / resting on each other
    const sA = A.box.getSize(new THREE.Vector3()), sB = B.box.getSize(new THREE.Vector3());
    if (!process.argv.includes('--all') && (Math.min(sA.x, sA.y, sA.z) <= 1.2 || Math.min(sB.x, sB.y, sB.z) <= 1.2)) continue; // pipes, joints, posts: they end at equipment on purpose (use --all to list them)
    if (!process.argv.includes('--all') && (sA.y < 1.6 && Math.max(sA.x, sA.z) > 8 || sB.y < 1.6 && Math.max(sB.x, sB.z) > 8)) continue; // slabs and basins
    const v = ix * iy * iz;
    if (v < 1.5) continue;
    // an object that fully contains the other (equipment inside a hall, a casing round a rotor) is intended
    const contains = (X: Item, Y: Item): boolean => X.box.containsBox(Y.box);
    if (contains(A, B) || contains(B, A)) continue;
    hits.push({ a: A, b: B, ov: new THREE.Vector3(ix, iy, iz) });
  }
hits.sort((x, y) => y.ov.x * y.ov.y * y.ov.z - x.ov.x * x.ov.y * x.ov.z);
console.log('clashes:', hits.length);
const f = (b: THREE.Box3): string => `[${b.min.x.toFixed(0)}..${b.max.x.toFixed(0)}, ${b.min.y.toFixed(0)}..${b.max.y.toFixed(0)}, ${b.min.z.toFixed(0)}..${b.max.z.toFixed(0)}]`;
for (const h of hits.slice(0, 40)) console.log(`${(h.ov.x * h.ov.y * h.ov.z).toFixed(1).padStart(7)} m3  ${h.a.part}/${h.a.name} ${f(h.a.box)}  X  ${h.b.part}/${h.b.name} ${f(h.b.box)}`);
