# CHANGES_ISLANDS_S6_2_BN.md - Real limestone cliff + island animals (30 Nov 2026)

User er kotha: chobir moto realistic pahar; island gulote animal (player eka valo lage na).

## 1. Realistic limestone cliff (src/terrain/TerrainMaterial.ts)
- Shader e notun `LIMESTONE SEA CLIFFS` block: khara dewal (slope > ~55 deg) = cream-shada pathor + lomba komla / mora-rong er daag (vertical streak, noise er x-z kom, height kom) + dhushor dag; jol er kache (0..8 m) kalo / bhija.
- Shudhu old square + old south sea er BAIRE (|x| > 5600, z < -5600, z > 15600). Ager ground er rong hubohu ager moto.
- Upore (plateau) ager moto shobuj / olive (height beshi hole "dry" rong).
- NOT verified: GLSL game e compile / dekha (ei session e three.js + browser nai). Brace / syntax check kora, kintu GPU te dekha hoyni.

## 2. Island animal
- NEW habitat `'island'` (Species.ts): `ISLAND_KIND_HABITAT` = kon island e ki animal:
  flat (city island): deer, rabbit, goat, sheep, cow, buffalo, horse, peacock, boar
  hilly: deer, boar, goat, rabbit, peacock, bear, elephant, sheep
  cliff (rock mountain): goat (shobcheye beshi), sheep, deer, rabbit
  rock stack: goat; dune: rabbit, goat, sheep, deer; coral: rabbit, goat; mangrove: boar, deer, rabbit
  Shikari: leopard + fox (ager hunt table ager moto, 'island' zone jog).
- EDIT SeaIslands.ts: `seaIslandDefAt(x, z)` (kon island er kache, shobcheye kache shore jitbe).
- EDIT AnimalManager.ts (4 jaygay): habitatAt (sea zone e island er dry ground >= 1.5 m = 'island'), okCell (island e world limit 4700 / sea block off; khara dewal e (4 m e > 2.8 m uchu-nicu) kono animal na; island er nijer table), trySpawnGroup (island table).
- Animal ekhon player er kache spawn hoy (ager moto ring): player boat / heli / Suprim e island er kache gele animal dekhbe. Old Island 1..13 o pabe.
- Dolphin / fish ager moto.

## Test
`tsx scripts/island-wildlife-test.ts` ALL PASS: 29 island er table, lookup, shob island e standable ground (shob island e animal er jaygay ache, kono khara dewal e na). Ager test (sea-all-islands, sea-all, sea-south, sea-minimap) ALL PASS. esbuild syntax OK (AnimalManager, Species, TerrainMaterial, SeaIslands).
NOT run: `scripts/animals-test.ts` (three.js lage, ei session e nai), `tsc`, game e dekha.
Tomar machine e: `npx tsc --noEmit`, `npx tsx scripts/animals-test.ts`, tarpor game e Island 26 / 28 e giye dekho.

## Jante hobe
- SeaIslands.ts ekhon S6-1 + S6-2 dui step er cumulative file (S6-1 merge na korle eta-i theek).
- Old square er animal behaviour bodlayni (island code shudhu 'sea' zone e).
- Animal er sonkhya global cap (species cap + maxLand) maney: eki shomoy ek jaygay beshi hobe na.
