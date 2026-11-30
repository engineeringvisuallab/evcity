// RING U-TURN, STEP 5 (2026-11-29): headless check of the decal mesh (src/roads/junction/RingUTurnMesh.ts) at the 3 ring sites. READ ONLY.
// Run: node --experimental-transform-types --import ./scripts/reg.mjs scripts/ring-uturn-mesh-check.ts [outdir]   -> docs/RING_UTURN_e.txt
import { writeFileSync } from 'node:fs';
import { Config } from '../src/core/Config';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { buildRingUTurnMesh, RU_LIFT, RU_LIFT2, RU_COVER_FROM, RU_COVER_TO, RU_COVER_HALF } from '../src/roads/junction/RingUTurnMesh';
import { RU_HALF, RU_LDECEL, RU_LACCEL, RU_TAPP, RU_TMERGE, ringUTurnUnit } from '../src/roads/junction/RingUTurnGeometry';

const out = process.argv[2] ?? 'docs';
const STATIONS: number[] = Config.roads.ringUTurn.stations;
const lines: string[] = []; let fails = 0;
const say = (m: string): void => { lines.push(m); console.log(m); };
const check = (ok: boolean, name: string, detail: string): void => { if (!ok) fails++; say(`  ${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(74)} ${detail}`); };
const info = (name: string, detail: string): void => say(`  INFO  ${name.padEnd(74)} ${detail}`);
const gen: any = new TerrainGenerator(Config.world.seed);
const ring: any = gen.roads.roads.find((r: any) => r.name === 'M8');
const tmp: any = { h: 0, water: NaN, fx: 0, fz: 0 };
say('RING U-TURN STEP 5: DECAL MESH CHECK (headless, no three.js)');
say(`Config.roads.ringUTurn: enabled ${Config.roads.ringUTurn.enabled} (default must be false), stations ${STATIONS.join(', ')}`);
check(Config.roads.ringUTurn.enabled === false, 'the switch is OFF by default', String(Config.roads.ringUTurn.enabled));

const heightAt = (x: number, z: number): number => gen.heightAt(x, z);
const d = buildRingUTurnMesh(ring, STATIONS, heightAt);
const P = d.positions, I = d.indices;
say(`\nMesh: ${d.stats.units} units, ${d.stats.verts} vertices, ${d.stats.tris} triangles (opening ${d.stats.opening}, solid line pieces ${d.stats.solid}, dashed ${d.stats.dashed}, yellow taper ${d.stats.taper}, cover pieces ${d.stats.cover}, hatch bars ${d.stats.hatch})`);

say('\n0. WATER (first): sc.water > sc.h under every decal vertex');
let wet = 0; for (let i = 0; i < d.stats.verts; i++) { gen.sampleNatural(P[i * 3], P[i * 3 + 2], tmp); if (!Number.isNaN(tmp.water) && tmp.water > tmp.h) wet++; }
check(wet === 0, 'no decal vertex on wet natural ground', `${wet} of ${d.stats.verts}`);

say('\n1. MESH');
check(P.every((v) => Number.isFinite(v)) && d.colors.every((v) => Number.isFinite(v)), 'no NaN / Infinity in positions and colours', `${P.length} floats`);
check(I.length === d.stats.tris * 3 && I.every((k) => k >= 0 && k < d.stats.verts), 'every index points at a vertex', `${I.length} indices`);
let down = 0, area = 0; for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; const ax = P[a * 3], az = P[a * 3 + 2], bx = P[b * 3], bz = P[b * 3 + 2], cx = P[c * 3], cz = P[c * 3 + 2]; const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az); if (ny < -1e-9) down++; area += Math.abs(ny) / 2; }
// three.js: normal.y of (b - a) x (c - a) = (bz - az)(cx - ax) - (bx - ax)(cz - az); >= 0 = front face up (same rule as JunctionAutoMesh tri())
check(down === 0, 'every triangle faces up (normal +y)', `${down} of ${d.stats.tris} face down`);
const unit = ringUTurnUnit();
const gapA = unit.gaps.reduce((s, g) => { let a = 0; for (let i = 0; i < g.length; i++) { const j = (i + 1) % g.length; a += g[i][0] * g[j][1] - g[j][0] * g[i][1]; } return s + Math.abs(a) / 2; }, 0);
const dashLen = (() => { let n = 0; for (let k = 0; k < RU_LDECEL; k += 0) break; for (let dd = 0; dd < RU_TAPP; dd += 12) n += Math.min(RU_TAPP, dd + 3) - dd; return n; })();
const N = STATIONS.length;
const expOpen = gapA * N, expWhite = 0.15 * (2 * RU_LDECEL + 2 * RU_LACCEL + 2 * dashLen) * N;
const expYellow = 0.15 * 2 * Math.hypot(RU_TMERGE, 3.65) * N;
const expCover = 2 * RU_COVER_HALF * (4 * (RU_COVER_FROM - RU_COVER_TO) + 2 * RU_TMERGE) * N;
const near = (a: number, b: number, tol: number): boolean => Math.abs(a - b) <= tol * b;
check(near(d.area.opening, expOpen, 0.04), 'opening patches area = gap polygons (within 4 %)', `${d.area.opening.toFixed(0)} m2 vs ${expOpen.toFixed(0)} m2`);
check(near(d.area.white, expWhite, 0.04), 'white lane lines area = length x 0.15 m (within 4 %)', `${d.area.white.toFixed(0)} m2 vs ${expWhite.toFixed(0)} m2`);
check(near(d.area.yellow, expYellow, 0.04), 'yellow taper edge line area (within 4 %)', `${d.area.yellow.toFixed(1)} m2 vs ${expYellow.toFixed(1)} m2`);
check(near(d.area.cover, expCover, 0.04), 'asphalt cover over the shader yellow line (within 4 %)', `${d.area.cover.toFixed(1)} m2 vs ${expCover.toFixed(1)} m2`);
check(d.stats.hatch > 0 && d.area.hatch > 0, 'hatch bars exist', `${d.stats.hatch} bars, ${d.area.hatch.toFixed(1)} m2`);
check(Math.abs(area - (d.area.opening + d.area.white + d.area.cover + d.area.yellow + d.area.hatch)) < 1e-6 * area + 1e-6, 'total area = sum of the kinds', `${area.toFixed(0)} m2`);
check(d.stats.tris < 20000, 'triangle count is small (the layer is cheap)', `${d.stats.tris} (limit 20000)`);

say('\n2. HEIGHT: the decal must lie on the road');
let maxLift = 0, minLift = 1e9, maxRoad = 0;
for (let i = 0; i < d.stats.verts; i++) { const lift = P[i * 3 + 1] - heightAt(P[i * 3], P[i * 3 + 2]); maxLift = Math.max(maxLift, lift); minLift = Math.min(minLift, lift); }
check(Math.abs(minLift - RU_LIFT) < 1e-6 && Math.abs(maxLift - (RU_LIFT + RU_LIFT2)) < 1e-6, `every vertex is ${RU_LIFT} m (asphalt, white lines) or ${(RU_LIFT + RU_LIFT2).toFixed(3)} m (yellow line, hatch) over the height field`, `${minLift.toFixed(4)} .. ${maxLift.toFixed(4)}`);
// the ring ribbon follows the height field (RoadMesh LOD0: field(lx, lz)) but the LOD1+ ribbons use the centreline ys: compare both at the decal vertices
const L: number = ring.length; const nearest = (x: number, z: number, s0: number): number => { let best = 1e9, by = 0; for (let s = s0 - RU_HALF - 30; s <= s0 + RU_HALF + 30; s += 2) { const ss = ((s % L) + L) % L; let lo = 0, hi = ring.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ring.cum[m] <= ss) lo = m; else hi = m; } const dd = Math.hypot(ring.xs[lo] - x, ring.zs[lo] - z); if (dd < best) { best = dd; by = ring.ys[lo]; } } return by; };
for (const S0 of STATIONS) { let mx = 0; const lo = d.stats.verts; void lo; for (let i = 0; i < d.stats.verts; i++) { const x = P[i * 3], z = P[i * 3 + 2]; const f0 = (() => { const ss = ((S0 % L) + L) % L; let a = 0, b = ring.cum.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (ring.cum[m] <= ss) a = m; else b = m; } return { x: ring.xs[a], z: ring.zs[a] }; })(); if (Math.hypot(x - f0.x, z - f0.z) > RU_HALF + 40) continue; mx = Math.max(mx, Math.abs(heightAt(x, z) - nearest(x, z, S0))); } maxRoad = Math.max(maxRoad, mx); info(`site ${S0}: max |height field - ring centreline y| at the decal vertices`, `${mx.toFixed(3)} m`); }
check(maxRoad <= 0.15, 'height field and ring centreline y agree within 0.15 m (decals do not float / sink in the LOD that uses ys) (limit ASSUMED)', `${maxRoad.toFixed(3)} m`);

say('\n3. EXTENT: inside the ring pavement and the unit');
let outside = 0; const half = ring.halfWidth;
for (let i = 0; i < d.stats.verts; i++) { const x = P[i * 3], z = P[i * 3 + 2]; let ok = false; for (const S0 of STATIONS) { for (let s = -RU_HALF - 6; s <= RU_HALF + 6; s += 3) { const ss = (((S0 + s) % L) + L) % L; let a = 0, b = ring.cum.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (ring.cum[m] <= ss) a = m; else b = m; } const dd = Math.hypot(ring.xs[a] - x, ring.zs[a] - z); if (dd <= half + 1.5) { ok = true; break; } } if (ok) break; } if (!ok) outside++; }
check(outside === 0, `every vertex is within ${half} m (+1.5 m) of the ring centreline inside the unit length`, `${outside} outside`);
say('\nNOT RUN: three.js layer, game look, collision (decals are flat), AI U-turns, signs / arrows / lamps. The cover patch colour is the opening asphalt (0.13, 0.13, 0.14), not the shader's worn asphalt: a faint strip may show.');
say(`\n${fails === 0 ? 'ALL PASS' : 'FAIL ' + fails} (this script only; the layer / Engine / Config edits: tsc and npm run build NOT RUN)`);
writeFileSync(`${out}/RING_UTURN_e.txt`, lines.join('\n') + '\n');
process.exit(fails === 0 ? 0 : 1);
