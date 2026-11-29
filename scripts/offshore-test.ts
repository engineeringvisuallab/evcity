// Offshore site check. Run: node --import ./scripts/img-stub.mjs --import tsx scripts/offshore-test.ts
import * as THREE from 'three';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { createOffshoreSite } from '../src/engineering/offshore';
import { INFRA_PLACEMENTS, InfraSite } from '../src/engineering/InfraSites';
import { ENGINEERING_AREAS } from '../src/city/EngineeringZones';
import { DK, PL, P, TURBINES, VESSEL, SITE } from '../src/engineering/offshore/layout';

let bad = 0;
const ok = (c: boolean, m: string) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };

const g = new TerrainGenerator(Config.world.seed);
const sm = g.makeSample();
const pl = INFRA_PLACEMENTS.find((p) => p.id === 'offshore')!;
const groundY = (lx: number, lz: number) => { g.sample(pl.x + lx, pl.z + lz, sm); return sm.h - 0; };

// --- placement
const area = ENGINEERING_AREAS.find((a) => a.id === 'eng-offshore')!;
ok(pl.x - 295 >= area.x0 && pl.x + 295 <= area.x1 && pl.z - 295 >= area.z0 && pl.z + 295 <= area.z1, 'placement rect is inside eng-offshore');
const site = new InfraSite(pl);
ok(site.floorY === 0 && !site.near(pl.x, pl.z) && site.height(pl.x, pl.z, -45, 1) === -45, 'sea site: floor 0, terrain never graded');
let wet = 0, n = 0; for (let x = -295; x <= 295; x += 25) for (let z = -295; z <= 295; z += 25) { g.sample(pl.x + x, pl.z + z, sm); n++; if (sm.h < -20) wet++; }
ok(wet === n, 'whole site area is deep water (' + wet + '/' + n + ')');

// --- build
const inf = createOffshoreSite({ withEnvironment: false, groundY, riverReach: 25, waterRel: -3, skirtDepth: 0 });
ok(inf.parts.map((p) => p.id).join() === 'jacket,topsides,process,subsea,wind,vessel', 'six parts: ' + inf.parts.map((p) => p.id).join());
ok(inf.narrationLang === 'en', 'narration language en');
const ids = inf.parts.map((p) => p.id);
ok(inf.tour.every((s) => !s.partId || ids.includes(s.partId)), 'every tour stop points to an existing part');
ok(inf.tour.every((s) => /^[\x20-\x7e]+$/.test(s.text + s.titleBn) && s.text.length > 150), 'tour text is plain English and real (' + inf.tour.length + ' stops)');
ok(new Set(inf.tour.map((s) => s.id)).size === inf.tour.length, 'tour ids unique');

// --- world boxes
inf.root.updateMatrixWorld();
function boxOf(o: THREE.Object3D): { min: THREE.Vector3; max: THREE.Vector3; n: number } {
  const b = new THREE.Box3().setFromObject(o, true); let n = 0; o.traverse((m) => { if ((m as THREE.Mesh).isMesh) n++; });
  return { min: b.min, max: b.max, n };
}
const f = (v: number) => v.toFixed(1);
for (const p of inf.parts) {
  const b = boxOf(p.group);
  console.log('part', p.id.padEnd(9), 'meshes', String(b.n).padStart(4), 'x', f(b.min.x), '..', f(b.max.x), ' y', f(b.min.y), '..', f(b.max.y), ' z', f(b.min.z), '..', f(b.max.z));
  ok(b.min.x >= SITE.minX && b.max.x <= SITE.maxX && b.min.z >= SITE.minZ && b.max.z <= SITE.maxZ, p.id + ' stays inside the area');
}
// sea bed contact: lowest point of the jacket = mudmat bottom must be just below the bed, never floating
const sbP = groundY(PL.x, PL.z);
const jb = boxOf(inf.parts[0].group);
ok(jb.min.y <= sbP && jb.min.y >= sbP - 2.5, 'jacket bottom ' + f(jb.min.y) + ' m vs sea bed ' + f(sbP) + ' m (mudmat bottom 1.2 m below bed)');
for (const T of TURBINES) { const b = groundY(T.x, T.z); const wb = boxOf(inf.parts[4].group); void wb; console.log('  seabed at turbine', T.x, T.z, f(b)); }
const wbox = boxOf(inf.parts[4].group);
ok(wbox.max.y > 145 && wbox.max.y < 160, 'turbine tip height ' + f(wbox.max.y) + ' m (about 152 m)');

// --- walkable chain: pontoon -> stair -> deck -> everything is solid
const sol = inf.solids();
const boxes = sol.filter((s) => s.kind === 'box'); const cyls = sol.filter((s) => s.kind === 'cyl');
console.log('solids', sol.length, 'boxes', boxes.length, 'cyl', cyls.length);
const top = (s: any) => s.c[1] + (s.kind === 'box' ? s.h[1] : s.hh);
const stairSolids = boxes.filter((s: any) => Math.abs(s.c[0] - (PL.x + P.stair.x)) < 0.01 && Math.abs(s.h[0] - P.stair.w / 2) < 0.01);
ok(stairSolids.length === 78, 'stair has 78 solid treads: ' + stairSolids.length);
const tops = stairSolids.map(top).sort((a, b) => a - b);
let maxRise = 0; for (let i = 1; i < tops.length; i++) maxRise = Math.max(maxRise, tops[i] - tops[i - 1]);
ok(Math.abs(tops[tops.length - 1] - DK) < 0.01, 'top tread level ' + f(tops[tops.length - 1]) + ' = deck level ' + DK + '; max rise ' + maxRise.toFixed(3) + ' m');
const first = stairSolids.sort((a: any, b: any) => b.c[2] - a.c[2])[0] as any;
const last = stairSolids[stairSolids.length - 1] as any;
console.log('  first tread z', f(first.c[2]), 'top', f(top(first)), ' last tread z', f(last.c[2]), 'top', f(top(last)), ' (deck south edge z', f(PL.z + 16), ')');
const deck = boxes.find((s: any) => Math.abs(s.h[0] - 20) < 0.01 && Math.abs(s.h[2] - 16) < 0.01) as any;
ok(!!deck && Math.abs(top(deck) - DK) < 0.01, 'deck slab is a solid at y ' + (deck ? f(top(deck)) : '?'));
const pont = boxes.find((s: any) => Math.abs(s.h[0] - P.pontoon.w / 2) < 0.01 && Math.abs(s.h[2] - P.pontoon.d / 2) < 0.01) as any;
ok(!!pont && Math.abs(top(pont) - P.pontoon.top) < 0.1, 'pontoon solid top ' + (pont ? f(top(pont)) : '?') + ' m');
// wading steps: from pontoon top down to below the water
const wade = boxes.filter((s: any) => Math.abs(s.h[0] - 0.2) < 0.01 && Math.abs(s.h[2] - 1.5) < 0.01);
ok(wade.length === 10 && Math.min(...wade.map(top)) < -1, 'wading steps: ' + wade.length + ', lowest tread top ' + f(Math.min(...wade.map(top))));
const helideck = boxes.find((s: any) => Math.abs(s.h[0] - 11) < 0.01 && Math.abs(s.h[2] - 11) < 0.01) as any;
ok(!!helideck, 'helideck is a solid, top ' + (helideck ? f(top(helideck)) : '?'));
// vessel deck plate and hull relation to pontoon: gap between vessel starboard side and pontoon
const pw = PL.x + P.pontoon.x - P.pontoon.w / 2;
console.log('  vessel east side x', f(VESSEL.x + VESSEL.wid / 2), ' pontoon west edge x', f(pw), ' gap', f(pw - (VESSEL.x + VESSEL.wid / 2)), ' vessel z', f(VESSEL.z - 30), '..', f(VESSEL.z + 30), ' pontoon z', f(PL.z + P.pontoon.z - 5), '..', f(PL.z + P.pontoon.z + 5));
// jacket footprint vs vessel / stair piles
console.log('  jacket seabed footprint x', f(PL.x - 21 - 4.25), '..', f(PL.x + 21 + 4.25), ' z', f(PL.z - 18 - 4.25), '..', f(PL.z + 18 + 4.25), ' (vessel stern z', f(VESSEL.z - 30), ')');

// --- animation runs, nothing becomes NaN, things move
let nan = 0; let moved = 0;
const snap = new Map<THREE.Object3D, string>();
inf.root.traverse((o) => snap.set(o, [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z, o.scale.x, o.scale.y, o.scale.z].map((v) => v.toFixed(4)).join()));
for (let i = 0; i < 600; i++) inf.update!(0.1);
inf.root.traverse((o) => { const v = [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z, o.scale.x, o.scale.y, o.scale.z]; if (!v.every(Number.isFinite)) nan++; if (snap.get(o) !== v.map((x) => x.toFixed(4)).join()) moved++; });
ok(nan === 0, 'no NaN after 60 s of animation'); console.log('  animated objects:', moved);
ok(moved > 30, 'things move (rotors, crane, flame, derrick, vessel, plumes)');

// --- tour boxes
let tb = 0;
for (const s of inf.tour) { if (!s.focus) continue; const [a, b, c, d, e, h] = s.focus; if (!(a < d && b < e && c < h)) { tb++; console.log('  bad focus', s.id); } if (a < SITE.minX - 1 || d > SITE.maxX + 1 || c < SITE.minZ - 1 || h > SITE.maxZ + 1) { tb++; console.log('  focus outside', s.id); } }
ok(tb === 0, 'tour focus boxes are valid and inside the area');
let lab = 0; inf.root.getObjectByName('labels')!.traverse((o: any) => { if (o.isSprite) lab++; }); console.log('  labels', lab);
inf.dispose();
console.log(bad === 0 ? 'ALL OK' : bad + ' FAIL');
process.exit(bad ? 1 : 0);
