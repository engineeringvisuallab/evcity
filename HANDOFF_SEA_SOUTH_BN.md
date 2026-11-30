# HANDOFF_SEA_SOUTH_BN.md - DOKKHIN SAGOR (10 km x 10 km, x -5000..5000) ar tar dwip gula

> CORRECTION (30 Nov, S1b): niche jekhane 20 km x 10 km / x -10000..10000 lekha ache, ota vul chilo. Thik: sagor x -5000..5000, z 5000..15000 (10 x 10 km). Pura game 10 km east-west x 20 km north-south. Dwip gulo SeaIslands.ts LAYOUT diye (scale 0.6) notun jayga e; niche er dwip table e size / position puron (20 km plan).

Update: 30 Nov 2026 (step S1). User order (NAAM DEOA JABE NA, shob dwip er naam "Island 1, 2, 3 ..."): "south side a aro 10 km barano, area hobe 20 km x 10 km, full sea, majhe majhe shabhabik shape er dwip (Island 4, Island 7 ...). Age plan ar terrain."

## 1. Ki bujhechhi (decision)
- Purono 10 km x 10 km world (x -5000..5000, z -5000..5000) JEMON CHILO TEMON thakbe (4000 random point diye check: old square identical).
- Tar dokkhine (+z) notun SAGOR: x -10000..10000 (20 km), z 5000..15000 (10 km). Config.world.southSea = { enabled, x0, x1, z0, z1 }. enabled = false dile ager 10 km world.
- Sagor fully sea. Majhe 13 ta dwip-group (25 ta alada land body), shob shape pure function of (x, z) (SeaIslands.ts), tai chunk / LOD / collider / worker shobai same ground dekhe.
- Land = height > 0.6 m. Sea level 0. Dwip er chare shallow shelf (boat ata beche), tarpor gobhir (deepest -138 m).

## 2. Dwip er list (picture: docs/sea_south_plan.png)
| dwip | kind | ~km2 | peak m | porichoy |
|---|---|---|---|---|
| Island 4 | flat | 13.8 | 7 | boro lambha dwip NE-SW, 3 ta creek |
| Island 2 | hilly | 7.8 | 62 | pahari ridge, bay, headland |
| Island 3 | dune | 8.0 (ring) | 5 | chandrakar balur dwip + lagoon |
| Island 5 | mangrove | 5.8 | 4.5 | chor, creek, mud flat |
| Island 1 | flat | 3.9 | 6 | lambha sru uttor-dokkhin |
| Island 7 | coral | 3.1 | 7 | hook shape NW-SE, narrow neck, chhoto islet (alada) |
| Island 6 | mangrove | ~4 | 4 | gol jongol-dwip, 2 creek |
| Island 12 | flat | 1.9 | 8 | majhe lake (lagoon) |
| Island 8 | mangrove | 1.7 | 2 | 7 ta chhoto chor shoal e |
| Island 9 | coral | 0.9 | 2.6 | bhanga ring + majhe cay, turquoise lagoon |
| Island 11 | dune | 0.6 | 4.5 | chhoto balur spit |
| Island 13 | dune | 0.7 | 3 | 3 ta balur char |
| Island 10 | rock | 0.2 | 38 | 3 ta khara pathor (lighthouse rock) |
(SeaIslands.ts: nameBn / nameEn ase; shape = spine (x, z, radius) polyline + coast noise `wobble`.)

## 3. Ki ki file bodlano / notun (step S1)
NEW  src/terrain/SeaIslands.ts (SEA_ISLANDS, seaIslandsHeight, nearSeaIslands, southSeaFloor)
NEW  scripts/sea-south-check.ts, docs/sea_south_plan.png
EDIT src/core/Config.ts (world.southSea)
EDIT src/terrain/TerrainGenerator.ts (sampleGround -> applySeaIslands; baseHeightAt z>5200 -> southSeaFloor)
EDIT src/world/WorldGrid.ts (isChunkInRange union, insidePlayable, playableOvershoot, PLAY_BOX)
EDIT src/water/HorizonSea.ts (hole = old square + south chunk rectangle)
EDIT src/characters/Player.ts, src/boats/Boat.ts, src/aircraft/Helicopter.ts (invisible wall = playable area, 40 m margin for boat / heli)
EDIT src/world/WorldManager.ts (free camera clamp), src/core/Engine.ts (0-key goto accepts the sea)

## 4. Ki run kora hoyeche (shotti)
- `npx tsc --noEmit` : PASS (0 error)
- `npx tsx scripts/sea-south-check.ts` : ALL PASS (bounds, chunk grid, old square identical, deepest -138 m, 13 group, no island within 500 m of the edge, water flag)
- Purono check: island-link-ground-check 8 PASS, island-bridge-ground-check ALL PASS
- NOT RUN: `npm run build` (vite), browser / game e dekha, phone / Safari, FPS. Game er look ami dekhini - screenshot pathale tar upor bolbo.

## 5. Jante hobe (ekhono baki, SHOB e user er OK er por)
- S2 WATER + CAMERA: sea chunk (800 ta), water depth rong, shelf bright water, HorizonSea hole, fog / far plane, MINIMAP ar full-map ekhon-o 10 km square (Minimap.ts, RasterExport, WorldZones, WorldRegions still square) - dokkhin sagor minimap e nai.
- S3 VEGETATION: dwip e gach / ghas / balu: TreePlacement.ts (HALF line ~820), GrassManager LIMIT, GrassPlacement HALF ekhon old square e limited -> dwip ekhon NYARA (khali).  mangrove, narikel, jhau, kash, coral decor.
- S4 DWIP ER DETAIL: Island 1 lighthouse, Island 2 pahar, Island 7 ghor / jetty, sea stack lighthouse, Island 4 ghat.
- S5 GAME: boat / ship route, port link, zones (WorldZones), mission marker, AI boat, MarineLife depth, SeabedDecor.
- S6 PERFORMANCE: 40 x 40 chunk, phone low preset.
- Notun kono md na: ei file e update.

## 6. Niyom (user er)
Ek ek chhoto step, shesh e PASS / FAIL, kon check run hoyeche ta bola, OK chhara porer step na. Poora project zip + HANDOFF update.

## 7. Step S2 (30 Nov) - minimap done
- Minimap.ts + workers/minimap.worker.ts: south picture `SOUTH_PICTURE()` (1760 x 800 px). Zone layer / roads overlay sagore nei (shudhu terrain + dwip).
- scripts/sea-minimap-check.ts ALL PASS. Camera / water / fog e code change lage ni (3.6 km load radius + fog ager moto).
- Baki: game e dekha (minimap U key, sagor chunk load, water colour, FPS), S3 vegetation, S4 detail, S5 game, S6 performance.
