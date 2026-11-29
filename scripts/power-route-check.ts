// Headless check of the power line routes (STEP P1) on the REAL terrain: the 3 plant lines (230 kV) to the grid substation and the 132 kV lines from the grid substation to every other
// engineering site, towers on valid ground, spans and cable clearance. Also writes docs/power_routes.json (the towers of every line).   npm run test:power-route   (about 1 min)
import { writeFileSync } from 'node:fs';
import { roundH } from '../src/power/PowerCables';
import { Config } from '../src/core/Config';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { terrainPowerWorld } from '../src/power/PowerWorldAdapter';
import { PowerRouter } from '../src/power/PowerRouter';
import { CITY_SUBS } from '../src/power/PowerCitySubs';
import { CLEAR_HARD, CLEAR_MIN, CONSUMERS, GENERATORS, HUB, MAX_EXTRA, MAX_GRADE, POLE_SITES, ROAD_CLEAR, classOf, lineSpecs, placementOf, terminalPoint } from '../src/power/PowerNetwork';

let fails = 0;
const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const t0 = Date.now();
const gen = new TerrainGenerator(Config.world.seed);
const W = terrainPowerWorld(gen);
console.log(`terrain ready (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
const R = new PowerRouter(W);
const t1 = Date.now();
const lines = R.planAll(lineSpecs());
console.log(`planned ${lines.length} lines in ${((Date.now() - t1) / 1000).toFixed(0)} s\n`);

console.log('line               kv  length  straight  ratio  towers  maxSpan  minClear  wet(m)  tee');
for (const L of lines) {
  const maxSpan = Math.max(0, ...L.spans.map((s) => s.len)), minClear = Math.min(99, ...L.spans.map((s) => s.clear)), wet = L.spans.reduce((a, s) => a + s.wetLen, 0);
  console.log(`${L.id.padEnd(18)} ${String(L.kv).padStart(3)} ${L.length.toFixed(0).padStart(6)} ${L.straight.toFixed(0).padStart(8)}  ${(L.length / (L.straight || 1)).toFixed(2).padStart(5)} ${String(L.towers.length).padStart(6)} ${maxSpan.toFixed(0).padStart(8)} ${minClear.toFixed(1).padStart(9)} ${wet.toFixed(0).padStart(7)}  ${L.teeOf ? L.teeOf.line + '#' + L.teeOf.tower : '-'}${L.failed ? '  FAILED: ' + L.failed : ''}`);
}
console.log('');

const byId = new Map(lines.map((l) => [l.id, l]));
ok(lines.length === GENERATORS.length + CONSUMERS.length + 4, `${lines.length} lines planned: ${GENERATORS.length} plant lines + ${CONSUMERS.length} site lines + the city feed grid-city-main (132 kV) + 3 city 33 kV lines (${POLE_SITES.join(', ')} gets power from the pole network, step P4)`);
ok(lines.every((l) => !l.failed), `no line failed (${lines.filter((l) => l.failed).map((l) => l.id).join(', ') || 'none'})`);
// every tower is on valid ground (water check first: wet = water > ground)
let wetT = 0, roadT = 0, keepT = 0, steep = 0, steepInfo = 0, nT = 0;
const ground = (x: number, z: number) => W.ground(x, z);
for (const L of lines) for (const t of L.towers) {
  if (t.type === 'terminal') continue;
  nT++;
  if (ground(t.x, t.z).wet) wetT++;
  if (W.roadDist(t.x, t.z) < ROAD_CLEAR - 0.01) roadT++;
  if (W.keepOut(t.x, t.z)) keepT++;
  const gx = (ground(t.x + 6, t.z).h - ground(t.x - 6, t.z).h) / 12, gz = (ground(t.x, t.z + 6).h - ground(t.x, t.z - 6).h) / 12;
  if (Math.hypot(gx, gz) > 0.9 + 0.001) steep++;
  if (Math.hypot(gx, gz) > MAX_GRADE + 0.001) steepInfo++;
}
ok(wetT === 0, `no tower stands in water (wet = water > ground): ${wetT} of ${nT}`);
ok(roadT === 0, `every tower is >= ${ROAD_CLEAR} m from a road / rail edge: ${roadT} too near`);
ok(keepT === 0, `no tower in a no-go area (pads, mall, EVLab, airports, city cores, J1): ${keepT}`);
ok(steep === 0, `no tower on ground steeper than 90% (${steepInfo} towers stand on 50..90% slopes: mountain valley, leg extensions)`);
ok(lines.every((l) => l.spans.every((s) => s.len <= classOf(l.kv).spanMax + 0.01)), 'every span is within the longest allowed span (230 kV: 420 m, 132 kV: 360 m, 33 kV: 220 m)');
{ const low = lines.reduce((n, l) => n + l.spans.filter((q) => q.clear < CLEAR_MIN - 0.01).length, 0);
  ok(lines.every((l) => l.spans.every((q) => q.clear >= CLEAR_HARD - 0.01)), `the lowest cable point is >= ${CLEAR_HARD} m above the ground on every span (${low} span(s) between ${CLEAR_HARD} and the target ${CLEAR_MIN} m: warning, gorge at the dam)`); }
{ const tall = lines.reduce((n, l) => n + l.towers.filter((t) => t.h > classOf(l.kv).height + 0.01).length, 0), tooTall = lines.reduce((n, l) => n + l.towers.filter((t) => t.h > classOf(l.kv).height + MAX_EXTRA + 0.01).length, 0);
  ok(tooTall === 0, `no tower is taller than its class height + ${MAX_EXTRA} m (${tall} towers are taller than the normal height, for cable clearance over valleys / ridges)`); }
ok(lines.every((l) => l.length / (l.straight || 1) < 2.0), 'no line is more than twice as long as the straight distance (the route is not silly)');
// ends: the terminal towers stand at the pad edge (20 m outside the pad)
for (const L of lines.filter((q) => !q.failed)) {
  const a = L.towers[0], b = L.towers[L.towers.length - 1];
  const g = terminalPoint(L.to, placementOf(L.from).x, placementOf(L.from).z);
  ok(Math.hypot(b.x - g.x, b.z - g.z) < 1 && (L.teeOf || Math.hypot(a.x - terminalPoint(L.from, placementOf(L.to).x, placementOf(L.to).z).x, a.z - terminalPoint(L.from, placementOf(L.to).x, placementOf(L.to).z).z) < 1), `${L.id}: starts at ${L.teeOf ? 'a tee tower of ' + L.teeOf.line : L.from + ' terminal'} and ends at the ${L.to} terminal tower`);
}
// connectivity: every site is reachable from the grid substation
const reach = new Set<string>([HUB]);
for (let k = 0; k < 20; k++) for (const L of lines) { if (L.failed) continue; if (reach.has(L.from) || (L.teeOf && reach.has(byId.get(L.teeOf.line)!.to))) reach.add(L.to); if (L.kv === 230 && reach.has(L.to)) reach.add(L.from); }
ok(GENERATORS.every((g) => reach.has(g)) && CONSUMERS.every((c) => reach.has(c)) && CITY_SUBS.every((c) => reach.has(c.id)), `all ${GENERATORS.length + CONSUMERS.length} sites and the 4 city substations are connected to the grid substation (${[...reach].length + 0} reached)`);
{ const cl = byId.get('grid-city-main'); ok(!!cl && !cl.failed && !cl.teeOf, `grid-city-main goes straight from the grid substation (no tee-off): ${cl ? cl.length.toFixed(0) + ' m, ' + cl.towers.length + ' towers' : 'missing'}`); }
// towers of different lines are not on top of each other (except a tee)
let close = 0;
for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) for (const a of lines[i].towers) for (const b of lines[j].towers) if (Math.hypot(a.x - b.x, a.z - b.z) < 12 && !(a.type === 'tee' || b.type === 'tee') && !(a.type === 'terminal' && b.type === 'terminal')) { close++; console.log(`  close: ${lines[i].id} ${a.type} (${a.x.toFixed(0)}, ${a.z.toFixed(0)}) / ${lines[j].id} ${b.type} (${b.x.toFixed(0)}, ${b.z.toFixed(0)})`); }
ok(close === 0, `towers of different lines keep >= 12 m apart (${close} too close)`);
{ // STEP P2b: no tower stands near the cable of another line (two lines do not run side by side / on top of each other)
  let near = 0;
  for (const A of lines) for (const B of lines) { if (A === B) continue; for (const t of A.towers) { if (t.type === 'tee' || t.type === 'terminal') continue;
    for (let k = 0; k + 1 < B.towers.length; k++) { const a = B.towers[k], b = B.towers[k + 1], dx = b.x - a.x, dz = b.z - a.z, u = Math.max(0, Math.min(1, ((t.x - a.x) * dx + (t.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(t.x - a.x - u * dx, t.z - a.z - u * dz); if (d < 30) { near++; console.log(`  near: ${A.id} tower (${t.x.toFixed(0)}, ${t.z.toFixed(0)}) is ${d.toFixed(0)} m from a span of ${B.id}`); break; } } } }
  ok(near === 0, `no tower stands within 30 m of the cable of another line (${near} too near)`); }
const total = lines.reduce((s, l) => s + l.length, 0), towers = lines.reduce((s, l) => s + l.towers.length, 0);
console.log(`\ntotal: ${(total / 1000).toFixed(1)} km of line, ${towers} towers`);
writeFileSync('docs/power_routes.json', JSON.stringify({ made: 'scripts/power-route-check.ts', lines: lines.map((l) => ({ id: l.id, from: l.from, to: l.to, kv: l.kv, length: Math.round(l.length), tee: l.teeOf ?? null, failed: l.failed ?? null, warnings: l.warnings, towers: l.towers.map((t) => [Math.round(t.x * 10) / 10, Math.round(t.z * 10) / 10, Math.round(t.y * 10) / 10, Math.round(t.h * 10) / 10, t.type, Math.round(t.yaw * 1000) / 1000]) })) }));
// the game reads the routes from src/power/PowerRoutesData.ts (generated: the planner needs the whole terrain, the game must not plan at start-up)
const row = (t: (typeof lines)[number]['towers'][number]) => `[${t.x.toFixed(1)}, ${t.z.toFixed(1)}, ${t.y.toFixed(2)}, ${roundH(t.h)}, '${t.type}', ${t.yaw.toFixed(3)}]`;
writeFileSync('src/power/PowerRoutesData.ts', `// GENERATED by scripts/power-route-check.ts (npm run test:power-route). Do not edit by hand: change the planner / terrain and run the script again.\nexport type TowerRow = [x: number, z: number, y: number, h: number, type: 'terminal' | 'strain' | 'suspension' | 'tee', yaw: number];\nexport interface PowerLineData { id: string; from: string; to: string; kv: 230 | 132 | 33; tee: { line: string; tower: number } | null; towers: TowerRow[] }\nexport const POWER_LINES: PowerLineData[] = [\n${lines.filter((l) => !l.failed).map((l) => `  { id: '${l.id}', from: '${l.from}', to: '${l.to}', kv: ${l.kv}, tee: ${l.teeOf ? `{ line: '${l.teeOf.line}', tower: ${l.teeOf.tower} }` : 'null'}, towers: [\n${l.towers.map((t) => '    ' + row(t) + ',').join('\n')}\n  ] },`).join('\n')}\n];\n`);
console.log(fails === 0 ? '\nALL OK (docs/power_routes.json + src/power/PowerRoutesData.ts written)' : `\n${fails} FAILED (docs/power_routes.json + src/power/PowerRoutesData.ts written)`);
process.exit(fails ? 1 : 0);
