// Dev probe: roads near a point (nearest centre point, half width), ground height around it.
// X=210 Z=-2600 R=150 npx tsx scripts/dev/probe.ts
import { TerrainGenerator } from '../../src/terrain/TerrainGenerator';
import { Config } from '../../src/core/Config';
const X = +(process.env.X ?? 0), Z = +(process.env.Z ?? 0), R = +(process.env.R ?? 150);
const g = new TerrainGenerator(Config.world.seed);
const s = g.makeSample();
for (const r of g.roads.roads as any[]) {
  let best = 1e9, bi = -1;
  for (let i = 0; i + 1 < r.xs.length; i++) {
    const ax = r.xs[i], az = r.zs[i], dx = r.xs[i + 1] - ax, dz = r.zs[i + 1] - az, l2 = dx * dx + dz * dz || 1;
    const u = Math.max(0, Math.min(1, ((X - ax) * dx + (Z - az) * dz) / l2));
    const d = Math.hypot(ax + u * dx - X, az + u * dz - Z);
    if (d < best) { best = d; bi = u < 0.5 ? i : i + 1; }
  }
  if (best < R) console.log(`${r.id} ${r.name ?? r.kind} hw ${r.halfWidth} nearest (${r.xs[bi].toFixed(1)}, ${r.zs[bi].toFixed(1)}) d ${best.toFixed(1)} y ${r.ys?.[bi]?.toFixed?.(2)} pts ${r.xs.length} from (${r.xs[0].toFixed(0)},${r.zs[0].toFixed(0)}) to (${r.xs[r.xs.length-1].toFixed(0)},${r.zs[r.zs.length-1].toFixed(0)})`);
}
const H = (x: number, z: number) => { g.sampleNatural(x, z, s); return s.h; };
const F = (x: number, z: number) => g.heightAt ? (g as any).heightAt(x, z) : NaN;
console.log('natural h at point', H(X, Z).toFixed(2), 'final', F(X, Z));
