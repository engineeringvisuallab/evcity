// Engineering Institute (eng-campus): the site, its parts, the layout, the tour and the voice lines.
// Run: npx tsx scripts/campus-test.ts   (npm run test:campus)
import * as THREE from 'three';
import { createCampus } from '../src/engineering/education/campus';
import { L, PAD, SITE } from '../src/engineering/education/campus/layout';
import { CAMPUS_TOUR } from '../src/engineering/education/campus/tourScript';
import { campusVoice } from '../src/i18n/voice/campus.en';
import { INFRA_PLACEMENTS } from '../src/engineering/InfraSites';
import { ENGINEERING_AREAS, ENGINEERING_GATES } from '../src/city/EngineeringZones';
import { ARMY } from '../src/city/WorldZones';

let bad = 0;
const ok = (c: boolean, m: string): void => {
  if (!c) { bad++; console.log('FAIL', m); }
};

type R = { n: string; x0: number; x1: number; z0: number; z1: number };
const rect = (n: string, b: { x: number; z: number; w: number; d: number }): R => ({ n, x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2 });
const gap = (a: R, b: R): number => Math.max(a.x0 - b.x1, b.x0 - a.x1, a.z0 - b.z1, b.z0 - a.z1);

// ---------- placement, area, gate, army, mission
const pl = INFRA_PLACEMENTS.find((p) => p.id === 'campus');
ok(!!pl, 'campus is in INFRA_PLACEMENTS');
const area = ENGINEERING_AREAS.find((a) => a.id === 'eng-campus')!;
ok(!!area, 'eng-campus exists');
if (pl && area) {
  ok(pl.x + pl.rect.x0 - area.x0 >= 15 && area.x1 - (pl.x + pl.rect.x1) >= 15 && pl.z + pl.rect.z0 - area.z0 >= 15 && area.z1 - (pl.z + pl.rect.z1) >= 15, 'the pad is at least 15 m inside the area on every side (east side is 15 m since C1b)');
  ok(pl.rect.x0 === PAD.minX && pl.rect.x1 === PAD.maxX && pl.rect.z0 === PAD.minZ && pl.rect.z1 === PAD.maxZ, 'placement rect = layout PAD');
  ok(area.x1 < ARMY.x0 - 5 || area.z1 < ARMY.z0 - 5, `the area keeps clear of the army rectangle (area east ${area.x1}, army west ${ARMY.x0.toFixed(0)})`);
  const gate = (ENGINEERING_GATES as Record<string, { side: string; at: number; width: number }>)['eng-campus'];
  ok(!!gate && gate.side === 'S', 'eng-campus has a gate on the south edge');
  ok(!!gate && Math.abs(gate.at - (pl.x + L.gate.x)) < 1, `the area gate (${gate?.at}) is in line with the pad gate (${pl.x + L.gate.x})`);
  const cx = (area.x0 + area.x1) / 2 - pl.x, cz = (area.z0 + area.z1) / 2 - pl.z; // mission "meeting-campus" centre, local
  ok(cx > PAD.minX + 30 && cx < PAD.maxX - 30 && cz > PAD.minZ + 30 && cz < PAD.maxZ - 30, `the mission meeting point (local ${cx.toFixed(1)}, ${cz.toFixed(1)}) is on the pad`);
  const bl: R[] = [rect('lecture', L.lecture), rect('library', L.library), rect('admin', L.admin), rect('workshop', L.workshop), rect('matlab', L.matlab), rect('elab', L.elab), rect('hostelA', L.hostelA), rect('hostelB', L.hostelB), rect('mess', L.mess), rect('civil', L.civil), rect('cse', L.cse), rect('audit', L.audit), rect('mosque', L.mosque), rect('medical', L.medical), rect('student', L.student), rect('bank', L.bank)];
  for (const b of bl) ok(!(cx > b.x0 - 3 && cx < b.x1 + 3 && cz > b.z0 - 3 && cz < b.z1 + 3), `the mission meeting point is not inside ${b.n}`);
  const k = pl.keep?.[0];
  ok(!!k && k.x0 <= L.gate.x - 12 && k.x1 >= L.gate.x + 12 && k.z0 <= 88 && k.z1 >= 186, 'the keep rectangle covers the whole access drive');
}

// ---------- layout: no overlaps, everything inside the site
const sports: R = { n: 'sports', x0: L.sports.x - 35, x1: L.sports.x + 35, z0: L.sports.z - 18, z1: L.sports.z + 18 };
const spine: R = { n: 'spine road', x0: SITE.minX, x1: SITE.maxX, z0: L.roadZ - 5, z1: L.roadZ + 5 };
const all: R[] = [rect('lecture', L.lecture), rect('library', L.library), rect('admin', L.admin), rect('workshop', L.workshop), rect('matlab', L.matlab), rect('elab', L.elab), rect('hostelA', L.hostelA), rect('hostelB', L.hostelB), rect('mess', L.mess), rect('civil', L.civil), rect('cse', L.cse), rect('audit', L.audit), rect('mosque', L.mosque), rect('medical', L.medical), rect('student', L.student), rect('bank', L.bank), sports,
  { n: 'quad', x0: L.quad.x0, x1: L.quad.x1, z0: L.quad.z0, z1: L.quad.z1 }];
for (let i = 0; i < all.length; i++) {
  const a = all[i];
  ok(a.x0 >= SITE.minX && a.x1 <= SITE.maxX && a.z0 >= SITE.minZ && a.z1 <= SITE.maxZ, `${a.n} is inside the site`);
  for (let j = i + 1; j < all.length; j++) ok(gap(a, all[j]) >= 3, `${a.n} and ${all[j].n} are at least 3 m apart (gap ${gap(a, all[j]).toFixed(1)})`);
  if (a.n !== 'admin') ok(gap(a, spine) >= 0, `${a.n} does not touch the spine road`);
  if (['workshop', 'matlab', 'elab'].includes(a.n)) ok(a.x1 <= L.serviceX - 3 - 2, `${a.n} is clear of the service road (x ${L.serviceX})`);
  if (['hostelA', 'hostelB', 'mess', 'sports', 'medical'].includes(a.n)) ok(a.x1 + 1 <= L.eastX - 3, `${a.n} is clear of the east road (x ${L.eastX})`);
}

// ---------- build, parts, tour, voice
const c = createCampus();
const ids = c.parts.map((p) => p.id);
ok(new Set(ids).size === ids.length, 'part ids are unique');
for (const need of ['gate', 'lecture', 'library', 'workshop', 'matlab', 'elab', 'hostel', 'sports', 'drive', 'academic', 'community', 'lake']) ok(ids.includes(need), `part '${need}' exists`);
c.root.updateWorldMatrix(true, true);
for (const p of c.parts) {
  const b = new THREE.Box3().setFromObject(p.group);
  ok(isFinite(b.min.x) && isFinite(b.max.x) && !b.isEmpty(), `part ${p.id} has a bounding box`);
  const slack = 1;
  if (p.id === 'drive') ok(b.min.x >= -104 && b.max.x <= -76 && b.min.z >= 86 && b.max.z <= 190, `drive stays in its corridor (x ${b.min.x.toFixed(0)}..${b.max.x.toFixed(0)}, z ${b.min.z.toFixed(0)}..${b.max.z.toFixed(0)})`);
  else ok(b.min.x >= PAD.minX - slack && b.max.x <= PAD.maxX + slack && b.min.z >= PAD.minZ - slack && b.max.z <= PAD.maxZ + slack, `part ${p.id} is on the pad`);
}
{
  const lk = c.parts.find((p) => p.id === 'lake');
  if (lk) {
    const b = new THREE.Box3().setFromObject(lk.group);
    const labS = L.elab.z + L.elab.d / 2;
    ok(b.min.z >= labS + 3, `the lake keeps 3 m from the electrical lab (gap ${(b.min.z - labS).toFixed(1)})`);
    ok(b.max.z <= L.roadZ - 5 - 1.5, `the lake stays clear of the tree row at the spine road (z max ${b.max.z.toFixed(1)})`);
    ok(b.max.x <= L.serviceX - 3 - 1, `the lake keeps 1 m from the service road (x max ${b.max.x.toFixed(1)})`);
    ok(b.min.x >= SITE.minX, `the lake is inside the site (x min ${b.min.x.toFixed(1)})`);
  }
}
let nan = 0, meshes = 0;
c.root.traverse((o) => {
  if (o instanceof THREE.Mesh) { meshes++; const a = o.geometry.getAttribute('position'); for (let i = 0; i < a.array.length; i++) if (!Number.isFinite(a.array[i])) { nan++; break; } }
});
ok(nan === 0, `no NaN in any geometry (${meshes} meshes)`);

ok(CAMPUS_TOUR.length >= 5, `the tour has at least 5 stops (${CAMPUS_TOUR.length})`);
ok(c.tour === CAMPUS_TOUR, 'the site uses CAMPUS_TOUR');
const used = new Set<string>();
for (const st of CAMPUS_TOUR) {
  ok(!used.has(st.id), `stop id '${st.id}' is unique`);
  used.add(st.id);
  ok(st.voiceId === st.id && st.text === (campusVoice as Record<string, string>)[st.id] && st.text.length > 80, `stop '${st.id}' has its voice line`);
  ok(!st.partId || ids.includes(st.partId), `stop '${st.id}' points at an existing part (${st.partId})`);
  const t = st.shot.target;
  ok(!t || (t[0] > PAD.minX - 10 && t[0] < PAD.maxX + 10 && t[2] > PAD.minZ - 10 && t[2] < 200), `stop '${st.id}' looks at a point near the campus`);
  ok(st.shot.distance >= 15 && st.shot.distance <= 400 && st.shot.elevationDeg >= 5 && st.shot.elevationDeg <= 80, `stop '${st.id}' camera values are sane`);
  const f = st.focus;
  if (f) ok(f[0] < f[3] && f[1] < f[4] && f[2] < f[5] && f[0] >= PAD.minX - 5 && f[3] <= PAD.maxX + 5 && f[2] >= PAD.minZ - 5 && f[5] <= 190, `stop '${st.id}' focus box is valid`);
}
for (const key of Object.keys(campusVoice)) ok(used.has(key), `voice line '${key}' is used by a stop`);

// ---------- run
const sol = c.solids();
ok(sol.length > 20, `solids for collision (${sol.length})`);
c.update?.(0.5);
c.update?.(1 / 60);
c.setLabelsVisible?.(false);
c.dispose();
console.log(`campus: ${ids.length} parts, ${meshes} meshes, ${CAMPUS_TOUR.length} tour stops, ${sol.length} solids`);
console.log(bad ? `${bad} FAILURES` : 'ALL OK');
if (bad) process.exit(1);
