// STEP 6 EV: is the ground flat at the road level for 3 m beyond the asphalt + shoulder of every on-ground road?
// Run: npx tsx scripts/dev/berm-check.ts   (prints % of samples within 0.15 m of the road surface at +1, +2, +2.9 m beyond the shoulder)
import { TerrainGenerator } from '../../src/terrain/TerrainGenerator';
import { Config } from '../../src/core/Config';
const gen = new TerrainGenerator(Config.world.seed);
const rn: any = gen.roads;
const s = gen.makeSample();
let n = 0, ok = 0, wet = 0;
const worst: [number, string, number, number][] = [];
for (const r of rn.roads) {
  if (r.earth) continue;
  for (let i = 1; i < r.xs.length - 1; i += 3) {
    if (r.bridgeOf[i] >= 0 || r.bridgeOf[i - 1] >= 0 || r.bridgeOf[i + 1] >= 0) continue;
    if (rn.tunnels.length && rn.inTunnel(r.id, i - 1, i + 1)) continue;
    const core = r.halfWidth + r.shoulder;
    for (const sd of [-1, 1]) for (const o of [1, 2, 2.9]) {
      const x = r.xs[i] + r.nx[i] * (core + o) * sd, z = r.zs[i] + r.nz[i] * (core + o) * sd;
      gen.sample(x, z, s);
      if (!Number.isNaN(s.water) && s.h < s.water + 0.3) { wet++; continue; }
      n++;
      const e = Math.abs(s.h - r.ys[i]);
      if (e < 0.15) ok++;
      else if (worst.length < 4000) worst.push([e, r.name, i, o]);
    }
  }
}
worst.sort((a, b) => b[0] - a[0]);
console.log(`berm samples ${n}, flat (<0.15 m) ${(100 * ok / n).toFixed(1)} %, wet skipped ${wet}`);
const by = new Map<string, number>(); for (const w of worst) by.set(w[1], (by.get(w[1]) ?? 0) + 1);
console.log('roads with most off samples:', [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k}:${v}`).join(' '));
console.log('worst:', worst.slice(0, 8).map((w) => `${w[1]}#${w[2]}+${w[3]} ${w[0].toFixed(2)}m`).join(' | '));
