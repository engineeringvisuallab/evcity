# HANDOFF_RIVER.md - NODI (river) susomo kora, pahari jhorna theke sea porjonto

Update: 30 Nov 2026. Project: evcity.zip. Niyom: ek ek choto step, protibar changed file zip, user ke dekhano, game nosto kora jabe na (ager road / bridge / building / pad e ek cm-o na).

> **UPDATE 20 Dec 2026: NOTUN RIVER PLAN (section 8) ager R4 / R5 (12 -> 70 m width, dike plan) er jayga nibe. Dekho `docs/river_plan_airport.png`.** Ager section gulo (R1, R2b, R3) data / history hishebe thakbe.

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


## 8. NOTUN RIVER PLAN v2 (20 Dec 2026, user er notun order, ager R4 / R5 bad)

### 8.1 User er order
- River jevabe ashe (pahari jhorna theke sea porjonto) width **barbe: 100 m theke 500 m porjonto**. Smooth curve, kothao choto-boro hobe na.
- Jaygar bhedel, onno jinish (road, bridge, rail, building, pad ...) **sob ignore**.
- Old airport er jayga (pad) theke nodi soriye dibe, **old airport er samner (dokkhin-purbo) pahar er jhorna** theke nodi niye jabe. User image e (`docs/river_plan_airport.png` er ager version) lal dag diye airport pad er nodi mukhte bolechhe, ar dokkhin-purbo pahar ta gol kore dekhiyechhe.
- Image: `docs/river_plan_airport.png`.

### 8.2 Ager obostha (scan scripts: `scripts/river-plan-scan.ts`, `river-plan-scan2.ts`, `river-plan-chain2.ts`, `river-plan-chain3.ts`, `river-plan-dump.ts`)
- Old airport `AIRPORT_POS` (2500, -4000), runway 1400 m west-east, pad flat 35 m, `airportKeepout` ~x 1720..3280, z -4130..-3550.
- Main nodi (11 010 m) source (3863,-4220) ws 55.4, jay airport pad er upor diye (3000,-3885) -> (2524,-3715) -> (2231,-3332) -> (2241,-3084) -> join (2360,-2863) (main d 2463). `RiverReconnect` R2b oi pad er niche channel abar kate.
- **Dokkhin-purbo pahar e ager theke ekta puro nodi ache (RiverNetwork segment 13 theke 9603 m, sea porjonto):** source (3240,-2934) ws 228 m, ground 225; (3160,-3003) ws 188; (3080,-3075) ws 126; **(3000,-3137) 2 waterfall step**, ws 43; pool / flat (2920,-3173) ws 24.4 (400 m e 204 m drop); tarpor (2600,-3013) -> (2360,-2863) (d 1056, ws 22.2) -> ager valley ei shesh porjonto (ws 17 -> 14.9 -> 14.5 -> 0), mouth (-582,2868). Half width 10.5 theke 43 m.
- Airport pad theke ei nodi **min 387 m dure** (prothom 3 km te).
- Ar duto choto pahari nala (3943,-3143)->(3640,-2862) pond 139 m, (3560,-2823)->(3320,-2876) pond 189 m: alada pond e shesh, notun plan e chhui na.

### 8.3 Notun plan (simple)
1. **Ager prothom reach bhore dewa**: main nodi source (3863,-4220) theke join (2360,-2863) porjonto 2.46 km (airport pad er upor diye). Jomi natural level e. `RiverReconnect` e oi stretch (563..1781 m) bad (`reconnect` er `skip` / alada range).
2. **Notun main nodi = segment 13 chain** (9603 m): source = ei jhorna (3240,-2934), cascade (2 ta step ager theke ache) pool (2920,-3173) porjonto, tarpor join (2360,-2863) diye ager valley, sea porjonto (-582,2868). Ager main nodi er je ongsho join er niche (d 2463 theke mouth), shey ongsho ar segment 13 er niche ongsho ekoi nodi; duto mile gele ek nodi hishebe (main) lock koro.
3. **Width**: jhorna cascade (d 0..400 m) choto nala (half width 5..10 m, ager moto). Pool (d ~400 m) theke wet width **100 m**, tarpor smooth curve diye mouth e **500 m**: W(d) = 100 + 400 * smoothstep((d - 400) / 9200), half width 50 -> 250 m.
4. **Gobhirota**: ~3 m (100 m) -> ~8 m (500 m), mouth e sea level er sathe mile.
5. **Pani level**: natural jomi - gobhirota er running minimum, monotone, smooth; mouth 0. Ager flat 24.4 / 17 / 14.9 dhap ar hotath drop bad. Pool ws ~24.4 theke shuru.
6. **Config**: `Config.terrain.bigWater.river.maxHalfWidth` 170 -> 260+, `bank` 22 -> 40..90 (width er sathe), `relief`/`taper` (taper 1.0 enough, half width 200 m / 9 km). Main nodi (segment 13 + join er niche) `lockedSeg` e, jeno BigWater nijer moto widen na kore.

### 8.4 Ja bhange (user ignore bolechhe, tobe janano hocche)
- 500 m chowra nodi je road, bridge, rail, building er upor diye jay segulo kete jabe / pani er niche jabe. `road-bridges-check`, ring checks, `river-reconnect-test` fail korte pare (ager baseline nibe na).
- Ghat 3 ta (`FishTrade.ts` `LANDING_DEFS`: south-river (103,1007), old-river (503,410), village-river (2834,-1072)) notun bank e sarate hobe. Boat path, minimap, fish landing / van road update.
- Ager prothom reach er upor jodi bridge / road thake (airport er dokkhin) setao ignore.
- `HANDOFF_RIVER.md` section 3 er R4 / R5 ar section 6 er plan eta diye bodle gelo.

### 8.5 Notun step list
| step | ki | status |
|---|---|---|
| N0 | User confirm: jhorna = (3240,-2934) er dokkhin-purbo pahar, airport pad er nodi bhore dewa | WAITING (image dekhiye) |
| N1 | Data only: notun centreline (segment 13 chain), W(d), ws profile, cut / fill JSON (`scripts/river-n1.ts`, `docs/river_n1.json`), image | TODO |
| N2 | Ager prothom reach bhore dewa; `RiverReconnect` airport stretch bad | TODO |
| N3 | Widen 100 -> 500 m (`BigWater` limit, bank, depth) + pani level | TODO |
| N4 | Ghat, boat path, minimap, fish landing sarano | TODO |
| N5 | Test: `tsc`, `bigwater-test`, `river-reconnect-test` (notun baseline), game e dekha | TODO |

### 8.6 Notun file (eta session e, game code e kichu bodlay nai)
`scripts/river-plan-scan.ts`, `river-plan-scan2.ts`, `river-plan-chain2.ts`, `river-plan-chain3.ts`, `river-plan-dump.ts` (data only, `npx tsx ...`), `docs/river_plan_airport.png`.


## 9. RIVER x2 + RIVERSIDE PROMENADE (20 Dec 2026, user: "ai river k 2-2.5 gun korar moto jaiga ase kono kisu distub na kore. r river er pase diye j road gese seta k river paser road with river er pase walking area park soho banale kono problem hobe na")

### 9.1 Step X2 (DONE): river 2.25x jekhane jayga ache
- `BigWater.plan` step 3: ager hishab (factor 4.5, add 15, max 170, relief 20) thake; tar upor `Config.terrain.bigWater.river.x2` (`mult` 2.25, `factor` 14, `add` 40, `maxHalfWidth` 420, `relief` 45) diye notun half width = min(notun limit, 2.25 x ager half width). Clearance (road / bridge / building / rail / pad theke `bankMargin` 25 m) NOT change: pinched jayga (bridge, road, building) ager motoi.
- Switch: `Config.terrain.bigWater.river.x2.enabled = false` dile ager width.
- Phol (`npx tsx scripts/river-x2-scan.ts`, `river-x2-ratio.ts`): extra pani 0.52 -> 0.86 km2; median wet width 102 -> 118 m, p90 145 -> 272 m, max 228 -> 314 m. Widened part length: 1.5 km e 2-2.4x, 1.2 km e 1.5-2x, 1.35 km e 1.05-1.5x, baki ~4 km e same (road / building / planned road keep-clear er karone pinched).
- Test: `bigwater-test` ALL OK (road centre 0 of 22587, building 0 of 487), `river-reconnect-test` ALL OK, `tsc --noEmit` ok, 3 ta nodi ghat (south-river, old-river, village-river) bank dry + water point wet.
- NOT verified: game e dekha (look, gach / ghash pani te porche kina, FPS, minimap, boat).
- Aro choura korte hole: pinched jayga te `bankMargin` (25) ba planned road keep-clear (`planBigWater`, cls 6: 50, 4: 42, 2: 34 m) komate hobe: tahole road / building er kache pani ashbe, user er onumoti lagbe.

### 9.2 Riverside road scan (`npx tsx scripts/river-road-scan.ts`, data only)
River er pashe (water edge theke 15..130 m) cholche emon road stretch >= 150 m: 34 ta. Prokrito "pashe pashe" cholche (dmin 40-100 m, mean 73-115 m): R2-74 (2147 m, (-363,-2617) -> (1119,-2208)), R2-19 (1198 m (623,-42) -> (1722,-308) ar 1158 m (1813,-358) -> (2484,-1257)), R2-64 (902 m), R2-33 (773 m), R2-14 (606 m), R2-69 (559 m), R2-32 (525 m), R2-13, R2-58. Baki gulo (dmin 8) river par hoyar bridge approach (M8, J1-*, R4-20, R6-11 ...): oigulo te promenade hobe na.

### 9.3 Step P (promenade, TODO, user er onumoti: "kono problem hobe na" -> NA, problem nai)
- Jayga: road ar pani er majhe ager theke ~ 40-100 m free strip ache (road keep-clear + bankMargin 25), tai promenade er jonno alada jayga lagbe na; road / bridge / building ek cm-o nore na.
- Design (photo er moto): road kerb -> 2 m verge + lamp line -> 4-5 m walking path (paving) -> 3-6 m park strip (existing game er real tree / grass, new kind na) -> railing / low wall -> pani. Bench, lamp, bin, ramp / steps pani porjonto (ghat).
- Plan: P1 data (stretch list, strip width, level: road level theke pani + 1 m porjonto smooth dhal, `scripts/river-promenade-scan.ts`), P2 terrain grade (late layer, road er upor kaj kore na), P3 path + railing + lamp mesh, P4 trees / bench, P5 test (tsc, bigwater-test, 0 road / building change).
- Prothome R2-74 (sobcheye lomba) diye test, tarpor baki stretch.

### 9.4 X2 fix (20 Dec 2026, user: "kono change to dekhteci na")
- Karon: shahor er (screenshot area x -1600..1700, z -900..1300) 4.3 km nodi er 3.5 km te flat residential zone (`residentialFlat.weightAt > 0.02`) bank er pasheई 265 m choura blocker chilo, tai ager BigWater o ekhane kichu choura kore ni, x2 o na.
- Fix: `Config.terrain.bigWater.river.x2.residential = true`: `TerrainGenerator.planBigWater` er blocked() e zone ke blocker dhorena; asol building, road, planned street, power line ar PLOT PAD (+20 m) ei blocker. `residential = false` dile ager moto.
- Phol: extra pani 0.86 -> 1.34 km2 (original 0.52 theke). Screenshot area: 20 part choura, median 1.48x, p90 3.9x (original width er tulonay). Test: bigwater-test ALL OK (road 0/22587, building 0/487), river-reconnect-test ALL OK, tsc ok, 3 ghat ok.
- Ekhono pinched: free land (nodi bank theke nearest building / road porjonto) median 54 m, p10 31 m; bankMargin 25 m bad dile 2.25x er jonno ~72 m lage. Aro choura korte hole bankMargin komate hobe (user er onumoti).

### 9.5 River to the yellow line + building clear + park lawn (20 Dec 2026, user screenshot, camera X 118 Z 669, nodi W->E)
- Config: `terrain.bigWater.river.x2` e notun: `reach {x0 -1200, x1 1800, z0 -600, z1 1150}`, `ignoreFillBuildings`, `tightPlanned`, `residential`, `park {enabled, width 40}`.
- Building clear: `scripts/river-clear-buildings.ts` (npx tsx) nodi (reach box e fill buildings ignore kore) plan kore, notun pani + park (40 m) e porle fill / residential / roadside building (hand-placed ar plot institution NOY) `src/buildings/RiverRemoved.ts` e likhe. `PlacementsFill.ts`, `PlacementsResidential.ts` oi list filter kore. Nodi / park bodlale script abar chalate hobe (2 bar, stable howa porjonto). 69 ta building remove (townhouse 11, shop-house 11, apartment 11, house-brick 7, shop-row 5, apt-slim 3, house-tin 2, villa 1, office-tower 1, mosque 1 (fill model)).
- Planned (build hoy ni) centreline / housing street / power tower / pole er keep-clear reach e shudhu "road-centre theke pani 42/36/32 m (6/4/2 lane), tower 33, pole 28" (`tightPlanned`); built road, bridge, rail, hand-placed + plot building, plot pad ager motoi full margin.
- Park: `BigWater.parkAt` + `CityGreen.at` -> nodir pashe 40 m lawn (terrain shader er lawn tint, existing grass). Path, railing, lamp, bench NOT yet (Step P3 / P4).
- Phol: extra pani 1.42 km2 (original 0.52); reach e nodi 3.56 km, tar 1.72 km ekhono ager width (railway / built road / hand building). Mean half width 32 -> 45 m.
- Test: bigwater-test ALL OK (road 0/22587, building 0/474), river-reconnect-test ALL OK, tsc ok, 3 ghat ok. NOT verified: game e dekha.
- 6 lane road extension (M8 porjonto): NOT done, kon line / kothay theke shuru bujha jay ni (screenshot theke). Need: road er start (existing road shesh) er X, Z.

### 9.6 Fix: "kono change dekhteci na" (21 Dec 2026, user OK: margin komano)
- Dekha jay ni karon: (1) park lawn er rong shahor er lawn er motoi (kono parthokko na), (2) nodi aro choura hoy ni: 25 m margin + power tower / planned road / railway keep-clear.
- Ekhon: `x2.reachMargin 12` (road / building / rail theke pani min 12 m, ager 25), `x2.railKeep 30` (rail line theke, ager 50), planned road / housing street / tower / pole er "road-centre theke pani" gap `TerrainGenerator.planBigWater` e (6 lane 50 m, 4 lane 44, 2 lane 40, A 40, C 34, L 30, housing 34, tower 16, pole 12). Power tower gulo nodir pashe chhilo, oitai sobcheye boro limiter chhilo.
- Park (shader): `BigWater.parkCode` -> aCity 1..3: 1..2 lawn (ujjol shobuj), 2..3 promenade paving (hal-ka dhusor, nodi theke 4..14 m), lawn 40 m porjonto. `TerrainMaterial.ts` e "RIVER PARK" block. Vertex 5 m jaal, tai path 10 m choura (path er sharp edge hoy na); asol path mesh / railing / lamp / bench = Step P3 / P4, TODO.
- Phol: extra pani 1.46 km2; reach e mean half width 32 -> 51 m (1.6x); median wet width 126 m. 106 building remove (`RiverRemoved.ts`, scripts/river-clear-buildings.ts, 3 bar chalale stable). Test: bigwater-test ALL OK (road 0/22587, building 0/465), river-reconnect ALL OK, tsc ok, ghat ok.
- Je jayga ekhono ager width: railway pashe, built road / bridge approach, hand-placed + plot building (ei gulo remove kora hoy ni). 2.25x shob jayga te korte hole rail / road / bridge soranor deal.
- 6 lane road extension: NOT done (shuru-r X, Z lagbe).
- 9.6b: 3 ta nodi ghat er bank point (103,1007), (503,410), (2834,-1072) theke pani min 3 m dure thake (`GHAT_BANKS` in BigWater.ts); noile old-river ghat er bank pani te dube jachchilo.

## 10. R6-16 LINK (21 Dec 2026, user screenshot: yellow line, camera X 1080, Z 792; "road ta akhane milaw")
- R4-13 (4 lane, west) er khola mukh (860, 389, y 32.12) theke R6-8 (6 lane stem, JX-2) er khola mukh (1530.5, 421.8, y 37.72) porjonto notun 6 lane road `R6-16` (SECTION_M6, kind highway, V80). Dairghyo 840 m, minimum radius 317 m, grade <= 3.5 %, nodi 150 m (bridgeWetGaps 22 point / 220 m bridge, deck nodi theke min 4.0 m upore), 0 conflict (building, rail, built road, plot pad).
- Data: `src/roads/r6/R6LinkData.ts` (GENERATED by `scripts/r6-16-link.ts write`), `RoadNetwork.layoutR6Roads` e `R6_LINK_DATA` jora, switch `Config.roads.r6Link.enabled`.
- Check: tsc ok; r6-game-check, b7-r6new-check, b7-r4new-check, road-bridges-check, r6-profile-check ager moto (notun fail nai); bigwater-test + river-reconnect-test ALL OK.
- NOT done: junction pad / tapering at the two joints (R4-13 4 lane -> R6-16 6 lane step), road sign, fuel station, AI traffic graph check; game e dekha NOT verified.
- "6 lane road M8 a shesh hobe": R6-8 er dokkhin mukh J1-E (JX-2) te, J1-E M8 e ses; ei link diye R4-13 city road er sathe juro. Alada M8-e direct line chaile bolte hobe.

## W1 (21 Dec 2026): walkway real terrain. CHANGES_RIVER_FILL_W1_BN.md dekho.

## Dokkhin mohona choura (21 Dec 2026): HANDOFF_RIVER_SOUTH_BN.md
