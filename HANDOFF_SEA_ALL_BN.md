# HANDOFF_SEA_ALL_BN.md - POYRA MAP ER CHARDIKE 5 KM SAGOR (20 km x 30 km)

Update: 30 Nov 2026. Ekhon porjonto: S5-0 (plan), S5-1 (bounds + flat sagor), S5-2 (seabed), S5-3 (dwip + dike) DONE, S5-4 (minimap + deyal + 1500 m) DONE, S6-1 / S6-2 / S6-2b (island) DONE. Porer step: S5-4b (HorizonSea / boat / fish check, game e dekha).

## 1. Ki bujhechi
- Notun total area: x -10000..10000 (20 km), z -10000..20000 (30 km). Notun shob area SAGOR.
- Ager world (x -5000..5000, z -5000..5000) + nodi, road, building, pad, lake, rail JEMON CHILO TEMON. Rule: random 4000 point e full `sample()` ager moto (ek cm-o na).
- Ager dokkhin sagor + tar island (Island 1..13) o pura pore NAO (ager moto, kono change na).
- Notun island naam "Island 29, 30 ..." (age 4..28 ache ... NOTE: SeaIslands.ts e ekhon Island 1..13; "4..28" ta user er hishab, S5-3 e id table dekhe thik korbo).
- Nodi (HANDOFF_RIVER.md), port, offshore, airport sea, bridge, road: chhuye na.

## 2. DHORA PORECHE - ager sagor er size ULTA lekha chilo
- Tomar message e: ager sagor x -10000..10000. Code + HANDOFF_SEA_SOUTH_BN.md correction e: x -5000..5000, z 5000..15000 (`Config.ts:19`).
- Mane ekhon pura game = 10 km (E-W) x 20 km (N-S) (z -5000..15000), 800 chunk.
- Tomar final target (20 x 30 km) same thake, shudhu "notun" ongsho beshi: 600 km2 - 200 km2 = 400 km2 notun sagor. West / east e z 5000..15000 er 5 km kore ar uttor / dokkhin er patti pura notun.

## 3. Hard-coded 10 km / 5000 er list (file : line)
A. Config
- src/core/Config.ts:8 `world.size = 10_000` (SATARKA: ota "land square" er size, ota BODLALE nodi + zone + rail + tree + port shob bodlay jabe. Ota 10_000 ey thakbe).
- Config.ts:19 `southSea {x0 -5000, x1 5000, z0 5000, z1 15000}`
- Config.ts:962 camera `far: 16_000`; lod `distances [380,900,1900,3600]` (Config.ts:850) = load radius 3.6 km (eta ei jonno chunk SONKHYA khelar somoy baray na)
B. World grid / chunk
- src/world/WorldGrid.ts:12-18 (CHUNKS_PER_SIDE, WORLD_HALF), :40-47 isChunkInRange (old square + southSea rect), :54-60 playRects, :80-85 PLAY_BOX
- src/world/ChunkManager.ts:126 isChunkInRange; WorldManager.ts:73 playableOvershoot (camera clamp)
- src/export/RealModel.ts:11,173-176 CHUNKS_PER_SIDE clamp (export, shudhu old square)
C. Terrain
- src/terrain/TerrainGenerator.ts:498 `half = world.size/2`; :536-538 MOUNTAIN RIM (dekho §4, boro risk); :550 `z > 5200` southSeaFloor; :442 `z < 5500` applySeaIslands
- src/terrain/SeaIslands.ts:245, :342 `z < 5500`; :356 smoothstep(5200, 6200, z)
- src/terrain/RiverNetwork.ts:105-106 `GMIN -6700, GN 13400/160`; :112 extent = (size/2 + margin*chunk + 240)*2 (= 12480 m); :180 `limit = size/2 + 400`
- src/terrain/BigWater.ts:56-57 `GRID = 10_400/CELL, GMIN -5200`
D. Water
- src/water/HorizonSea.ts:14-16 `hole = size/2 + ring`, SS rect quads, `far = 40_000` (HorizonSea er hole notun rectangle e bodlate hobe)
- src/water/SeabedDecor.ts:503, 635-636 key `(gx+5000)*20000+(gz+5000)`, CELL = 5 m (gx +-4000 porjonto, notun 30 km e o thik, bodlate lagbe na)
E. Minimap / full map
- src/ui/Minimap.ts:81-82 (SOUTH_PICTURE), :190-198, :285-286 (PLAY_BOX clamp), :298 `fullSpan max 24000`, :569, :589-609 (base + south picture, 2 ta picture). Notun: 3rd / bigger picture lagbe.
- src/workers/minimap.worker.ts (rect painting, kono 10 km nai, request theke ashe)
F. Export (shudhu land square, ami bodlabo na jodi na bolo)
- src/export/RasterExport.ts:41,122,215,254-261; GisWriter.ts:35,39,236; GisExport.ts:17-18; ExportPanel.ts:251,391,395; RealExport.ts:11 (radius >= 5000 = whole map)
G. Player / vehicle limits (WorldGrid theke ashe, tai WorldGrid bodlale thik hobe)
- src/characters/Player.ts:336-337; src/boats/Boat.ts:410; src/aircraft/Helicopter.ts:456; src/core/Engine.ts:112,1748-1749 (0-key goto)
H. World-size (land square) uporer, S5 e bodlabe NA, shob thik thakbe
- src/city/WorldZones.ts:367-368; WorldRegions.ts:27-28; rail/RailNetwork.ts:125-126; vegetation/TreePlacement.ts:820, GrassManager.ts:20, GrassPlacement.ts:22,133; port/PortLayout.ts:129, PortPlan.ts:19; power/PowerWorldAdapter.ts:13,46 (half = 5000)
- Eta shob `Config.world.size` (10000) dhore, ota na bodlale sob ager moto.

## 4. BORO RISK (S5-0 e dhora porlo)
Rim: `TerrainGenerator.baseHeightAt` (line 536-538) uttor / purob / poshchim e MOUNTAIN RIM boshay (square er baire e <= ~460 m pahar). Notun ground er chare 5 km e sagor korte hole eta direct bodlale:
1. ager square er edge er ground bodlay jabe (ek cm-o na rule bhenge jabe),
2. RiverNetwork (extent +-6240 m) baseHeightAt dhore nodi route kore, rim sorale nodi bodlay jete pare.
Plan: baseHeightAt EKDOM bodlabo na. Notun `SeaAll` layer sampleGround e applySeaIslands er por boshbe (weight 0 jekhane ager square + ager southSea rect; baire smooth). Rim er shesh mathay pahar ~700-800 m e dhal hoye sagor e nambe (square edge e pahar achhe, seta bodlano jabe na, tai "pahar-er pa" dhal hoy, cliff na). Seabed: ager southSeaFloor er shathe continuous (border e 600-800 m blend).

## 5. Size niye mot
- 20 x 30 km thik ache. Chunk 40 x 60 = 2400 (+ margin) kintu game e load radius 3.6 km, tai ek shomoy e prai ager soman chunk (~200 near). Chunk map string key (`"cx,cz"`) tai index e limit nai (cx -10..29, cz -10..49 chole; S5-1 e test kora).
- Cost jeta baray: minimap picture memory, HorizonSea hole, seabed noise cost (worker e, per vertex), MarineLife / BigMarine density (nijer radius e kaj kore kina S5-4 e check).
- Alada size dorkar mone hoy na.

## 6. Plan (user er OK er por ek ek kore)
| Step | Kaj | File | Risk |
|---|---|---|---|
| S5-1 | `Config.world.seaAll {enabled, x0 -10000, x1 10000, z0 -10000, z1 20000, blend 700}`; WorldGrid (isChunkInRange, playRects, PLAY_BOX) + HorizonSea hole + Engine goto ai config theke; notun `src/terrain/SeaAll.ts` (flat -80 m + coast blend); enabled=false => ager world hubohu | Config.ts, WorldGrid.ts, HorizonSea.ts, TerrainGenerator.ts, SeaAll.ts (new), scripts/sea-all-test.ts | ager square ground (rim), nodi, chunk count, horizon hole gap |
| S5-2 | seabed noise: shelf, trench, ridge, sandbar, shallow bank (1-5 m), deep -60..-140 | SeaAll.ts | southSeaFloor er shathe border seam; worker cost |
| S5-3 | dwip + dike (barrier island chain, lagoon, rock stack, reef), docs/sea_all_plan.png | SeaIslands.ts (extend) | island ageray island er shathe overlap, z < 5500 guard gulo |
| S5-4 | HorizonSea, water chunk depth, Minimap (notun picture, fullSpan 32000), boat / ship / fish check; GIS / Raster export (land only, user bolle sagor) | Minimap.ts, WaterChunkBuilder, MarineLife | minimap memory, FPS, phone |
| S5-5 | shob headless test, PERFORMANCE_RULES checklist, final HANDOFF + CHANGES | scripts, md | - |

Test plan (S5-1): `npx tsc --noEmit`; `npx tsx scripts/sea-all-test.ts` (enabled=false vs true: 4000 random point full sample() ager square + ager southSea rect identical); ager test: bigwater-test, river-reconnect-test, north-lake-test, road-bridges-check, ring checks, sea-south-check, sea-minimap-check.

## 7. Status
- S5-0: DONE (shudhu poro + plan). User OK dilo: ager sagor x -5000..5000, pahar-er pa ~700 m dhal, export land-only.
- S5-1: DONE, niche §8.
- S5-2: DONE, niche §9.
- S5-3: DONE, niche §10.
- S5-4 (minimap + deyal + height limit, user er notun kotha): DONE, niche §11. Baki: HorizonSea / water chunk / boat / fish check (S5-4b).

## 8. Step S5-1 (30 Nov) - notun bounds + switch + flat sagor
Ki bodlalam:
- NEW src/terrain/SeaAll.ts: `seaAllActive`, `seaAllDistance` (core = ager square + ager southSea rect), `seaAllWeight` (0 core e, 1 `blend` m baire).
- EDIT src/core/Config.ts: `world.seaAll { enabled, x0 -10000, x1 10000, z0 -10000, z1 20000, blend 700, flatFloor -80 }`. enabled = false (ba southSea.enabled = false) => ager world hubohu.
- EDIT src/terrain/TerrainGenerator.ts: `applySeaAll` (sampleGround er shesh e). baseHeightAt BODLAYNI, tai nodi bodlay na. Baire: ager rim / ager sagor er floor dhal hoye -80 m flat sagor. Je nodi square er baire cholto tar jol 25 % er por shukiye jay (test e 0 ta paoa gelo).
- EDIT src/world/WorldGrid.ts: isChunkInRange, playRects (ek ta boro rectangle), PLAY_BOX (ekhon getter, switch e bodlay). Player / Boat / Helicopter / WorldManager / Engine 0-key shob WorldGrid theke, tai alada edit lage ni.
- EDIT src/water/HorizonSea.ts: hole = notun boro rectangle (+ margin ring), 4 ta quad.
- NEW scripts/sea-all-test.ts. EDIT scripts/sea-south-check.ts (shurute seaAll off, karon oi check 10 x 10 km sagor er bounds dekhe).
Test (shotti run):
- `npx tsc --noEmit`: PASS
- `npx tsx scripts/sea-all-test.ts`: ALL PASS (bounds, chunk 44 x 64 = 2816 margin shoho, ager square + ager sagor 7500 random point full sample() switch on/off IDENTICAL max diff 0, 700 m baire flat -80 m + water 0, kono notun cliff na)
- ager test: sea-south-check ALL PASS, sea-minimap-check ALL PASS, bigwater-test, river-reconnect-test, north-lake-test ALL OK, road-bridges-check 10 PASS 0 FAIL, island-link-ground-check 8 PASS, island-bridge-ground-check ALL PASS, sea-airport-test ALL OK, ring-road-check ALL CHECKS PASS
Jante hobe:
- Square er baire pahar er pa onek steep: pahar 640 m porjonto, 700 m e -80 m e namey (gor dhal ~45 deg, kothao 71 deg, ager pahar er nijer dhal). Notun layer cliff baray ni (test). Beshi gentle chaile blend 700 -> 1200 (Config.world.seaAll.blend), S5-1 er por easy.
- Minimap ekhon-o ager 2 picture: notun sagor minimap e nai (S5-4). Ekhon-o HorizonSea ar chunk water shob thik jaygay boshe kina GAME E DEKHA HOYNI.
- Load impact: kom (chunk load radius ager 3.6 km, notun draw call / triangle sagor chunk e ager sagor chunk er moto). Browser e mapa hoyni.
NOT verified: game e dekha (chunk edge, horizon gap, boat / player boundary), FPS, phone, `npm run build`.

## 9. Step S5-2 (30 Nov) - seabed (sagorer talar upor)
Ki bodlalam:
- EDIT src/terrain/SeaAll.ts: `seabedHeight(noise, x, z)` + `seaAllTarget`. Layer: regional gobhirota (28..130 m) + slow undulation, ridge (uchu, ~40 m), trench (naala, 45 m gobhir), shelf (flat 8..20 m, patch), shallow bank (1.5..5 m, shelf er bhitore), sandbar (lomba soru, gap shoho, max 20 m uchu). Floor sob shomoy -1.5 .. -140 m (kono land na, dwip S5-3 e).
- EDIT src/core/Config.ts: `seaAll.seabed` (true = notun talar, false = S5-1 er flat -80 m).
- EDIT src/terrain/TerrainGenerator.ts: applySeaAll ekhon seaAllTarget dhore (pure function of x, z, seed: chunk / LOD / collider / worker same).
- EDIT scripts/sea-all-test.ts (seabed check jog).
Pura 20 x 30 km (core er baire) e 100 m grid: gobhirota <5 m 4.4 %, <15 m 13.1 %, <30 m 21.6 %, <60 m 28.1 %, <100 m 17.8 %, >=100 m 15.0 %; floor -140..-2.2 m; depth vs x r = 0.00, vs z r = -0.11 (ek slope na); 36456 point er moddhe 22 ta 31 deg er beshi steep (shelf break / trench dhar).
Test (shotti run): tsc PASS. sea-all-test ALL PASS (ager square + ager sagor 7500 point identical, seabed range / bands / no single slope / no cliff, seabed=false flat). Ager test: sea-south-check ALL PASS (39), bigwater-test, river-reconnect-test, north-lake-test ALL OK, road-bridges-check 10 PASS 0 FAIL, island-bridge-ground-check ALL PASS, sea-airport-test ALL OK, ring-road-check ALL CHECKS PASS.
Jante hobe: Core er shimana e (700 m blend) ager floor theke notun talar e nambe. Ekhon-o game e dekha hoyni (jol er rong depth onujayi, boat shallow e atke jay kina), tai S5-4. Per-vertex noise cost: ~15 noise call, shudhu core er baire chunk e (core e 0 cost); FPS mapa hoyni.
NOT verified: game e dekha, FPS, phone, `npm run build`.

## 10. Step S5-3 (30 Nov) - notun sagor er dwip (Island 14 .. 25)
Ki bodlalam:
- NEW src/terrain/SeaAllIslands.ts: 12 ta notun IslandDef (final coordinate, LAYOUT scale na). Id / naam: Island 14 .. 25 (ager Island 1..13 er por theke, kono real naam na; user er message e "29, 30" chilo, kintu code e ager 13 ta, tai 14 theke dhorlam - bodlate chaile shudhu nameEn / nameBn).
- EDIT src/terrain/SeaIslands.ts: `prepareIslands(defs, seedShift)` (ager PREPARED hubohu ager moto, seedShift 0), notun `SEA_ALL_ISLANDS`, `nearSeaAllIslands`, `seaAllIslandsHeight`, `seaAllIslandIdsAt` (test helper). Ager `z < 5500` guard + ager 13 dwip er kono line bodlayni.
- EDIT src/terrain/TerrainGenerator.ts: `applySeaAllIslands` (sampleGround e applySeaAll er PORE). Switch: `Config.world.seaAll.islands` (true), false => S5-2 er sagor.
- EDIT src/core/Config.ts: `seaAll.islands`.
- NEW scripts/sea-all-islands-test.ts; EDIT scripts/sea-all-test.ts (shurute islands off, ota shudhu bare seabed er test); NEW docs/sea_all_plan.png (shotti function theke ankha, ager map er jaygay "OLD MAP" likha).
| Island | Dhoron | Kothay | Land |
|---|---|---|---|
| 14 | boro pahari dwip (peak 121 m) | uttor | 9.3 km2 |
| 15 | barrier island chain, 5 ta bar + inlet + lagoon | uttor-purob | 2.8 km2 |
| 16 | rock stack (4-5 ta, 42 m) | purob | 0.3 km2 |
| 17 | shallow reef ring (1.4 m niche) + 3 coral islet | purob | 0.5 km2 |
| 18 | shamoton dwip + creek | dokkhin-purob | 2.9 km2 |
| 19 | barrier island chain (5 bar) + lagoon | poshchim | 3.3 km2 |
| 20 | lomba lens dwip + lake | poshchim | 4.8 km2 |
| 21 | boro pahari dwip (peak 96 m) | dokkhin | 9.1 km2 |
| 22 | mangrove dwip + creek + mud flat | dokkhin-poshchim kone | 3.1 km2 |
| 23 | baluchor spit | dokkhin | 0.9 km2 |
| 24 | char (sand bank) 5 ta | dokkhin | 0.6 km2 |
| 25 | chhoto pahari dwip (peak 48 m) | uttor-poshchim | 2.2 km2 |
Test (shotti run, ei session e): `npx tsc --noEmit` PASS; `npm run build` built; sea-all-islands-test ALL PASS (12 island, naam, core theke min 1050 m = blend e kono island na, 2 ta dwip er cell shared na, map edge theke >= 300 m, ager dwip gulo ager sagor e, ager square + ager south sea + 700 m blend e 13000 random point full sample() islands on / off IDENTICAL, chain 5 / 5 bar, steepest 63 deg, pure function); sea-all-test ALL PASS; sea-south-check ALL PASS; sea-minimap-check ALL PASS; bigwater-test, river-reconnect-test, north-lake-test ALL OK; road-bridges-check 10 PASS 0 FAIL; island-bridge-ground-check ALL PASS; sea-airport-test ALL OK.
Jante hobe: 63 deg slope shudhu rock stack e. Shob dwip er jonno game e dekha HOYNI (shore rong, gach / ghas, boat shallow e atke jay kina, FPS, phone). Dwip e gach / ghas / bonno jibon / lighthouse ekhon-o nai (alada step lagbe). Minimap e notun dwip nai (S5-4). Notun dwip er upor vegetation: kono vegetation layer notun sagor e bosay ni.
NOT verified: game e dekha, FPS, phone, minimap.

## 11. Step S5-4 (30 Nov) - minimap + puro map er DEYAL + 1500 m height limit
User bollo: "mini map change koro" + "full area er akta berier thakbe, baire kisu jete parbe na, kono kisui na, hight er o same, 1500 m er upore jawa jabe na".
Ki bodlalam:
- NEW src/world/MapLimit.ts: `enforceMapLimit(body, originX, originZ, margin = 40)` + `maxAltitude()`. Body ke map er bhitore + 1500 m er niche fire ane; shudhu BAIRE jawa velocity kate (deyal er gaye slide, bounce na).
- EDIT src/core/Config.ts: `world.maxAltitude = 1500`. Deyal = `world.seaAll` bounds (x -10000..10000, z -10000..20000), 40 m bhitore.
- EDIT Helicopter.ts + Boat.ts: ager nijer deyal block e `enforceMapLimit` (heli e 1500 m ceiling o). Vehicle.ts: gari (fixedUpdate er shesh + Suprim flight/amphibious step er shesh) e deyal + ceiling (ager gari te kono deyal chilo na). WorldManager.ts: free camera 1500 m er niche. Player.ts ager moto (insidePlayable, bhitore thake). Ager deyal e shob kichu "bhitore" tai AI / fish / ship bairer dike jay na.
- Minimap: src/workers/minimap.worker.ts (`id` echo), src/ui/Minimap.ts: 3rd picture = puro 20 x 30 km (40 m / pixel, 550 x 800 px, worker e sobar SHESHE, ager 2 picture age dekhay), U (full map) e deyal er outline (komla laal rekha), zoom out 32000 m porjonto. Roads ager base picture e (old square) jemon chilo temon.
- NEW scripts/map-limit-test.ts; EDIT scripts/sea-minimap-check.ts (whole-map picture check).
Test (shotti run): tsc PASS; npm run build built; map-limit-test ALL PASS (shob edge + kone + onek dure, floating origin, 1500 m ceiling, bhitorer dike speed thake); sea-minimap-check ALL PASS (whole picture 550 x 800 in 1.4 s headless, Island 14 / 21 sobuj, notun sagor nil); sea-all-islands-test, sea-all-test, sea-south-check ALL PASS.
Jante hobe: deyal invisible (dekha jay na; minimap e laal rekha). Gari / heli / boat deyal e thekle slow hoye slide kore. Free camera 1500 m uporer jete pare na. NOT verified: game e dekha (heli / Suprim / boat deyal e thekano), minimap game e, FPS / phone.

## 12. Step S6-1 (30 Nov) - island upgrade
Details: CHANGES_ISLANDS_S6_1_BN.md. Island 14..29 (16 ta), notun kind `'cliff'` (SeaIslands.ts), 3 city island (18, 20, 26), 4 rock mountain (17, 27, 28, 29), reef ring (Island 17) BAD. Porer step: cliff rong (limestone tint), city island er upor vegetation / land use, pore bridge.

## 13. Step S6-2 (30 Nov) - limestone cliff rong + island animal
Details: CHANGES_ISLANDS_S6_2_BN.md. TerrainMaterial.ts e limestone, Species.ts e 'island' habitat + ISLAND_KIND_HABITAT, AnimalManager.ts e island support, SeaIslands.ts e seaIslandDefAt. NOT verified game e (GLSL + AnimalManager three.js ei session e chole ni). Porer step: city island e gach / ghas, pakhi, pore bridge.

## 14. Step S6-2b (30 Nov) - island boro kora + cliff island er top hata-chola-joggo
Details: CHANGES_ISLANDS_S6_2B_BN.md. Land km2 (ager -> notun): 17: 2.4 -> 6.1, 27: 1.3 -> 5.0, 28: 1.3 -> 6.0, 29: 1.2 -> 3.9, 25: 2.1 -> 4.8, 22: 3.1 (boro hoy ni, 450 m dokkhin e shorano). Cliff top: ridged noise bad, soft fbm + 2 ta smooth pahari, lip noise inland e fade; shader e rock shudhu steep (> ~45 deg) rock mountain e. docs/sea_all_plan.png notun. Porer step: city island e gach / ghas, pakhi, pore bridge. NOT verified: GLSL game e, FPS, phone, `sea-airport-test` (three.js ei session e nai).
