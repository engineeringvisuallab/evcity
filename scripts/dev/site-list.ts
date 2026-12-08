// Dev: markdown list of every engineering site (id, name, world centre, pad size, gate) for other threads (dialogues, tours).
import { INFRA_PLACEMENTS } from '../../src/engineering/InfraSites';
import { ENGINEERING_AREAS, ENGINEERING_GATES } from '../../src/city/EngineeringZones';
const rows = ['| site id | name | world centre (x, z) | pad (m) | engineering area | area gate |', '|---|---|---|---|---|---|'];
for (const p of INFRA_PLACEMENTS) {
  const a = ENGINEERING_AREAS.find((e) => p.x >= e.x0 && p.x <= e.x1 && p.z >= e.z0 && p.z <= e.z1);
  const gt = a ? (ENGINEERING_GATES as Record<string, { side: string; at: number }>)[a.id] : undefined;
  rows.push(`| ${p.id} | ${p.nameBn} | (${p.x}, ${p.z}) | ${p.rect.x1 - p.rect.x0} x ${p.rect.z1 - p.rect.z0} | ${a?.id ?? '-'} | ${gt ? gt.side + ' @ ' + gt.at : '-'} |`);
}
console.log(rows.join('\n'));
