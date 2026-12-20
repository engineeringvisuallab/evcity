// RIVER PLAN test (headless): npx tsx scripts/river-plan-test.ts
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { planStats } from '../src/terrain/RiverPlan';
import { Config } from '../src/core/Config';
const g = new TerrainGenerator(Config.world.seed);
const S = g.makeSample();
const segs = g.rivers.segments;
let fail = 0; const ok = (c: boolean, m: string) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
console.log('plan stats', JSON.stringify(planStats));
const fixed = segs.filter((s) => s.fixed);
ok(fixed.length > 150, `designed segments ${fixed.length}`);
// water level never rises along every designed river (a segment's end >= the next segment's start where they connect)
const key = (x: number, z: number) => `${Math.round(x * 2)},${Math.round(z * 2)}`;
const byA = new Map<string, typeof segs[0][]>(); for (const s of fixed) { const k = key(s.ax, s.az); (byA.get(k) ?? byA.set(k, []).get(k)!).push(s); }
let rises = 0, jumps = 0;
for (const s of fixed) { if (s.wsB > s.wsA + 1e-6) rises++; for (const n of byA.get(key(s.bx, s.bz)) ?? []) if (Math.abs(n.wsA - s.wsB) > 0.05) jumps++; }
ok(rises === 0, 'water never rises along a segment');
ok(jumps === 0, `no jump between connected designed segments (${jumps})`);
let tribRise = 0; for (const s of segs) if (!s.fixed && s.wsB > s.wsA + 1e-6) tribRise++;
ok(tribRise === 0, `old streams: no rising segment (${tribRise})`);
// widths
const hws = fixed.map((s) => s.hwA);
const long = fixed.filter((s) => s.hwA >= 190 && s.hwA <= 205).length;
console.log('max half width', Math.max(...hws).toFixed(0), ' segments at ~400 m wide:', long);
ok(Math.max(...hws) >= 245 && Math.max(...hws) <= 255, 'mouth 500 m');
ok(long > 60, 'most of the main river is ~400 m wide');
// centre lines wet + bank check
let dry = 0, tot = 0, raised = 0, bankN = 0, worstCut = 0, hov = 0;
fixed.forEach((s, i) => {
  if (i % 3) return;
  const px = -(s.bz - s.az) / s.len, pz = (s.bx - s.ax) / s.len;
  for (const t of [0.3, 0.7]) {
    const x = s.ax + (s.bx - s.ax) * t, z = s.az + (s.bz - s.az) * t;
    g.sampleGround(x, z, S); tot++; if (Number.isNaN(S.water)) dry++;
    const hw = s.hwA + (s.hwB - s.hwA) * t;
    for (const off of [hw * 0.9, hw + 40, hw + 90]) {
      const bx = x + px * off, bz = z + pz * off;
      g.sampleGround(bx, bz, S); const h = S.h, wat = S.water; const b = g.baseHeightAt(bx, bz);
      bankN++; if (h > b + 1.5 && Number.isNaN(wat)) raised++;
      if (off < hw) { worstCut = Math.max(worstCut, b - h); }
      if (off > hw + 5 && !Number.isNaN(wat) && s.wsA > 1.5) hov++;
    }
  }
});
ok(dry === 0, `centre lines wet: ${dry} of ${tot} dry`);
ok(raised <= bankN * 0.01, `banks (almost) never raised: ${raised} of ${bankN}`);
console.log('deepest cut inside the channel', worstCut.toFixed(1), 'm; water beside the bank', hov);
// sea reached by the loop, E2, main
const ends = fixed.filter((s) => !byA.has(key(s.bx, s.bz)));
for (const e of ends) console.log('river end', e.bx.toFixed(0), e.bz.toFixed(0), 'ws', e.wsB.toFixed(1), 'ground', g.baseHeightAt(e.bx, e.bz).toFixed(1));
ok(ends.filter((e) => e.wsB === 0 && g.baseHeightAt(e.bx, e.bz) < -1).length >= 3, 'main, loop and E2 all end in the sea');
// lakes against the wide river
let clash = 0; for (const l of (g.lakes as any).lakes) { for (const s of fixed) { const dx = s.bx - s.ax, dz = s.bz - s.az; let t = ((l.x - s.ax) * dx + (l.z - s.az) * dz) / (s.len * s.len); t = Math.max(0, Math.min(1, t)); const d = Math.hypot(s.ax + dx * t - l.x, s.az + dz * t - l.z); if (d < s.hwA + l.R * 1.2) { clash++; console.log('lake near river', l.x.toFixed(0), l.z.toFixed(0), 'R', l.R.toFixed(0), 'dist', d.toFixed(0)); break; } } }
console.log('lake clashes', clash);
console.log(fail ? `${fail} FAILED` : 'ALL OK');
process.exit(fail ? 1 : 0);
