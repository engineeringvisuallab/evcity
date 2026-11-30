# Big Water (30 Nov 2026): choura nodi + middle hill lake
- Notun: `src/terrain/BigWater.ts`, `scripts/bigwater-test.ts`. Changed: `src/core/Config.ts` (`terrain.bigWater`), `src/terrain/TerrainGenerator.ts` (hook, sample() er SHESH e), `HANDOFF.md`.
- Switch: `Config.terrain.bigWater.enabled = false` dile ager world hubohu.
- Nodi: jekhane free jayga ache (road, rail, pad, building, farm, engineering area, power line, residential zone theke >= 25 m dure) sekhane nodi choura hoy; bridge/road er kache ager motoi soru, tarpor dhire dhire choura (`taper`). Sea mouth ar waterfall segment bodlay na.
- Hill lake: middle hill (x -400, z -1400) er bhitore road loop er free jayga (~0.6 km2), water level 54 m, depth 14 m, chardike pathor er deyal (70 m). Outline = `HILL_LAKE_POLY`.
- Phol (headless test, `npx tsx scripts/bigwater-test.ts` ALL OK): extra nodi pani ~0.51 km2 + lake 0.60 km2 (ager fresh water ~1.3 km2 -> ~2.4 km2). Road centre point (21411) ar building centre (487) e ground ek cm-o bodlay nai.
- NOT verified: game e dekha hoyni (look, bank, FPS, minimap, gach/ghash pani te porche kina). `npm ci` / `tsc --noEmit` sandbox e chalano jayni (network nei): nijer PC te `npm run build` chalaio. Vegetation / minimap / GIS export notun pani ke ager river er moto dhore (terrain.sample() theke), alada kaj lage na.
- Limit: nodi beshi choura hoy na karon river er onek ongsho road/bridge/building er gaa ghshe. Aro pani chaile road loop soranor onumoti lagbe (alada step).

## Step B1 (bridge data, 30 Nov 2026): `npx tsx scripts/bigwater-bridges.ts`
- Shudhu data, kono road/bridge bodlayni. `TerrainGenerator.bwBlocked` (public) = 'ekhane kichu ache' function, B2 te lagbe. Script `/tmp/bw_bridges.json` e 63 bridge likhe.
- 63 bridge er moddhe 18 ta asol river crossing (baki gulo valley viaduct / sea). Clearance (water theke deck er niche) onekgulo te 0.1-5 m: uchu korar jayga ache.
- Bridge er duidik e free jayga (`freeA/freeB`) prai 0: road er nijer embankment + junction/rail ghenshe ache, tai bridge lomba korle protyek crossing alada kore dekhte hobe.

| id | road | x | z | bridge len m | wet width m | river half width m | deck y | water y | clearance m |
|---|---|---|---|---|---|---|---|---|---|
| 0 | M8 | -543 | 2322 | 128 | 96 | 42.5 | 21.4 | 14.5 | 5 |
| 25 | R4-20 | -107 | 1613 | 80 | 80 | 38.9 | 17.2 | 14.9 | 0.1 |
| 38 | R2-19 | 2417 | -1118 | 64 | 64 | 33.5 | 21.4 | 17 | 2.8 |
| 23 | R6-11 | 1625 | -1280 | 88 | 64 | 32.9 | 21.8 | 17 | 2.8 |
| 51 | R2-70 | 1396 | -1588 | 48 | 48 | 26.8 | 23.3 | 19.1 | 2.7 |
| 10 | J1-N | 1174 | -2138 | 136 | 56 | 26.7 | 31.7 | 19.1 | 10.8 |
| 2 | M8 | -1025 | -2705 | 72 | 48 | 22.6 | 49.2 | 43.5 | 3.6 |
| 50 | R2-68 | 1761 | -1951 | 88 | 40 | 20.1 | 23.5 | 17 | 5 |
| 3 | M8 | 2265 | -2600 | 64 | 40 | 19.6 | 25.7 | 22.2 | 1.9 |
| 16 | J1-S | -699 | 800 | 72 | 40 | 16.7 | 20.8 | 16.9 | 2.6 |
| 27 | R4-23 | 2307 | -3444 | 80 | 32 | 14.3 | 30.2 | 24.7 | 3.8 |
| 18 | J1-W | -1557 | 200 | 112 | 32 | 13.4 | 30.3 | 19.6 | 9 |
| 21 | R6-7 | -2232 | -3296 | 40 | 24 | 13.1 | 21.8 | 18.7 | 1.6 |
| 31 | R4-29 | -2041 | -274 | 64 | 16 | 12 | 25.6 | 19.6 | 4.3 |
| 22 | R6-10 | -3129 | -3852 | 64 | 24 | 10.6 | 37.6 | 27.3 | 8.6 |
| 29 | R4-24 | 3074 | -3076 | 72 | 16 | 10.5 | 124.1 | 122 | 0.6 |
| 4 | M8 | 2961 | -1116 | 88 | 16 | 10.3 | 36.9 | 19 | 17 |
| 43 | R2-55 | 3135 | 358 | 64 | 24 | 10.3 | 88.9 | 86.6 | 0.5 |

## Step B2 (30 Nov 2026): 4 bridge lomba + uchu
- `RoadNetwork.liftBridges()` (notun), `liftedDeckAt()`, `nearLiftedDeck()`; `Config.terrain.bigWater.bridges` (kon bridge, `extend` m duidike, `raise` m uchu); `TerrainGenerator` ei duto ke dake (road ar BigWater plan er moddhe). `bridgeLog` e kon bridge e ki holo likha thake.
- Holo (4 ta, shob ok, kono junction/pad/onno bridge er shathe clash nei): M8 (-543, 2322) 272 m lomba, clearance 11.0 m; R4-20 (-107, 1613) 224 m, 6.1 m; R2-19 (2417, -1118) 208 m, 8.8 m; R6-11 (1625, -1280) 232 m, 8.8 m. Deck +6 m, road ager level e fire ashe 144-288 m er moddhe (grade <= 0.8 x maxGrade).
- BigWater: lifted deck er bhitorer ongsho 'blocked' na, ar oikhane keep = 1 (deck er niche river khoda jay). Deck er 160 m er moddhe margin 8 m, taper 3 (`boostMargin`, `boostTaper`).
- ASOL FOL: extra nodi-r pani matro +0.01 km2 (0.51 -> 0.52). Karon ei 4 crossing e nodi already 70-86 m choura, ar duidik e 40-100 m er moddhei road / building / zone. Margin aro kom korleo (10 m, taper 3, relief 30) shob jaygay mile maximum ~0.67 km2. Matro bridge lomba kore beshi pani pawa jay na.
- NOT verified: bridge er pier / deck mesh notun length e thik ase kina (B3), game e drive / dekha, `tsc --noEmit` (sandbox e network nei). Ring (M8) er mesh/test (ring-structures-check, ring-drive-check) tomar PC te chalao.

## Step B3 (30 Nov 2026): bridge check + fix (`npx tsx scripts/bigwater-lift-test.ts` ALL OK)
- B2 er lift e 3 ta bhul paoa gelo ar fix kora holo (`RoadNetwork.liftBridges`): (1) road er ager slope er upor climb joge grade maxGrade chhariye jachhilo: ekhon climb (`fall`) automatic lomba hoy jotokhon na kono step max(maxGrade, ager step) er beshi hoy (max 700 m, na hole skip). (2) bridge extension road cut / pahar er upor porchilo (ground deck er upore): ekhon cut er age thame (`hNat > ys + raise - 3.5`). (3) M8 ar R4-20 default list theke bad (niche dekho).
- Ekhon lifted: R2-19 (2417, -1118) 64 -> 144 m, clearance 8.8 m, climb 304 m; R6-11 (1625, -1280) 88 -> 136 m, clearance 8.8 m, climb 288 m. Deck +6 m.
- M8 (-543, 2322) lift korle `ring-drive-check` e notun FAIL (step 1.53 m, pavement hanging over lower ground at ring points 102-110): ring er nijer daylight embankment / pier code ache, alada ring step lagbe. R4-20 (-107, 1613) lift korle climb 560 m ring porjonto jay, ring-drive-check 83 -> 86 sample (>0.25 m); oikhane pani-o barenai. Dutoi `Config.terrain.bigWater.bridges` e comment kora ache.
- Check (ager project er shathe same): `road-bridges-check` 10 PASS, `ring-structures-check` ALL PASS, `ring-drive-check` same 2 FAIL as before (83 samples, before-existing), `ring-bridge-mesh-check` same 8 FAIL as before (before-existing), `bigwater-test` ALL OK. Notun test `scripts/bigwater-lift-test.ts`: grade, ground under deck, water under deck, road ground beyond ends, clearance.
- NOT verified: game e dekha (pier / deck look), AI traffic er drive (RoadGraph shudhu ys theke pore, kintu chalano hoyni), tsc.
