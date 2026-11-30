// ISLAND WILDLIFE step S6-2 (headless, no three.js needed): the data side of animals on the sea islands + places they can really stand.
// Run: npx tsx scripts/island-wildlife-test.ts   (the full AnimalManager run needs three: scripts/animals-test.ts on the user's machine)
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
import { SEA_ALL_ISLANDS, SEA_ISLANDS, seaIslandDefAt } from '../src/terrain/SeaIslands';
import { HABITATS_OF, ISLAND_KIND_HABITAT, SPECIES, islandTable, type Species } from '../src/animals/Species';

let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const gen = new TerrainGenerator(Config.world.seed);
const o = gen.makeSample();
const H = (x: number, z: number): number => { gen.sample(x, z, o); return o.h; };

// 1 tables
const kinds = Object.keys(ISLAND_KIND_HABITAT);
ok(['flat', 'hilly', 'dune', 'coral', 'rock', 'mangrove', 'cliff'].every((k) => kinds.includes(k)), `every island kind has an animal table (${kinds.join(', ')})`);
ok(kinds.every((k) => Object.keys(ISLAND_KIND_HABITAT[k as keyof typeof ISLAND_KIND_HABITAT]).every((sp) => sp in SPECIES)), 'every species in the island tables exists');
ok(kinds.every((k) => Object.values(ISLAND_KIND_HABITAT[k as keyof typeof ISLAND_KIND_HABITAT]).every((w) => (w ?? 0) > 0)), 'all weights are positive');
ok(['goat', 'deer', 'rabbit', 'boar', 'cow', 'leopard', 'fox'].every((sp) => HABITATS_OF[sp as Species].has('island')), 'goat / deer / rabbit / boar / cow may stand on island ground, leopard + fox may hunt there');
ok(!HABITATS_OF.zebra.has('island') && !HABITATS_OF.lion.has('island') && !HABITATS_OF.dolphin.has('island'), 'zebra / lion stay in their safari, dolphins in the sea');
ok(islandTable('cliff').goat! > islandTable('cliff').deer! && Object.keys(islandTable('cliff')).length <= 5, 'rock mountains: mostly wild goats');
ok(Object.keys(islandTable(undefined)).length === 0, 'no island = empty table');

// 2 lookup
const all = [...SEA_ISLANDS, ...SEA_ALL_ISLANDS];
ok(all.length === 29, `29 islands in all (13 old + 16 new): ${all.length}`);
let wrong = 0;
for (const d of all) { const [x, z] = d.paths[0][0]; const f = seaIslandDefAt(x, z); if (!f || f.id !== d.id) wrong++; }
ok(wrong === 0, `seaIslandDefAt finds its own island at the first spine point of all 29 (wrong ${wrong})`);
ok(seaIslandDefAt(0, 0) === null && seaIslandDefAt(-4000, 3000) === null, 'old city and old coast give no island');
ok(seaIslandDefAt(6200, 4800) === null && seaIslandDefAt(-9500, 16000) === null, 'open new sea gives no island');
// (a bounding circle can reach into the old square: harmless, the animals only use it on 'sea' zone cells with dry ground, see AnimalManager.habitatAt)

// 3 places to stand: dry (>= 1.5 m) and gentle (the 4 m rule of AnimalManager.okCell: height change <= 2.8 m over 4 m)
const standable = (x: number, z: number): boolean => { const h = H(x, z); return h >= 1.5 && Math.abs(H(x + 4, z) - h) <= 2.8 && Math.abs(H(x, z + 4) - h) <= 2.8; };
for (const d of all) {
  let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9;
  for (const pa of d.paths) for (const [x, z, r] of pa) { bx0 = Math.min(bx0, x - r); bx1 = Math.max(bx1, x + r); bz0 = Math.min(bz0, z - r); bz1 = Math.max(bz1, z + r); }
  let land = 0, stand = 0, wall = 0, wallStand = 0;
  for (let z = bz0; z <= bz1; z += 30) for (let x = bx0; x <= bx1; x += 30) {
    if (seaIslandDefAt(x, z)?.id !== d.id) continue;
    const h = H(x, z); if (h < 1.5) continue;
    land++;
    const steep = Math.max(Math.abs(H(x + 4, z) - h), Math.abs(H(x, z + 4) - h)) > 2.8;
    if (steep) { wall++; if (standable(x, z)) wallStand++; } else stand++;
  }
  const tbl = Object.keys(islandTable(d.kind)).length;
  console.log(`  ${d.nameEn.padEnd(10)} ${d.kind.padEnd(8)} land cells ${String(land).padStart(5)}  standable ${String(stand).padStart(5)}  steep ${String(wall).padStart(4)}  species ${tbl}`);
  if (d.kind !== 'rock' && d.kind !== 'coral' && d.kind !== 'dune' || land > 0) ok(stand > 0 && wallStand === 0 && tbl > 0, `${d.nameEn}: animals have ground to stand on (${stand} cells), none on a steep wall, ${tbl} species live here`);
}
console.log(fails === 0 ? 'ALL PASS' : `${fails} FAIL`);
process.exit(fails === 0 ? 0 : 1);
