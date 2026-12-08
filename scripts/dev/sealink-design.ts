// Dev: design the sea links (alignment + profile + tunnel / bridge ranges) on the natural ground and print / dump them.
// npx tsx scripts/dev/sealink-design.ts  -> /tmp/ev/sealink.json (for the map) + a table
import { TerrainGenerator } from '../../src/terrain/TerrainGenerator';
import { Config } from '../../src/core/Config';
import fs from 'fs';
import { SEA_LINK_PLANS, designSeaLink } from '../../src/roads/sealink/SeaLinkDesign';
const g: any = new TerrainGenerator(Config.world.seed);
const roads = g.roads;
const ground = (x: number, z: number): number => { const o = { h: 0, water: NaN, fx: 0, fz: 0 }; g.sampleGround(x, z, o); return o.h; };
const out: any[] = [];
for (const p of SEA_LINK_PLANS) {
  const r = roads.roads.find((q: any) => q.name === p.from);
  const d = designSeaLink(p, r, ground);
  out.push(d);
  console.log(p.name, 'L', d.s[d.s.length - 1].toFixed(0), 'tunnels', JSON.stringify(d.tunnels.map((t) => t.map((v) => +v.toFixed(0)))), 'bridges', JSON.stringify(d.structs.map((t) => t.map((v) => +v.toFixed(0)))), 'maxGrade', d.maxGrade.toFixed(3), 'minR', d.minR.toFixed(0), 'at', d.minRAt >= 0 ? d.pts[d.minRAt].map((v: number) => v.toFixed(0)).join(',') : '-');
  let row = "";
  for (let i = 0; i < d.s.length; i += 25) row += `${d.s[i].toFixed(0)}@(${d.pts[i][0].toFixed(0)},${d.pts[i][1].toFixed(0)}):${d.ys[i].toFixed(0)}/${d.gnd[i].toFixed(0)} `;
  console.log(row);
}
fs.writeFileSync('/tmp/ev/sealink.json', JSON.stringify(out.map((d) => ({ name: d.name, pts: d.pts.filter((_: any, i: number) => i % 3 === 0) }))));
