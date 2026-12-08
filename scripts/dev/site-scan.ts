// Dev: for each blank engineering area, the biggest flat dry pad that keeps clear of roads / rail.
import { TerrainGenerator } from '../../src/terrain/TerrainGenerator';
import { Config } from '../../src/core/Config';
import { ENGINEERING_AREAS } from '../../src/city/EngineeringZones';
const IDS = (process.env.IDS ?? 'eng-structures,eng-transport,eng-steel,eng-mining,eng-shipyard,eng-aerospace,eng-biomed,eng-fire-safety,eng-rural').split(',');
const g = new TerrainGenerator(Config.world.seed);
const s = g.makeSample();
const SIZES: [number, number][] = [[300, 200], [260, 180], [220, 160], [200, 140], [180, 120], [160, 110], [140, 100], [120, 90], [100, 80]];
for (const id of IDS) {
  const a = ENGINEERING_AREAS.find((x) => x.id === id)!;
  const roads = (g.roads.roads as any[]).filter((r) => r.xs.some((x: number, i: number) => x > a.x0 - 100 && x < a.x1 + 100 && r.zs[i] > a.z0 - 100 && r.zs[i] < a.z1 + 100));
  const rails = g.rail.edges.filter((e: any) => e.xs.some((x: number, i: number) => x > a.x0 - 100 && x < a.x1 + 100 && e.zs[i] > a.z0 - 100 && e.zs[i] < a.z1 + 100));
  let found = false;
  for (const [W, H] of SIZES) {
    const res: any[] = [];
    for (const rot of [0, 1]) {
      const w = rot ? H : W, h = rot ? W : H;
      for (let cx = a.x0 + 15 + w / 2; cx <= a.x1 - 15 - w / 2; cx += 10) for (let cz = a.z0 + 15 + h / 2; cz <= a.z1 - 15 - h / 2; cz += 10) {
        let md = 1e9;
        for (const r of roads) for (let i = 0; i < r.xs.length; i++) md = Math.min(md, Math.hypot(Math.max(Math.abs(r.xs[i] - cx) - w / 2, 0), Math.max(Math.abs(r.zs[i] - cz) - h / 2, 0)) - (r.halfWidth ?? 0));
        let rd = 1e9;
        for (const e of rails) for (let i = 0; i < e.xs.length; i++) rd = Math.min(rd, Math.hypot(Math.max(Math.abs(e.xs[i] - cx) - w / 2, 0), Math.max(Math.abs(e.zs[i] - cz) - h / 2, 0)));
        if (md < 20 || rd < 25) continue;
        let lo = 1e9, hi = -1e9, wet = 0, sum = 0, n = 0;
        for (let z = cz - h / 2; z <= cz + h / 2; z += 10) for (let x = cx - w / 2; x <= cx + w / 2; x += 10) { g.sampleNatural(x, z, s); lo = Math.min(lo, s.h); hi = Math.max(hi, s.h); sum += s.h; n++; if (!Number.isNaN(s.water) && s.h <= s.water + 0.5) wet++; }
        if (wet === 0) res.push({ cx, cz, w, h, road: +md.toFixed(0), rail: +rd.toFixed(0), relief: +(hi - lo).toFixed(1), mean: +(sum / n).toFixed(1) });
      }
    }
    if (res.length) {
      res.sort((p, q) => p.relief - q.relief || q.road - p.road);
      console.log(id, `area ${a.x0},${a.z0}..${a.x1},${a.z1}`, `pad ${W}x${H}: ${res.length} fits; best`, JSON.stringify(res[0]), 'roads', roads.map((r: any) => r.name ?? r.id).join(' '));
      found = true;
      break;
    }
  }
  if (!found) console.log(id, 'NO PAD (even 100x80)', 'roads', roads.map((r: any) => r.name ?? r.id).join(' '));
}
