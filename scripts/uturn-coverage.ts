// STEP B (2026-11-29): DRY coverage report of the U-turn units: why each eligible R4 road gets few / no units, and what each relaxation of a siting rule would give. Changes NOTHING (UT is patched in memory only).
// Run: node --experimental-transform-types --import ./scripts/reg.mjs scripts/uturn-coverage.ts [outdir]
import { writeFileSync } from 'node:fs';
import { Config } from '../src/core/Config';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { buildJunctionRegistry } from '../src/roads/JunctionRegistry';
import { hash2D, mulberry32 } from '../src/world/Seed';
import { UT, siteUnits, utEligible, utFrame } from '../src/roads/UTurnUnits';

const out = process.argv[2] ?? 'docs';
const gen: any = new TerrainGenerator(Config.world.seed);
const roads: any[] = gen.roads.roads;
const reg = buildJunctionRegistry(roads);
const tmp: any = { h: 0, water: NaN, fx: 0, fz: 0 };
const ground = (x: number, z: number): number => { gen.sampleGround(x, z, tmp); return tmp.h; };
const nodes = reg.nodes.map((n: any) => ({ x: n.x, z: n.z }));
const lines: string[] = []; const L = (m: string): void => { lines.push(m); console.log(m); };
const near = (x: number, z: number): number => { let d = Infinity; for (const n of nodes) d = Math.min(d, Math.hypot(n.x - x, n.z - z)); return d; };
const dAng = (a: number, b: number): number => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };

// same test as siteUnits.ok(), but returns the first failing reason (or '')
function reason(r: any, s: number): string {
  const f0 = utFrame(r, s); const nj = near(f0.x, f0.z);
  let bend = 0, grade = 0, high = -99, clean = Infinity;
  const heading = (q: number): number => { const f = utFrame(r, q); return Math.atan2(f.tz, f.tx); };
  for (let q = -UT.clean; q <= UT.clean; q += 10) { const f = utFrame(r, s + q); clean = Math.min(clean, near(f.x, f.z)); }
  for (let q = -65; q <= 65; q += 10) { bend = Math.max(bend, dAng(heading(s), heading(s + q))); const fa = utFrame(r, s + q), fb = utFrame(r, s + q + 10); grade = Math.max(grade, Math.abs(fb.y - fa.y) / 10); high = Math.max(high, fa.y - ground(fa.x, fa.z)); }
  const bd = (bend * 180) / Math.PI;
  if (nj < UT.junction) return 'junction<100';
  if (clean < 40) return 'junction in reach';
  if (bd > UT.maxBendDeg) return 'bend';
  if (grade > UT.maxGrade) return 'grade';
  if (high > UT.maxHigh) return 'elevated';
  return '';
}

const run = (): { n: number; byRoad: Map<string, number[]>; units: any[] } => {
  const { units } = siteUnits({ roads, seed: Config.world.seed, nodes, ground, hash2D, rng: (s) => mulberry32(s) });
  const byRoad = new Map<string, number[]>(); for (const u of units) (byRoad.get(u.road) ?? byRoad.set(u.road, []).get(u.road)!).push(u.s);
  return { n: units.length, byRoad, units };
};
const base = run();

L('U-TURN COVERAGE (Step B, DRY): every eligible R4 road, stations every 10 m from s 200 to length-250');
L('road      length  units  gaps(m, incl. ends)           feasible stations  blocked by (junction<100 / in reach / bend / grade / elevated)');
const eligible = utEligible(roads);
const perRoad: Record<string, any> = {};
for (const r of eligible) {
  const cnt: Record<string, number> = {}; let feas = 0, tot = 0; let longest = 0, run0 = 0;
  for (let s = 200; s <= r.length - 250; s += 10) { tot++; const w = reason(r, s); if (!w) { feas++; run0 = 0; } else { cnt[w] = (cnt[w] ?? 0) + 1; run0 += 10; longest = Math.max(longest, run0); } }
  const us = base.byRoad.get(r.name) ?? [];
  const pts = [0, ...us, r.length]; const gaps = pts.slice(1).map((v, i) => Math.round(v - pts[i]));
  perRoad[r.name] = { length: r.length, units: us.length, feas, tot, cnt };
  L(`${r.name.padEnd(8)} ${r.length.toFixed(0).padStart(6)} ${String(us.length).padStart(5)}  ${gaps.join('/').padEnd(28)} ${String(feas).padStart(4)}/${String(tot).padEnd(4)}          ${['junction<100', 'junction in reach', 'bend', 'grade', 'elevated'].map((k) => cnt[k] ?? 0).join(' / ')}`);
}
L('');
L(`BASELINE: ${base.n} units, ${base.n * 2} U-turns, roads with none: ${eligible.filter((r) => !(base.byRoad.get(r.name)?.length)).length} of ${eligible.length}`);

// ---- options (UT patched in memory; restored after) ----
const keep = { ...UT };
const opts: Array<[string, Partial<typeof UT>]> = [
  ['O1 junction clearance 70 m', { junction: 70 }],
  ['O2 bend limit 15 deg', { maxBendDeg: 15 }],
  ['O3 grade limit 5 %', { maxGrade: 0.05 }],
  ['O4 height over ground 4.5 m', { maxHigh: 4.5 }],
  ['O5 junction 70 m + bend 15 deg', { junction: 70, maxBendDeg: 15 }],
  ['O6 junction 70 m + bend 15 deg + grade 5 %', { junction: 70, maxBendDeg: 15, maxGrade: 0.05 }],
];
L('');
L('OPTIONS (absolute values, compared with the CURRENT siting (junction 100 m, bend 15 deg, grade 4.5 %, height 3 m); the unit design itself is not touched):');
for (const [name, patch] of opts) {
  Object.assign(UT, keep, patch); const o = run(); Object.assign(UT, keep);
  const none = eligible.filter((r) => !(o.byRoad.get(r.name)?.length)).length;
  let maxGap = 0; for (const r of eligible) { const us = o.byRoad.get(r.name) ?? []; const pts = [200, ...us, r.length - 250]; for (let i = 1; i < pts.length; i++) maxGap = Math.max(maxGap, pts[i] - pts[i - 1]); }
  L(`${name.padEnd(42)} units ${String(o.n).padStart(2)} (${o.n >= base.n ? '+' : ''}${o.n - base.n})  roads with none ${none}  longest unserved stretch ${maxGap.toFixed(0)} m`);
}
writeFileSync(`${out}/UTURN_COVERAGE.txt`, lines.join('\n') + '\n');
process.exit(0);
