// Waste Management Complex (eng-waste): placement, gate, parts, layout, tour + voice, access drive to R6-13.
// Run: npx tsx scripts/waste-test.ts   (npm run test:waste)
import * as THREE from 'three';
import { createWaste } from '../src/engineering/environmental/waste';
import { L, PAD } from '../src/engineering/environmental/waste/layout';
import { DRIVE_END } from '../src/engineering/environmental/waste/parts/drive';
import { wasteVoice } from '../src/i18n/voice/waste.en';
import { INFRA_PLACEMENTS } from '../src/engineering/InfraSites';
import { ENGINEERING_AREAS, ENGINEERING_GATES } from '../src/city/EngineeringZones';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';

let bad = 0;
const ok = (c: boolean, m: string): void => { if (!c) { bad++; console.log('FAIL', m); } };

const pl = INFRA_PLACEMENTS.find((p) => p.id === 'waste')!;
const area = ENGINEERING_AREAS.find((a) => a.id === 'eng-waste')!;
ok(!!pl && !!area, 'waste placement and eng-waste area exist');
ok(pl.x + pl.rect.x0 >= area.x0 && pl.x + pl.rect.x1 <= area.x1 && pl.z + pl.rect.z0 >= area.z0 && pl.z + pl.rect.z1 <= area.z1, 'the pad is inside the area');
ok(pl.rect.x0 === PAD.minX && pl.rect.x1 === PAD.maxX && pl.rect.z0 === PAD.minZ && pl.rect.z1 === PAD.maxZ, 'placement rect = layout PAD');
const gate = (ENGINEERING_GATES as Record<string, { side: string; at: number }>)['eng-waste'];
ok(!!gate && gate.side === 'S' && Math.abs(gate.at - (pl.x + L.gate.x)) < 1, 'area gate in line with the pad gate');
const k = pl.keep?.[0];
ok(!!k && k.x0 <= DRIVE_END.x - DRIVE_END.half * 0.5 && k.x1 >= 13 && k.z0 <= 104 && k.z1 >= DRIVE_END.z, 'keep rectangle covers the access drive');

// the drive ends on the real end of R6-13
const g = new TerrainGenerator(Config.world.seed);
const r = (g.roads.roads as { id: string | number; name?: string; xs: number[]; zs: number[]; halfWidth: number }[]).find((q) => q.name === 'R6-13');
ok(!!r, 'R6-13 exists');
if (r) {
  const n = r.xs.length - 1;
  const ex = r.xs[n] - pl.x, ez = r.zs[n] - pl.z;
  ok(Math.hypot(ex - DRIVE_END.x, ez - DRIVE_END.z) < 1.5, `drive end (${DRIVE_END.x}, ${DRIVE_END.z}) = R6-13 end (${ex.toFixed(1)}, ${ez.toFixed(1)})`);
  ok(Math.abs(r.halfWidth - DRIVE_END.half) < 0.5, 'drive end width = road width');
}

// landfill layout inside the pad and clear of the W3 area (z > -35) and the haul road (x < 13)
const F = L.fill, P = L.leach;
const bundOut = 7.5; // bund base half width
ok(F.x0 - bundOut > L.haulHalf + 3, 'landfill bund clear of the haul road');
ok(F.z0 - bundOut >= PAD.minZ && F.z1 + bundOut <= -35, 'landfill between the pad edge and the WtE plant');
ok(P.x0 >= F.x1 + bundOut + 1 && P.x1 <= PAD.maxX - 5 && P.z0 >= PAD.minZ, 'leachate pond east of the cell, inside the pad');
ok(F.flare.x < PAD.maxX - 3 && F.flare.z > P.z1 && F.flare.z < -35, 'flare inside the pad, south of the pond, north of the WtE plant');

// build
const w = createWaste();
const ids = w.parts.map((p) => p.id);
ok(new Set(ids).size === ids.length, 'part ids unique');
for (const need of ['gate', 'admin', 'receiving', 'recycling', 'wte', 'organics', 'landfill', 'drive']) ok(ids.includes(need), `part ${need}`);
w.root.updateWorldMatrix(true, true);
const lb = new THREE.Box3().setFromObject(w.parts.find((p) => p.id === 'landfill')!.group);
ok(lb.min.x >= PAD.minX && lb.max.x <= PAD.maxX && lb.min.z >= PAD.minZ && lb.max.z <= PAD.maxZ, `landfill part inside the pad (${lb.min.x.toFixed(0)}..${lb.max.x.toFixed(0)}, ${lb.min.z.toFixed(0)}..${lb.max.z.toFixed(0)})`);
for (let i = 0; i < 300; i++) w.update?.(1 / 30);
ok(w.solids().length > 200, `solids ${w.solids().length}`);

// tour + voice
ok(w.tour.length >= 24, `tour stops ${w.tour.length}`);
const tids = w.tour.map((s) => s.id);
ok(new Set(tids).size === tids.length, 'tour ids unique');
for (const s of w.tour) {
  ok(s.voiceId in wasteVoice, `voice line for ${s.id}`);
  ok(s.text.length > 80, `${s.id} text long enough`);
  if (s.partId) ok(ids.includes(s.partId), `${s.id} part ${s.partId} exists`);
}
ok(Object.keys(wasteVoice).length === w.tour.length, 'no unused voice lines');
w.dispose();
console.log(bad ? `waste-test: ${bad} FAIL` : 'waste-test: ALL OK');
process.exit(bad ? 1 : 0);
