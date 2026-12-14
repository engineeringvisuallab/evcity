import { namedPlaces } from '../src/ui/gotoIndex';
const all = namedPlaces();
const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]+/g, '');
const find = (q: string) => all.filter((p) => q.split(' ').every((w) => norm(`${p.label} ${p.keys} ${p.group}`).includes(norm(w))));
let bad = all.filter((p) => !Number.isFinite(p.x) || !Number.isFinite(p.z) || /^[a-z0-9-]+$/.test(p.label)).length;
console.log('places', all.length, 'without name / position', bad);
for (const q of ['fish processing hub', 'airport', 'mall', 'station', 'nuclear', 'হারবার']) {
  const r = find(q); console.log(q, '->', r.length, r[0] ? `${r[0].label} X ${Math.round(r[0].x)} Y ${Math.round(r[0].z)}` : ''); if (!r.length) bad++;
}
process.exit(bad ? 1 : 0);
