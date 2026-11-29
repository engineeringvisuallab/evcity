// Headless check of the power line data the game draws (STEP P2): src/power/PowerRoutesData.ts (made by scripts/power-route-check.ts) + the cable / attach maths of PowerCables.ts on the REAL terrain.
// Pure maths, no three.js / Rapier (the meshes themselves are NOT checked here, see HANDOFF).   npm run test:power-mesh   (about 30 s)
import { Config } from '../src/core/Config';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { terrainPowerWorld } from '../src/power/PowerWorldAdapter';
import { POWER_LINES } from '../src/power/PowerRoutesData';
import { LAYOUT, attach, baseHalf, catenary, isStrain, roundH, shapeOf } from '../src/power/PowerCables';
import { CLEAR_HARD, CONSUMERS, GENERATORS, lineSpecs } from '../src/power/PowerNetwork';

let fails = 0;
const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const gen = new TerrainGenerator(Config.world.seed);
const W = terrainPowerWorld(gen);

ok(POWER_LINES.length === lineSpecs().length && POWER_LINES.length === GENERATORS.length + CONSUMERS.length + 4, `${POWER_LINES.length} lines in PowerRoutesData.ts (3 plant lines + ${CONSUMERS.length} site lines + the 132 kV city feed + 3 city 33 kV lines)`);
// towers: one record per tower, a tee-off starts at a tower of another line
type T = { x: number; z: number; y: number; h: number; type: string; yaw: number; kv: 230 | 132 | 33 };
const rec: T[][] = [];
POWER_LINES.forEach((L) => rec.push(L.towers.map(([x, z, y, h, type, yaw], i) => {
  if (i === 0 && L.tee) { const host = rec[POWER_LINES.findIndex((q) => q.id === L.tee!.line)]; return host[L.tee.tower]; }
  return { x, z, y, h: roundH(h), type, yaw, kv: L.kv };
})));
ok(POWER_LINES.every((L, i) => !L.tee || (POWER_LINES.findIndex((q) => q.id === L.tee!.line) >= 0 && POWER_LINES.findIndex((q) => q.id === L.tee!.line) < i && rec[i][0].type === 'tee')), 'every tee-off starts at a tower of an earlier line of the same voltage class (the host tower is a "tee" tower)');
const seen = new Set<T>(); let nTowers = 0; for (const r of rec) for (const t of r) if (!seen.has(t)) { seen.add(t); nTowers++; }
const kinds = new Map<string, number>();
for (const t of seen) { const k = `${shapeOf(t.kv, t.type)}${t.kv}${isStrain(t.type) ? 's' : 't'}${t.h}`; kinds.set(k, (kinds.get(k) ?? 0) + 1); }
const pole = [...seen].filter((t) => shapeOf(t.kv, t.type) === 'pole').length;
ok(nTowers > 150 && kinds.size < 70, `${nTowers} towers (${pole} single poles, ${nTowers - pole} 4-leg lattice), ${kinds.size} different tower shapes (mesh kinds: one geometry each)`);
ok([...seen].every((t) => Math.abs(W.ground(t.x, t.z).h - t.y) < 0.8), 'every tower stands on the ground (y = ground height +- 0.8 m)');
ok([...seen].every((t) => t.kv === 230 ? shapeOf(t.kv, t.type) === 'lattice' : (t.type === 'suspension') === (shapeOf(t.kv, t.type) === 'pole')), '230 kV: always lattice. 132 kV and 33 kV: a pole on a straight run, lattice at bends / ends / tee');
ok([...seen].every((t) => baseHalf(t.kv, t.type, t.h) >= (t.kv === 33 ? 1.4 : 2.4) && baseHalf(t.kv, t.type, t.h) < 20), 'lattice base widths are sensible (half width 2.4..20 m, 33 kV: from 1.4 m)');

// cables
let teeCross = 0, spans = 0, bad = 0, low = 1e9, order = 0, cableCount = 0, segs = 0;
for (let i = 0; i < POWER_LINES.length; i++) {
  const kv = POWER_LINES[i].kv, L = LAYOUT[kv], n = L.cond.length + L.earth.length;
  for (let k = 0; k + 1 < rec[i].length; k++) {
    const a = rec[i][k], b = rec[i][k + 1], A = attach(kv, a), B = attach(kv, b);
    spans++;
    if (A.length !== n || B.length !== n) bad++;
    // the lowest conductor hangs at y + h - 3 (the reference the router used for the clearance)
    if (Math.abs(Math.min(...A.slice(0, L.cond.length).map((p) => p.y)) - (a.y + a.h - 3)) > 1e-6) bad++;
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    // phase order: the conductors keep their order sideways from one tower to the next (no cable crosses another)
    const side = (p: { x: number; z: number }, t: { x: number; z: number }) => (p.x - t.x) * -uz + (p.z - t.z) * ux;
    for (let c = 0; c + 1 < L.cond.length; c++) for (let d = c + 1; d < L.cond.length; d++) {
      const sa = side(A[c], a) - side(A[d], a), sb = side(B[c], b) - side(B[d], b);
      if (Math.abs(L.cond[c].ax - L.cond[d].ax) > 0.01 && Math.sign(sa) !== Math.sign(sb) && Math.abs(sa) > 0.5 && Math.abs(sb) > 0.5) { if (a.type === 'tee' || b.type === 'tee') teeCross++; else order++; }
    }
    for (let c = 0; c < n; c++) {
      const pts = catenary(A[c], B[c], 12); cableCount++; segs += pts.length - 1;
      if (Math.hypot(pts[0].x - A[c].x, pts[0].z - A[c].z) > 1e-6 || Math.abs(pts[pts.length - 1].y - B[c].y) > 1e-6) bad++;
      if (c < L.cond.length) for (const p of pts) low = Math.min(low, p.y - W.ground(p.x, p.z).h);
    }
  }
}
ok(bad === 0, `${spans} spans: every tower end has its ${LAYOUT[230].cond.length + 1} (230 kV) / ${LAYOUT[132].cond.length + 1} (132 kV) / ${LAYOUT[33].cond.length + LAYOUT[33].earth.length} (33 kV) cable points, the lowest conductor hangs at y + h - 3, the cable starts / ends exactly on the attach points (${bad} problems)`);
ok(order === 0, `no two conductors change their order sideways along a span (no cable crosses another) (${order} crossings; ${teeCross} crossings at the tee towers, where a line leaves sideways: jumpers)`);
ok(low >= CLEAR_HARD - 0.05, `every conductor (all ${cableCount} cables, ${segs} pieces of ~12 m) is >= ${CLEAR_HARD} m above the real ground along the whole span (lowest ${low.toFixed(1)} m)`);
console.log(`\ncable pieces in total: ${segs} (about ${segs * 4} triangles if all were drawn; the game draws only the spans within Q.powerDist of the player)`);
console.log(fails === 0 ? '\nALL OK' : `\n${fails} FAILED`);
process.exit(fails ? 1 : 0);
