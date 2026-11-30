// "Real Site Visit" buttons: every engineering site gets an arrival spot on dry ground, outside its pad and outside every other pad.
// Run: npx tsx scripts/infra-arrival-test.ts
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { infraArrival } from '../src/engineering/InfraArrival';

const g = new TerrainGenerator(Config.world.seed);
const s = g.makeSample();
let bad = 0;
const wet = (x: number, z: number): boolean => {
  g.sample(x, z, s);
  return !Number.isNaN(s.water) && s.h <= s.water + 0.5;
};
const free = (x: number, z: number): boolean => !wet(x, z) && !g.infra.some((o) => o.contains(x, z, 2));
for (const site of g.infra) {
  if (site.floorFixed !== undefined) {
    console.log(`skip ${site.id.padEnd(9)} open-sea site (no Real Site Visit button, a boat goes there)`);
    continue;
  }
  const p = infraArrival(site, free);
  const inSelf = site.contains(p.x, p.z, 0);
  g.sample(p.x, p.z, s);
  const d = Math.hypot(p.x - site.x, p.z - site.z);
  const okSpot = !inSelf && !wet(p.x, p.z) && !g.infra.some((o) => o.contains(p.x, p.z, 0));
  if (!okSpot) bad++;
  console.log(`${okSpot ? 'ok  ' : 'FAIL'} ${site.id.padEnd(9)} arrival (${p.x.toFixed(0)}, ${p.z.toFixed(0)}) ground ${s.h.toFixed(1)} m, ${d.toFixed(0)} m from the site centre`);
}
console.log(bad ? `${bad} FAILURES` : `ALL OK (${g.infra.length} sites)`);
if (bad) process.exit(1);
