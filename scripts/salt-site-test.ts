// Solar salt works: builds the site headless and checks the plan. Run: npx tsx scripts/salt-site-test.ts
import * as THREE from 'three';
import { saltWorksDef, PAD, GATE_X } from '../src/engineering/chemical/salt-works';
import type { SolidShape } from '../src/engineering/core/types';
import { INFRA_PLACEMENTS } from '../src/engineering/InfraSites';

let bad = 0;
const fail = (m: string): void => { bad++; console.log('FAIL', m); };
const ok = (m: string): void => console.log('ok  ', m);

const pl = INFRA_PLACEMENTS.find((p) => p.id === 'salt');
if (!pl) { fail('no placement'); process.exit(1); }
const FLOOR = 29.83;
const site = saltWorksDef.create({ withEnvironment: false, groundY: (_x, z) => (z <= 140 ? 0 : Math.max(-FLOOR - 3, -(z - 140) * 0.09)), skirtDepth: 3 });
let meshes = 0;
site.root.traverse((o) => { if (o instanceof THREE.Mesh) meshes++; });
console.log(`meshes ${meshes}, parts ${site.parts.length}, tour ${site.tour.length}`);
if (site.tour.length < 5) fail('tour needs >= 5 stops');
for (const s of site.tour) if (!s.text || s.text.length < 80) fail(`tour stop ${s.id} has no narration`);
ok(`tour ${site.tour.length} stops with narration`);
if (pl.rect.x1 - pl.rect.x0 !== PAD.maxX - PAD.minX || pl.rect.z1 - pl.rect.z0 !== PAD.maxZ - PAD.minZ) fail('pad size differs from InfraSites');
else ok('pad size = placement rect');

// a mesh must stay inside the pad (+ the intake strip and the drive outside it)
const box3 = new THREE.Box3();
let outside = 0;
site.root.traverse((o) => {
  if (!(o instanceof THREE.Mesh) || o.name === 'fx') return;
  for (let a: THREE.Object3D | null = o; a; a = a.parent) if (a.name === 'labels') return;
  box3.setFromObject(o);
  const c = box3.getCenter(new THREE.Vector3());
  const inPad = c.x > PAD.minX - 2 && c.x < PAD.maxX + 2 && c.z > PAD.minZ - 2 && c.z < PAD.maxZ + 2;
  const inIntake = Math.abs(c.x + 190) < 30 && c.z >= PAD.maxZ - 2 && c.z < 480;
  const inDrive = Math.abs(c.x - GATE_X) < 12 && c.z < PAD.minZ + 2 && c.z > -210;
  if (!inPad && !inIntake && !inDrive) { outside++; if (outside < 6) console.log('  outside:', o.parent?.name, c.toArray().map((v) => v.toFixed(0)).join(',')); }
});
if (outside) fail(`${outside} meshes outside the pad / intake strip / drive`); else ok('everything inside the pad, intake strip or drive');

// solids
const solids: SolidShape[] = site.solids();
console.log(`solids ${solids.length}`);
const hit = (x: number, z: number, r = 0.5): boolean => {
  for (const s of solids) {
    if (s.kind === 'cyl') { if (Math.hypot(x - s.c[0], z - s.c[2]) < s.r + r) return true; continue; }
    const q = new THREE.Quaternion(s.q[0], s.q[1], s.q[2], s.q[3]).invert();
    const v = new THREE.Vector3(x - s.c[0], 0, z - s.c[2]).applyQuaternion(q);
    if (Math.abs(v.x) < s.h[0] + r && Math.abs(v.z) < s.h[2] + r) return true;
  }
  return false;
};
// main road + gate lane free for the player and cars
let blocked = 0;
for (let z = PAD.minZ + 3; z <= PAD.maxZ - 3; z += 2) for (const x of [66, 70, 74]) if (hit(x, z, 0.3)) { blocked++; if (blocked < 4) console.log(`  blocked lane at (${x}, ${z})`); }
if (blocked) fail(`main road blocked at ${blocked} points`); else ok('main road x 66..74 free from gate to south');
// dispatch road z -22..-12 from x 68 to 200
blocked = 0;
for (let x = 68; x <= 200; x += 2) for (const z of [-22, -17, -12]) if (hit(x, z, 0.3)) { blocked++; if (blocked < 4) console.log(`  blocked dispatch road at (${x}, ${z})`); }
if (blocked) fail(`dispatch road blocked at ${blocked} points`); else ok('dispatch road free');
// pond bunds must NOT be solid (people walk the bund roads) and ponds are crossable on the bunds
let pondSolid = 0;
for (let x = -208; x <= 28; x += 4) if (hit(x, 3, 0.2)) pondSolid++;
if (pondSolid) fail(`${pondSolid} solid points on the feed canal line`); else ok('feed canal line walkable');
// pad fence has exactly one gap (gate)
let gapOpen = !hit(GATE_X, PAD.minZ + 1.5, 0.3);
if (!gapOpen) fail('gate gap is closed by a solid'); else ok('gate gap open');
// the wash plant, refinery and warehouse are solid (collision)
for (const [n, x, z] of [['wash plant', 108, 22], ['refinery', 125, -64], ['warehouse', 190, -64], ['admin', 40, -114], ['bittern tank', 52, 50]] as const) if (!hit(x, z + (n === 'wash plant' ? 18 : 0), 0.1) && !hit(x - 24, z, 0.1) && !hit(x + 24, z, 0.1) && !hit(x, z, 0.1)) fail(`${n} has no collision`); else ok(`${n} is solid`);
// moving things
let dynamic = 0;
site.root.traverse((o) => { if (o.userData.dynamic === true) dynamic++; });
console.log(`moving objects ${dynamic}`);
if (dynamic < 6) fail('too few moving objects (harvester, tractor, loader, 2 trucks, worker)'); else ok(`${dynamic} moving objects`);
site.update?.(5);
site.update?.(5);
ok('animation runs');
site.dispose();
console.log(bad ? `\n${bad} FAILURES` : '\nALL PASS');
process.exit(bad ? 1 : 0);
