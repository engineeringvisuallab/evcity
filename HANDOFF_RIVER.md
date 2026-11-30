# HANDOFF_RIVER.md - NODI (river) susomo kora, pahari jhorna theke sea porjonto

Update: 30 Nov 2026. Project: evcity.zip. Niyom: ek ek choto step, protibar changed file zip, user ke dekhano, game nosto kora jabe na (ager road / bridge / building / pad e ek cm-o na).

## 1. User er order (shob)
- Game er nodi gulo size susomo na: kothao 50 m, kothao 100 m, kothao 10 m hobe na. Width ek smooth curve hobe (jhorna soru, tarpor dhire dhire choura, tarpor sea porjonto ek-i).
- Pani nodi te susomo vabe pahari jhorna theke boye sea te giye porbe (flat dhap + hotath drop thakbe na).
- North side er dike uchu hobe; tai onno je object (road, bridge ...) lagbe segulao uchu korte hobe, road sundor kore uchu kore.
- North pahar er bhitore water lake thakbe.
- Ja korle valo hoy seta kora, game jeno nosto na hoy. Choto choto step, protibar changed file.

## 2. Main nodi (R1 e measure kora, `docs/river_r1.json`)
- Sobcheye lomba nodi: 11 010 m, source (3863, -4220) pani 55.4 m, mouth (-582, 2868) pani 0 m. `RiverReconnect.mainPath()` eta ber kore (longest chain of `RiverNetwork.segments`).
- Pani level ager: 25 m e 1.4 km flat, 17 m e 3.5 km flat, 14.9 m e 3.3 km flat, 14.5 m, tarpor shesh 250 m e 14 m drop. Half width 11 -> 20 -> 35 -> 38 -> 63 -> 43 (BigWater x4.5 + STP reach x1.5 er bump), wet width 20..160 m, mouth e 440 m.
- Tributary 6 ta (joins at d 2184, 2360, 1602, 2508, 1832, -323 e).
- R1b (`docs/river_r1b.json`): nodir pashe natural jomi (baseHeightAt, nodi chhara) 15..35 m, tai 55 m theke 0 m ek-i slope (5 m/km) KAJ KORBE NA (15-25 m dike lagto). Thik profile = natural jomi onushare smooth monotone dhal: 54 m -> 0 m, ~0.4 m/km shesh reach e, beshirbhag jayga e ager cheye 2-6 m niche. Dike lagbe shudhu: d 0.4-0.5 km (4-5 m), 0.9 km (4 m), 1.3 km (2 m), 1.8 km (3.6 m, (2310, -3445)), 4.1-4.2 km (1.2 m, (1600, -1400)), 6.1 km (2.7 m, (2082, -405)).
- Wanted width: half width 6 m (wet 12) -> 35 m (wet 70) shurur 6 km e, tarpor ek-i 35 m. Middle reach er ager size 68 m ei, tai standard.

## 3. Step list
| step | ki | status |
|---|---|---|
| R1 | Data only: main nodi, notun profile, dike / cut, kache road (`scripts/river-r1.ts`, `river-r1b.ts`) | DONE |
| R2a | Bhanga jayga er karon (`scripts/river-r2a.ts`, `docs/river_r2a.json`) | DONE |
| R2b | `RiverReconnect`: pad er niche chapa nodi abar kata (late layer) | DONE |
| R2c | R2-64 road er embankment (d ~4071-4160, ~90 m) nodi ke dam er moto atkay: road bridge / culvert (road bodlano lagbe, user er onumoti) | TODO |
| R3 | North pahar e water lake (BigWater hill lake er moto, free outline, rock wall) | DONE (pahar (-1000, -3540) dhorechi, user confirm korbe) |
| R4 | Smooth width curve (12 -> 70 m) main nodi te, BigWater ar STP reach er bump bad (main nodi lock) | TODO |
| R5 | Even pani level (R1b profile) + north dike + dike er upor jayga e road / bridge uchu | TODO |
| R6 | Last check: headless tests, road-bridges-check, ring checks, user er game e dekha | TODO |

## 4. R2b (done): `src/terrain/RiverReconnect.ts`
- Bug: main nodi 4 jayga e BURIED, karon pad (airport, farm, ...) nodi kata hoyar PORE apply hoy ar channel bhore dey. Stretch (nodi te dur): 563-1781 m (airport pad, 1075 m e pani 24.7, jomi 34.9), 2987-3482 m (farm), 4011-4242 m (R2-64 embankment, dekho R2c), 4952-5373 m (farm). Total 2366 m of 11 010 m.
- Fix: late layer, `TerrainGenerator.sample()` e BigWater er thik age. Same channel (water level, depth, half width RiverNetwork er) pad er moddhye kate, duidik e gorge wall (slope 0.5 = 1:2) pad level porjonto. Road / junction pad er upor kaj kore na (BigWater er moto `roads.maskAt`), tobe lifted bridge deck er niche nodi kata jay (`liftedDeckAt`).
- Switch: `Config.terrain.river.reconnect.enabled = false` dile ager world hubohu. Dhon: `buriedBy` 1.5, `margin` 60, `wall` 0.5, `maxWall` 90, `minWaterLevel` 1.5.
- Test: `npx tsx scripts/river-reconnect-test.ts` ALL OK: 4 stretch, road centre point 0 of 21411 change (13 ta lifted deck er niche, allowed), building 0 of 487, main nodi centre 613 point e dry 6 (ager ~118), 6 tai R2-64 embankment (road er jomi). Ager test: `bigwater-test` ALL OK, `bigwater-lift-test` ALL OK, `tsc --noEmit` ok.
- NOT verified: game e dekha (gorge look, farm / airport er kinare, gach ghash gorge e porche kina, FPS, minimap), `road-bridges-check`, ring checks (R2b er por chalano hoyni; ager same fail gulo thakar kotha: ring-drive-check 2, ring-bridge-mesh-check 8). Nijer PC te `npm run build` chalaio.

## 5. R3 (done): north pahar lake
- Pahar: uttorer ekla pahar, peak (-1000, -3540) 348 m (`scripts/north-hill-scan.ts`; onno option: (3800, -3600) 419 m nodir source er kache, user ke confirm korte bola hoyeche, na bolle eta thakbe). Middle hill (-400, -1300) e lake ager theke ache.
- Lake: `NORTH_LAKE_POLY` (24 vertex, `BigWater.ts`, `scripts/north-lake-poly.ts` diye bana: star shape, protyek edge e 100 m e kono existing jinish nai (wall 70 + 30 margin), rim natural jomi water er >= 25 m upore: pahar er BHITORE lake, dam na). Water level 170 m, bowl 14 m, rock wall 70 m (`Config.terrain.bigWater.northLake`), area 0.14 km2. Pahar er matha (348 m) 170 m porjonto kata.
- Kaj: `BigWater.applyHill` ekhon polygon + config parameter nei, middle hill ar north hill dutoi eta diye. Late layer, road / junction pad er upor kaj kore na (`keep`).
- Switch: `Config.terrain.bigWater.northLake.enabled = false` dile north lake nai (ager world).
- Test: `npx tsx scripts/north-lake-test.ts` ALL OK (lake 0.14 km2, 345/345 lake point wet, kono existing jinish er ground bodlay nai (1260 grid point er moddhe 670 change, 0 blocked)). `bigwater-test` ALL OK (road 0/21411, building 0/487), `river-reconnect-test` ALL OK, `tsc --noEmit` ok.
- NOT verified: game e dekha (lake look, rock wall, gach ghash pani te porche kina, FPS, minimap), lake er bhitore bondhu / animal / bird, boat lake e namano jay kina.

## 6. R4 / R5 plan
- R4: main nodi segments er width (`hwA`, `hwB`) ek curve: 6 m theke 35 m, 6 km e linear, tarpor 35. `RiverSegment` e `uniform` flag, `BigWater.plan` e lockedSeg e shamil (main nodi widen korbe na), STP reach (user er 2026-11-25 bank line) er sathe conflict: oi jayga e x = -400 west bank + diagonal east bank user er nijer line, tai oi 270 m alada kore dekhbo / user ke jiggesh korbo. Base level (`RiverNetwork` constructor, `moveStpReach` er moto) bodlale road / rail notun kore plan hoy (precedent: `moveHkRiver`), tai ring / road checks lagbe, ba late layer e (R2b er moto) kora (road er niche kichu nore na).
- R5: pani level `docs/river_r1b.json` `wsNew2`; dike jayga list upore; dike er upor road / bridge thakle `RoadNetwork.liftBridges` er moto lift.

## 7. File list (R2b)
R3 changed: `src/terrain/BigWater.ts` (NORTH_LAKE_POLY, applyHill parameter), `src/core/Config.ts` (`terrain.bigWater.northLake`); notun `scripts/north-lake-poly.ts`, `scripts/north-lake-test.ts`.
R2b: Notun: `src/terrain/RiverReconnect.ts`, `scripts/river-reconnect-test.ts`, `scripts/river-r1.ts`, `scripts/river-r1b.ts`, `scripts/river-r2a.ts`, `scripts/north-hill-scan.ts`, `docs/river_r1.json`, `docs/river_r1b.json`, `docs/river_r2a.json`, `HANDOFF_RIVER.md`, `CHANGES_RIVER_BN.md`. Changed: `src/core/Config.ts` (`terrain.river.reconnect`), `src/terrain/TerrainGenerator.ts` (import, field, plan call, sample() hook).
