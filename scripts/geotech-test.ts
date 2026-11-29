// Geotechnical site (Steps G1 shell + G2 drilling / in-situ zones + G3 slope / foundations + G4 lab / animation) + gate (headless): npx tsx scripts/geotech-test.ts   (or: npm run test:geotech)
import * as THREE from 'three';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { INFRA_PLACEMENTS } from '../src/engineering/InfraSites';
import { ENGINEERING_BY_ID, ENGINEERING_GATES } from '../src/city/EngineeringZones';
import { RoadHash, buildFenceLayout } from '../src/city/EngineeringFence';
import { createGeotech, geotechDef, GEOTECH_PAD, GEOTECH_ZONES } from '../src/engineering/civil/geotech';
import { getInfrastructureDef, registerBuiltinInfrastructure } from '../src/engineering';
let bad = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };

const pl = INFRA_PLACEMENTS.find((p) => p.id === 'geotech')!;
const a = ENGINEERING_BY_ID.get('eng-geotech')!;
ok(!!pl, 'geotech placement exists');
ok(pl.rect.x0 === GEOTECH_PAD.minX && pl.rect.x1 === GEOTECH_PAD.maxX && pl.rect.z0 === GEOTECH_PAD.minZ && pl.rect.z1 === GEOTECH_PAD.maxZ, 'placement pad = site pad');
ok(pl.x + pl.rect.x0 - pl.blend > a.x0 && pl.x + pl.rect.x1 + pl.blend < a.x1 && pl.z + pl.rect.z0 - pl.blend > a.z0 && pl.z + pl.rect.z1 + pl.blend < a.z1, 'pad + grading skirt stay inside eng-geotech');
ok(pl.x + pl.rect.x1 + pl.blend < a.x1 - 60, 'at least 60 m between the skirt and the east fence (approach road)');

// every zone slab lies on the pad
for (const [k, z] of Object.entries(GEOTECH_ZONES)) {
  ok(z.x - z.w / 2 >= GEOTECH_PAD.minX && z.x + z.w / 2 <= GEOTECH_PAD.maxX && z.z - z.d / 2 >= GEOTECH_PAD.minZ && z.z + z.d / 2 <= GEOTECH_PAD.maxZ, `zone ${k} lies on the pad`);
}

// gate
const gate = ENGINEERING_GATES['eng-geotech'];
ok(!!gate && gate.side === 'E' && Math.abs(gate.at - pl.z) < 1, 'east gate in line with the site entrance (z)');
const g = new TerrainGenerator(Config.world.seed);
const lay = buildFenceLayout(a, new RoadHash(g.roads.roads));
ok(lay.gapLength >= 28, `geotech fence has an entrance (gap ${Math.round(lay.gapLength)} m)`);

// registration + build (no DOM: labels are empty sprites)
registerBuiltinInfrastructure();
ok(getInfrastructureDef('geotech') === geotechDef || getInfrastructureDef('geotech')?.id === 'geotech', 'geotech is registered');
const inf = createGeotech({ withEnvironment: false, skirtDepth: pl.deep });
ok(inf.id === 'geotech' && inf.category === 'civil', 'infrastructure id / category');
ok(inf.parts.length >= 7 && inf.parts.every((p) => p.group.children.length > 0), `parts built (${inf.parts.map((p) => p.id).join(', ')})`);
const names = new Set(inf.parts.map((p) => p.id));
ok(inf.tour.length >= 13 && inf.tour.every((t) => !t.partId || names.has(t.partId)), `tour has ${inf.tour.length} stops, each on a real part`);
const sol = inf.solids();
ok(sol.length >= 20 && sol.every((s) => s.kind !== 'box' || s.c.every(Number.isFinite)), `${sol.length} solids (gatehouse + office walls)`);
// G2: the equipment of each zone stays inside its zone slab (and is really there)
for (const [pid, z] of [['drilling', GEOTECH_ZONES.drilling], ['insitu', GEOTECH_ZONES.insitu], ['slope', GEOTECH_ZONES.slope], ['foundation', GEOTECH_ZONES.pit], ['lab', GEOTECH_ZONES.lab]] as const) {
  const grp = inf.parts.find((q) => q.id === pid)!.group;
  const bb = new THREE.Box3().setFromObject(grp);
  const inside = bb.min.x >= z.x - z.w / 2 - 0.5 && bb.max.x <= z.x + z.w / 2 + 0.5 && bb.min.z >= z.z - z.d / 2 - 0.5 && bb.max.z <= z.z + z.d / 2 + 0.5;
  let meshes = 0; grp.traverse((o) => { if (o instanceof THREE.Mesh) meshes++; });
  ok(inside && meshes >= 40, `${pid}: ${meshes} meshes, inside zone ${z.id} (x ${bb.min.x.toFixed(1)}..${bb.max.x.toFixed(1)}, z ${bb.min.z.toFixed(1)}..${bb.max.z.toFixed(1)}, height ${bb.max.y.toFixed(1)} m)`);
  ok(bb.min.y >= -1e-6 && bb.max.y < 20, `${pid}: stands on the slab and under 20 m`);
}
// G4: the SPT hammer and the sieve shaker move when the site is updated (they are found by name)
const byName = (n: string): THREE.Object3D | undefined => { let r: THREE.Object3D | undefined; inf.root.traverse((o) => { if (o.name === n) r = o; }); return r; };
const hammer = byName('hammer'), shaker = byName('sieveShaker'), cpt = byName('cptHead');
ok(!!hammer && !!shaker && !!cpt, 'hammer, CPT head and sieve shaker exist');
if (hammer && shaker) {
  const y0 = hammer.position.y, x0 = shaker.position.x;
  let yMax = y0, xMoved = false;
  for (let i = 0; i < 40; i++) { inf.update(0.1); yMax = Math.max(yMax, hammer.position.y); xMoved = xMoved || Math.abs(shaker.position.x - 85.5) > 1e-4; }
  ok(yMax - y0 > 0.3 || Math.abs(hammer.position.y - y0) > 0.3, 'SPT hammer is lifted and dropped');
  ok(xMoved && Math.abs(shaker.position.x - x0) < 0.02, 'sieve shaker shakes a little');
  const c0 = cpt!.position.y; inf.update(0.1); for (let i = 0; i < 30; i++) inf.update(0.1);
  ok(Math.abs(cpt!.position.y - c0) > 0.3, 'CPT push head moves');
}
// the entrance road stays free: no solid box crosses the spine z -4..4 between x 40 and 120
const blocked = sol.filter((s) => s.kind === 'box' && Math.abs(s.c[2]) - s.h[2] < 4 && s.c[0] + s.h[0] > 40 && s.c[0] - s.h[0] < 120);
ok(blocked.length === 0, 'entrance road is free of solids');
inf.dispose();

// ground under the pad: the pad is graded to the MEDIAN natural height, so the cut and fill is the largest distance from the median (this hill is steep, so it is large)
const sc = g.makeSample(), s2 = g.makeSample();
const hs: number[] = []; let maxS = 0, wet = 0;
for (let z = pl.z + pl.rect.z0; z <= pl.z + pl.rect.z1; z += 10) for (let x = pl.x + pl.rect.x0; x <= pl.x + pl.rect.x1; x += 10) {
  g.sampleNatural(x, z, sc); g.sampleNatural(x + 5, z, s2); const hx = s2.h; g.sampleNatural(x, z + 5, s2);
  maxS = Math.max(maxS, Math.hypot(hx - sc.h, s2.h - sc.h) / 5); hs.push(sc.h);
  if (!Number.isNaN(sc.water) && sc.h <= sc.water + 0.5) wet++;
}
hs.sort((p, q) => p - q);
const med = hs[hs.length >> 1], dev = Math.max(med - hs[0], hs[hs.length - 1] - med);
console.log(`  natural ground under the pad: floor ${med.toFixed(1)} m, cut/fill up to ${dev.toFixed(1)} m, max natural slope ${maxS.toFixed(3)}`);
ok(wet === 0, 'no water under the pad');
ok(dev < 50, `cut and fill is under 50 m (is ${dev.toFixed(1)} m; this is a steep hill, the grading skirt is ${pl.blend} m): if it FAILS run scripts/geotech-find-pad.ts and move the pad`);
// main roads must not touch the pad + skirt
const mk = new Float32Array(4); let rk = 0;
for (let z = pl.z + pl.rect.z0 - pl.blend; z <= pl.z + pl.rect.z1 + pl.blend; z += 8) for (let x = pl.x + pl.rect.x0 - pl.blend; x <= pl.x + pl.rect.x1 + pl.blend; x += 8) { g.roads.maskAt(x, z, 1, mk); rk = Math.max(rk, mk[1]); }
ok(rk === 0, `no main road on the pad or its skirt (mask ${rk.toFixed(2)})`);
// approach from the gate to the pad edge
let steep = 0;
for (let x = pl.x + pl.rect.x1; x <= a.x1; x += 3) { g.sampleNatural(x, pl.z, sc); g.sampleNatural(x + 2, pl.z, s2); const hx = s2.h; g.sampleNatural(x, pl.z + 2, s2); steep = Math.max(steep, Math.hypot(hx - sc.h, s2.h - sc.h) / 2); }
console.log(`  gate -> pad approach: max slope ${steep.toFixed(3)}`);
console.log(bad === 0 ? 'ALL PASS' : `${bad} FAILED`);
process.exit(bad === 0 ? 0 : 1);
