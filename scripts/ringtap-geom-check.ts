// STEP J-1 Jx-b part 1 (HANDOFF_ROAD_DESIGN.md section 24): geometry data + check of the two ground slips of a ring tap. READ ONLY: no change to the game.
// Run: node --experimental-transform-types --import ./scripts/reg.mjs scripts/ringtap-geom-check.ts T14 docs   (needs docs/ringtap_T14_a.json from ringtap-site.ts)
//   -> docs/RINGTAP_T14_b.txt + docs/ringtap_T14_b.json (u, v and world x, z of every slip point)
import { readFileSync, writeFileSync } from 'node:fs';
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { BUILDING_PLACEMENTS } from '../src/buildings/Placements';
import { FILL_PLACEMENTS } from '../src/buildings/PlacementsFill';
import { buildRingTap, slipChecks, RING_TAP_DEFAULT } from '../src/roads/junction/RingTapGeometry';

const id = process.argv[2] ?? 'T14'; const outDir = process.argv[3] ?? 'docs';
const A = JSON.parse(readFileSync(`${outDir}/ringtap_${id}_a.json`, 'utf8'));
const out: string[] = []; let fails = 0;
const say = (s: string): void => { out.push(s); console.log(s); };
const check = (ok: boolean, name: string, detail: string): void => { if (!ok) fails++; say(`  ${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(78)} ${detail}`); };
const info = (name: string, detail: string): void => say(`  INFO  ${name.padEnd(78)} ${detail}`);

const gen: any = new TerrainGenerator(Config.world.seed);
const net: any = gen.roads;
const ring = net.roads.find((r: any) => r.name === 'M8');
const minor = net.roads.find((r: any) => r.parent === 'R4-8' || r.name === 'R4-8') ?? net.roads.find((r: any) => String(r.name).startsWith('R4-8'));
const o = { h: 0, water: NaN, fx: 0, fz: 0 };
const nat = (x: number, z: number): { h: number; wet: boolean } => { gen.sampleNatural(x, z, o); return { h: o.h, wet: !Number.isNaN(o.water) && o.h < o.water + 0.3 }; };
const at = (r: any, s: number): { x: number; z: number; y: number } => {
  const L = r.length; const ss = r.closed ? ((s % L) + L) % L : Math.max(0, Math.min(L, s));
  let lo = 0, hi = r.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.cum[m] <= ss) lo = m; else hi = m; }
  const span = r.cum[hi] - r.cum[lo] || 1; const t = (ss - r.cum[lo]) / span;
  return { x: r.xs[lo] + (r.xs[hi] - r.xs[lo]) * t, z: r.zs[lo] + (r.zs[hi] - r.zs[lo]) * t, y: r.ys[lo] + (r.ys[hi] - r.ys[lo]) * t };
};

// frame from Jx-a: junction point = ring point at station sJ, t = ring heading, ln = left normal
const sJ: number = A.sJ;
const pj = at(ring, sJ), pa = at(ring, sJ - 5), pb = at(ring, sJ + 5);
let tx = pb.x - pa.x, tz = pb.z - pa.z; const tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;
const lnx = tz, lnz = -tx;
const toWorld = (u: number, v: number): { x: number; z: number } => ({ x: pj.x + u * tx + v * lnx, z: pj.z + u * tz + v * lnz });
const ringY = (u: number): number => at(ring, sJ + u).y;

const P = { ...RING_TAP_DEFAULT, ringHalfW: ring.halfWidth, ringMedianHalf: ring.medianHalf, ringLaneW: ring.laneW, ringShy: ring.shyOuter, stemMedianHalf: minor.medianHalf, stemLaneW: minor.laneW };
say(`RING TAP GEOMETRY (J-1 Jx-b part 1): ${id}, the two ground LEFT SLIPS M1 (ring A -> stem) and M2 (stem -> ring A)`);
say(`Ring half width ${P.ringHalfW} m, median half ${P.ringMedianHalf} m, lane ${P.ringLaneW} m, outer shy ${P.ringShy} m. Stem ${minor.name}: median half ${P.stemMedianHalf} m, lane ${P.stemLaneW} m (2 lanes per direction near the junction, ASSUMED).`);
say(`Slip design speed ${P.vSlip} km/h (ASSUMED, as the J1 slips), arc R ${P.R} m (ASSUMED, >= min R), comfort C ${P.comfortC} m/s3 (DESIGN.comfortC), exit taper 1:${P.exitTaper}, entry taper 1:${P.entryTaper}.`);
const g = buildRingTap(P);
say(`Outer ring lane centre v ${g.vA.toFixed(2)} m, aux lane centre v ${g.vAux.toFixed(2)} m, stem outer lane |u| ${g.uOuter.toFixed(2)} m, inner lane |u| ${g.uInner.toFixed(2)} m`);
const s0 = g.slips[0];
say(`Arc: R ${s0.arc.R} m, spiral Ls ${s0.arc.Ls.toFixed(1)} m (${s0.arc.spiralAngleDeg.toFixed(1)} deg each), circular arc ${s0.arc.arcAngleDeg.toFixed(1)} deg, turn offset du ${s0.arc.turnDu.toFixed(1)} m, dv ${s0.arc.turnDv.toFixed(1)} m`);
for (const s of g.slips) { const T = s.terminal; say(`${s.id} ${s.name}: ${T.kind} taper ${T.taperLen.toFixed(1)} m + ${T.kind === 'exit' ? 'decel' : 'accel'} lane ${T.auxLen.toFixed(1)} m; gore u ${T.goreU.toFixed(1)} m, lane from u ${T.laneStartU.toFixed(1)} to ${T.laneEndU.toFixed(1)} m; ${s.pts.length} points`); }

say('\n1. GEOMETRY CHECKS');
for (const c of slipChecks(g)) check(c.ok, c.name, c.detail);

say('\n2. SPACING ON THE RING (ring direction A = increasing u)');
const nb: any[] = A.neighbours ?? [];
const m1 = g.slips[0].terminal, m2 = g.slips[1].terminal;
for (const n of nb) say(`  neighbour ${n.id} ${n.type} ${n.legs} at ${n.ds.toFixed(0)} m`);
const behind = nb.filter((n) => n.ds < 0).map((n) => n.ds).sort((a, b) => b - a)[0];
const ahead = nb.filter((n) => n.ds > 0).map((n) => n.ds).sort((a, b) => a - b)[0];
if (behind !== undefined) check(m1.goreU - behind >= 150, 'M1 exit gore keeps >= 150 m (weave minimum) from the junction behind', `${(m1.goreU - behind).toFixed(0)} m`);
if (ahead !== undefined) check(ahead - m2.goreU >= 150, 'M2 entry taper end keeps >= 150 m from the junction ahead', `${(ahead - m2.goreU).toFixed(0)} m`);

say('\n3. GROUND UNDER THE SLIPS (natural ground, cut / fill against the ring level at the same u; cut and fill ALLOWED by the user)');
const rail = (gen.rail?.edges ?? []) as any[];
const railDist = (x: number, z: number): number => { let best = 1e9; for (const e of rail) for (let i = 0; i < e.xs.length; i += 2) best = Math.min(best, Math.hypot(e.xs[i] - x, e.zs[i] - z)); return best; };
const bld = [...BUILDING_PLACEMENTS, ...FILL_PLACEMENTS] as any[];
const world: any = {};
for (const s of g.slips) {
  let wet = 0, maxCut = 0, maxFill = 0, minRail = 1e9, n = 0; let sumCut = 0, sumFill = 0;
  const wp: number[][] = [];
  for (let i = 0; i < s.pts.length; i += 4) { const q = s.pts[i]; const w = toWorld(q.u, q.v); const nn = nat(w.x, w.z); n++; if (nn.wet) wet++; const dy = nn.h - ringY(q.u); maxCut = Math.max(maxCut, dy); maxFill = Math.max(maxFill, -dy); if (dy > 0) sumCut += dy; else sumFill += -dy; minRail = Math.min(minRail, rail.length ? railDist(w.x, w.z) : 1e9); }
  for (const q of s.pts) { const w = toWorld(q.u, q.v); wp.push([Math.round(w.x * 100) / 100, Math.round(w.z * 100) / 100]); }
  let nb2 = 0; for (const b of bld) { let m = 1e9; for (let i = 0; i < s.pts.length; i += 5) { const w = toWorld(s.pts[i].u, s.pts[i].v); m = Math.min(m, Math.hypot(b.x - w.x, b.z - w.z)); } if (m < 12) nb2++; }
  check(wet === 0, `${s.id}: no water under the slip`, `${wet} of ${n} samples wet`);
  check(nb2 === 0, `${s.id}: no building within 12 m of the slip (buildings are replaced later, user rule)`, `${nb2}`);
  check(minRail > 60, `${s.id}: rail more than 60 m away`, minRail > 1e8 ? 'no rail' : `${minRail.toFixed(0)} m`);
  info(`${s.id}: cut / fill against the ring level`, `cut max ${maxCut.toFixed(1)} m (mean ${(sumCut / n).toFixed(1)}), fill max ${maxFill.toFixed(1)} m (mean ${(sumFill / n).toFixed(1)})`);
  world[s.id] = { world: wp };
}
let railMin = 1e9; void railMin;

say('\n4. NOT DONE in Jx-b part 1 (stated plainly)');
say('  - The two RIGHT turns (ring B -> stem, stem -> ring B) cross the ring: part 2, the type is the open decision (see CHANGES / the chat).');
say('  - Heights: the slips are ground level. Level and grade of the slips against the existing stem profile, the pad, cut / fill and the join with M8 / R4-8: step Jx-c.');
say('  - Sight distance on the arc with the cut side slopes, drainage, mesh, markings, game layer, AI: Jx-c .. Jx-e. tsc and npm run build NOT RUN here.');
say(`\nRESULT: ${fails === 0 ? 'ALL PASS' : fails + ' FAIL'}`);
writeFileSync(`${outDir}/RINGTAP_${id}_b.txt`, out.join('\r\n') + '\r\n');
writeFileSync(`${outDir}/ringtap_${id}_b.json`, JSON.stringify({ id, params: P, vA: g.vA, vAux: g.vAux, uOuter: g.uOuter, slips: g.slips.map((s) => ({ id: s.id, name: s.name, terminal: s.terminal, arc: s.arc, uv: s.pts.map((q) => [Math.round(q.u * 100) / 100, Math.round(q.v * 100) / 100]), taperUv: s.taper.map((q) => [Math.round(q.u * 100) / 100, Math.round(q.v * 100) / 100]), world: world[s.id].world })) }, null, 1));
