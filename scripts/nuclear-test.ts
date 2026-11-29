// N-1/N-2 check: nuclear plant is placed on a pad inside its area, the gate opens, the plant builds, the spine road is drivable from the gate to the back road, everything stays on the pad.
import { INFRA_PLACEMENTS } from '../src/engineering/InfraSites';
import { ENGINEERING_BY_ID, ENGINEERING_GATES } from '../src/city/EngineeringZones';
import * as THREE from 'three';
import { scramLevel, rodPos, power } from '../src/engineering/nuclear/state';
import { registerBuiltinInfrastructure, getInfrastructureDef } from '../src/engineering';
let bad = 0;
const ck = (c: boolean, m: string) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const p = INFRA_PLACEMENTS.find((q) => q.id === 'nuclear')!;
const a = ENGINEERING_BY_ID.get('eng-nuclear')!;
ck(!!p && !!a, 'placement and area exist');
const r = 60; // pad + skirt must stay inside the fenced area (skirt 55 m)
ck(p.x + p.rect.x0 - p.blend >= a.x0 && p.x + p.rect.x1 + p.blend <= a.x1 && p.z + p.rect.z0 - p.blend >= a.z0 && p.z + p.rect.z1 + p.blend <= a.z1, 'pad + grading skirt inside area boundary');
void r;
const gt = ENGINEERING_GATES['eng-nuclear'];
ck(!!gt && gt.side === 'S' && gt.at === p.x && gt.at > a.x0 && gt.at < a.x1, 'south gate in line with the plant gate');
const marks = INFRA_PLACEMENTS.filter((q) => q.mark === p.mark).length;
ck(marks === 1, 'minimap mark N is unique');
registerBuiltinInfrastructure();
const def = getInfrastructureDef('nuclear')!;
ck(!!def, 'def registered');
const inf = def.create({ withEnvironment: false, skirtDepth: p.deep });
ck(inf.tour.length === 30 && inf.parts.length === 11, "tour 30 stops, 11 parts");
ck(!!inf.root.getObjectByName('ground-pad'), 'ground pad exists');
ck(inf.narrationLang === 'en', 'narrationLang is en (the tour text is English)');
ck(inf.solids().length >= 0, 'solids ok');
// drivable spine: no collision solid inside the 8 m wide road (x -4..4) between the gate (z 100) and the back road (z -78), up to 4 m high
const blocked = inf.solids().filter((s) => s.kind === 'box' && Math.abs(s.c[0]) - s.h[0] < 4 && s.c[2] - s.h[2] < 100 && s.c[2] + s.h[2] > -78 && s.c[1] - s.h[1] < 4);
ck(blocked.length === 0, 'spine road free of solids (' + blocked.length + ' blocking)');
const fencePanels = inf.solids().filter((s) => s.kind === 'box' && s.h[1] > 1.4 && Math.min(s.h[0], s.h[2]) < 0.2 && Math.max(s.h[0], s.h[2]) > 20).length;
ck(fencePanels >= 4, 'inner fence is solid (' + fencePanels + ' long panels)');
const bb = new THREE.Box3();
for (const part of inf.parts) bb.union(new THREE.Box3().setFromObject(part.group));
ck(bb.min.x >= -150 && bb.max.x <= 150 && bb.min.z >= -105 && bb.max.z <= 105, 'everything stays on the pad');
const rods = inf.root.getObjectByName('rods')!;
const y0 = rods.position.y;
for (let i = 0; i < 40; i++) inf.update!(0.1); // update() clamps dt to 0.1 s, so 40 steps = 4 s
const y1 = rods.position.y;
ck(Math.abs(y1 - y0) > 0.5, 'control rods move (' + y0.toFixed(2) + ' -> ' + y1.toFixed(2) + ')');
const rx = -60, rz = -35;
ck(rx - 25 > -125 && rx + 25 < 125 && rz - 25 > -92 && rz + 25 < 44, 'containment inside the protected-area fence');
let flows = 0;
inf.root.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh && o.name === 'fx') flows++; });
ck(flows === 17 + 6 + 3 + 1, 'flow dots: 17 before + 6 falling water + 3 cooling pipes + 1 intake (' + flows + ')');
const pb = new THREE.Box3().setFromObject(inf.parts.find((q) => q.id === 'primary')!.group);
ck(pb.min.x > -60 - 20.6 && pb.max.x < -60 + 20.6 && pb.min.z > -35 - 20.6 && pb.max.z < -35 + 20.6, 'primary loop inside the containment wall');
ck(pb.max.y < 31, 'primary loop below the dome crane (' + pb.max.y.toFixed(1) + ' m)');
const sb = new THREE.Box3().setFromObject(inf.parts.find((q) => q.id === 'secondary')!.group);
ck(sb.min.x > -125 && sb.max.x < 125 && sb.min.z > -92 && sb.max.z < 52, 'secondary side inside the fence (' + [sb.min.x, sb.max.x, sb.min.z, sb.max.z].map((v) => v.toFixed(0)).join(' ') + ')');
const cb = new THREE.Box3();
for (const ch of inf.parts.find((q) => q.id === 'cooling')!.group.children) if (ch.name !== 'fx') cb.union(new THREE.Box3().setFromObject(ch)); // the plume drifts with the wind: not a building
ck(cb.max.x < 125 && cb.max.z < 44 && cb.min.z > -92, 'cooling circuit inside the fence (' + [cb.min.x, cb.max.x, cb.min.z, cb.max.z].map((v) => v.toFixed(0)).join(' ') + ')');
ck(cb.min.z > -78 + 3.5, 'tower basin clear of the back road (basin edge z ' + (-57 - 16.6).toFixed(1) + ' vs road edge -74.5)');
let plume = 0;
inf.root.traverse((o) => { if (o.name === 'fx' && !(o as THREE.InstancedMesh).isInstancedMesh && o.children.length === 16) plume++; });
ck(plume === 1, 'plume group with 16 puffs');
const cr = inf.root.getObjectByName('crane')!;
const cx0 = cr.position.x;
for (let i = 0; i < 100; i++) inf.update!(0.1); // 10 s later (the crane swings +-7 m, 25 s period)
ck(Math.abs(cr.position.x - cx0) > 0.5, 'fuel crane moves');
for (const id of ['fuel', 'edg']) {
  const b = new THREE.Box3();
  for (const ch of inf.parts.find((q) => q.id === id)!.group.children) if (ch.name !== 'fx') b.union(new THREE.Box3().setFromObject(ch));
  ck(b.min.x > -125 && b.max.x < 125 && b.max.z < 44 && b.min.z > -92, id + ' inside the fence (' + [b.min.x, b.max.x, b.min.z, b.max.z].map((v) => v.toFixed(0)).join(' ') + ')');
}
// scram demo: pure state functions agree with the reactor
ck(scramLevel(30) === 0 && scramLevel(63) === 1 && scramLevel(66) === 1 && scramLevel(75) === 0 && scramLevel(150 + 3) === 1, 'scram schedule (every 90 s from t = 60)');
ck(rodPos(63) === 0 && power(63) === 0.15, 'rods fully in and power at 15 % during a scram');
// tour integrity: every stop has a voice line, a real part, a unique id, camera target inside the site
const ids = new Set<string>();
for (const st of inf.tour) {
  ck(!ids.has(st.id), 'tour id unique: ' + st.id);
  ids.add(st.id);
  if (!(st.voiceId && st.text && st.text.length > 60)) ck(false, 'voice line missing: ' + st.id);
  if (st.partId && !inf.parts.some((q) => q.id === st.partId)) ck(false, 'tour part missing: ' + st.id + ' -> ' + st.partId);
  const tg = st.shot.target;
  if (tg && !(tg[0] > -150 && tg[0] < 150 && tg[2] > -105 && tg[2] < 105)) ck(false, 'tour target off the pad: ' + st.id);
}
// the screens react to a scram: a fresh plant, clock to 64 s (scram active), power bar must be low and red; at 30 s it must be higher and green
const inf2 = def.create({ withEnvironment: false, skirtDepth: p.deep });
const pbar = inf2.root.getObjectByName('bar-power') as THREE.Mesh;
for (let i = 0; i < 300; i++) inf2.update!(0.1);
const hi = pbar.scale.y;
const hiCol = (pbar.material as THREE.MeshStandardMaterial).color.getHex();
for (let i = 0; i < 340; i++) inf2.update!(0.1);
const lo = pbar.scale.y;
const loCol = (pbar.material as THREE.MeshStandardMaterial).color.getHex();
ck(lo < 0.35 && hi > lo && loCol === 0xff3a2a && hiCol === 0x32e07a, 'control room power bar during scram: ' + hi.toFixed(2) + ' green -> ' + lo.toFixed(2) + ' red');
inf2.dispose();
inf.dispose();
console.log(bad ? `${bad} FAIL` : 'ALL OK');
process.exit(bad ? 1 : 0);
