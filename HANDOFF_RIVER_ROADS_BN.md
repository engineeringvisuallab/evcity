# HANDOFF_RIVER_ROADS_BN.md - nodi holud line porjonto + notun road R3 / R4 (21 Dec 2026)

Obostha: SHUDHU PLAN. Game code e kichu bodlano hoy nai.
Chobi: `docs/river_roads_plan.png`, coordinate: `docs/river_roads_trace.json`.
Coordinate gulo user er screenshot theke camera fit kore trace kora (screen e majhari bhul ~3 px, world e dhoro +-30 m). S1 e thik curve banate hobe.

## 1. User er order
1. Nodi holud line porjonto choura. Badha remove / relocate. Lagle rail station sorano, bridge boro kora jabe.
2. Road "2" (X deya) uthe R3 route e jabe, R4 er sathe jog.
3. R3 engineering site er pash diye.
4. R4 nodir pash diye, R3 er sathe mile. Raste 6 lane road ar rail onek uchu diye jabe. Building remove kora jabe.

## 2. Game data te ja pawa gelo
| chobi te | code e |
|---|---|
| road 2 | `R6-16` (6 lane, 825 m, `src/roads/r6/R6LinkData.ts`, `Config.roads.r6Link`) |
| boro 6 lane road | `J1-E` (code e nam M8 arm; 20 Dec theke 3+3 lane) |
| R4 er raster rail | `east-1` |
| engineering site | Mechanical Works (pad x 1485..1865, z 225..432) - DHORE NEWA |
| R4 er dokkhin matha | `R4-13` (4 lane) |

## 3. Nodi (holud line)
- Holud area 0.46 km2; ekhon pani 0.22 km2, notun ~0.24 km2. Width upor theke niche barbe, prai 170..270 m (trace onujayi).
- Fill building holud line er 25 m er moddhe: 47. Hand-placed building: 0.
- Pani te porbe: `J1-E` ~210 m (bridge lomba), rail `south-1` ~460 m (bridge / pier), `R2-19` ~24 m ((1003,-306), par ektu sorano ba choto bridge).
- Rail station sorano lagbe na (central station holud line er baire).
- Kaj: `BigWater.ts` e ei polygon ke nijer "user bank" hishebe nite hobe (ekhonkar x2 niyom road / rail theke 12 / 30 m dure thake, tai holud porjonto jay na). Tarpor `scripts/river-clear-buildings.ts` abar (2 bar). Park strip 40 m R4 er sathe milbe ki na dekhte hobe.
- `HANDOFF_RIVER.md` section 8 (100 -> 500 m, airport nodi sorano) alada boro plan; ei kaj ta shudhu shahorer ongsho. Pore 8 korle ei par abar milate hobe.

## 4. R3 (6 lane, ~1.0 km)
(1625,-327) [R2-19 er kache] -> nodi bridge -> (1445,-65) junction T1 -> rail er upor bridge -> (1435,283) -> (1469,626) R6-8 / J1-E jog.
- R6-16 bad: `Config.roads.r6Link.enabled = false`. `R6-8` er uttor mukh (218 m) R3 er sathe miliye notun kore.
- Nodi bridge ~180-200 m.
- Rail `east-1` ekhane prai matir level e (27 m), level crossing hobe na: rail top theke road >= 7.4 m, mane road ~35 m (ekhon jomi ~31-32).
- T1 ager aka jaygay rail er upor porto, tai ~140 m poschime (1445,-65): nodi o rail er majhe. Rail theke ~90 m; ramp dhal S1 e check.
- R2-19 er sathe jog / crossing (1623,-304): junction lagbe.
- Fill building R3 er 30 m e ~7 ta (trace line er hishab).

## 5. R4 (4 lane dhora, ~1.3 km)
T1 -> (1126,-82) -> (1012,-52) -> (889,24) -> (787,149) -> (728,242) -> (685,400) -> (650,562) -> (610,690) `R4-13` e jog.
- Notun par theke 45..115 m dure, majhe park / hata path possible.
- Fill building ~10 ta; `primary-school` (hand-placed) sorate hobe.

## 6. X1: R4 x J1-E x rail (sobcheye kothin jayga, ~(715,270))
Ekhon: jomi 27 m, J1-E 34.6 m, rail 24 m (J1-E er NICHE, jomir 3 m niche).
R4 matite gele rail er sathe dhakka.

| | ki | bhalo / kharap |
|---|---|---|
| **B (recommend)** | Shudhu rail uchu: ~42 m, J1-E er UPOR diye. R4 duitar niche | J1-E o tar jog thake. Rail station (34 m) theke ~425 m e 8 m = 1.9 % (limit 2.5 %) |
| A | Rail ~35 m, J1-E ~44 m (dui ta-i uchu) | J1-E / R4-13 jog (860,389, 32 m) matro 170 m dure: 11 m utha = 6.5 %, jog bhangbe ba sorate hobe |

B er kaj (`src/rail/RailPlan.ts`): `RAIL_UNDER_BRIDGE_FORCE` theke `J1-E|east-1` bad; `RAIL_OVER_ROAD_RISE` e `J1-E|east-1` (~7.4) jog.
- Nodi par hoye rail er onno dike ~600 m viaduct diye namte hobe (2.5 %).
- J1-E er niche R4 er clearance ~5 m (7.1 m - deck): R4 0.5-1 m namate hobe (target 5.5 m).
- Rail pier jeno R4 ar J1-E er carriageway te na pore (lomba span).

## 7. Step (ek session e ek step, protita te changed-files zip, user er OK)
| step | kaj | check |
|---|---|---|
| S1 | Data only: holud polygon, R3 / R4 curve (radius, dhal), X1 / X2 / T1 level, chobi | radius, grade, clearance PASS/FAIL |
| S2 | Nodi choura + building remove + J1-E / south-1 bridge | bigwater-test, river-reconnect-test |
| S3 | X1: rail uchu | rail profile check (grade <= 2.5 %) |
| S4 | R6-16 bad, R3 + nodi bridge + rail bridge | road-bridges-check, r6-game-check |
| S5 | R4 + T1 + R4-13 jog + school sorano | junction / clearance check |
| S6 | Jog gulor pad, marking, AI traffic, minimap, park; shob test, game e dekha | tsc, npm run build |

## 8. User er theke jante hobe
- X1 e B naki A? (na bolle B)
- R4 koy lane? (na bolle 4, R4-13 er moto)
- "Engineer site" = Mechanical Works to?

## 9. Check kora hoy nai
tsc / build / test / game e dekha kichui chalano hoy nai (code bodlay nai). Upor er level gulo generator theke mapa; notun level gulo (35, 42, 44 m) hishab / proshtab.

## 10. Reference chobi (user, 21 Dec): nodir par ghese road ("ami amon kichu chacchi")
R4 er section 5 er "par theke 45..115 m dure" ei section diye bodlabe.
- R4: nodir par ghese, 3+3 lane (6 lane), majhe divider. Nodir dike shokto wall + railing.
- Jomir dike: choto service road, footpath, tarpor building (nodi mukhi).
- Kothao kothao (bank / bend e) road pani-r upor pillar e (elevated).
- Level: pani prai 15 m (R3 bridge er kache mapa), jomi 27..32 m. Chobir moto dekhate road ~19..20 m, mane par 7..12 m kete terrace.
- X1 er notun option C (S1 e jachai): R4 ~19.5 m hole rail shudhu 24 -> ~27 m, J1-E (34.6 m) er niche-i thake. B er 42 m viaduct lagbe na. R4 er upor clearance target 5.5 m.
- T1 (~31 m) ar R4-13 (~28 m) e ramp dhal 4 % er moddhe.
- THIK HOYECHE (user, 21 Dec): pani ar road-er majhe park + walkway OBOSSHOI thakbe, footpath o thakbe.

### 10.1 Cross section (nodi theke shohor, width proshtab)
pani | wall + railing | park + walkway ~20 m (gach, bench, lamp) | footpath 3 m | road 3+3 lane (divider) | service road | footpath 3 m | building
- R4 centreline nodi par theke prai 40 m. Ekhonkar trace 45..115 m dure, tai jayga ache; S1 e line ke par-er sathe soman doorotte ansbo.
- Elevated (pani-r upor) ongsho holeo niche walkway cholte thakbe, kothao bhangbe na.

## 11. STEP A DONE: nodir dui par-e road (user: "age road bosai 2 pase, pore ja korar korbe")
- 9 ta 6-lane road: `R6-RVW1..5` (poschim par), `R6-RVE1..4` (pub par), holud line theke 40 m dangay. Data `src/roads/r6/R6RiverData.ts` (generator `scripts/river-roads.ts write`), switch `Config.roads.riverRoads.enabled`.
- 102 fill building remove (`RiverRemoved.ts`). `RoadNetwork.reprofileResidential`: R6-RV road purono road er level bodlay na.
- PASS: tsc, npm run build, river-roads-check (rail level, purono road level same), bigwater-test, river-reconnect-test, road-bridges-check. Game e dekha hoy NAI.
- Faka (iccha kore): mosque, mall, district court, primary school, rail, boro road er jayga.
- BAKI: (1) purono choto road er sathe gaye gaye / upore pora: RVE3-R4-13 240 m, RVW4-R2-28 271 m, RVW1-R2-19 271 m, RVW2-R2-19 184 m; (2) road matha jog, junction pad, AI traffic check; (3) RVW5 sesh e 9 m fill; (4) R6-16 ekhono ache; (5) nodi choura, park / walkway, footpath, service road.

## 12. STEP B DONE: faka jora (user screenshot er por, "next")
- Ekhon 4 ta road: `R6-RVW1` (1944 m), `R6-RVW2` (500 m), `R6-RVE1` (956 m), `R6-RVE2` (1226 m).
- Mosque, mall, primary school bhanga hoy nai, road gheshe bekiye neoa (2 / 4 / 13 m).
- J1-E: (463,144) e same level (junction pad BAKI); (713,300) e niche diye (~7 m level farak). Rail (372,322) e viaduct er niche diye.
- Baki faka: (1) X1 rail (746,204)-(717,289): rail uchu korte hobe; (2) district court + rail south-1 (109,848).
- PASS: tsc, build, river-roads-check, bigwater-test, road-bridges-check. Game e dekha hoy nai (step B). RVW1 max grade 4.3 %, RVW2 sesh e 9 m fill.
- BAKI: purono road er upore pora ongsho, junction pad, rail pier vs road game e dekha, R6-16 bad, nodi / park / footpath.

## 13. STEP X1a DONE (21 Dec 2026): sudhu rail level
- east-1 rail (735,246) er kache 23.9 -> 26.2 m (`RailPlan.RAIL_POINT_FLOOR`). J1-E er niche-i ache; 26.6 m dileo rail J1-E er upor (42 m) chole jay, tai barano jabe na.
- Sudhu east-1 bodleche ((500,315)-(982,181)), max 2.3 m, grade <= 2.5 %. Road level same. rail-plan-test er output age/pore same (ager 4 FAILURES ache).
- BAKI X1b: RVE1 / RVE2 jora, rail er niche road ~19 m (dui dike ~200 m ramp, 4 %), road er upor rail bridge. Game e dekha hoy nai.

## 14. STEP X1a v1.1 (21 Dec 2026, user: road namano na, bridge o rail uchu)
- Section 13 bodlalo: rail ekhon J1-E er UPOR diye (~42.3 m), road jomi-r level e (~27 m) thakbe, niche ~14 m faka. `RAIL_POINT_FLOOR` y 35; `J1-E|east-1` `RAIL_UNDER_BRIDGE_FORCE` theke bad.
- J1-E o road level bodlay nai; sudhu east-1. Grade 2.49 %. Viaduct piers 434 -> 438.
- BAKI X1b: RVE1 / RVE2 jora, pier road e porche kina check. Game e dekha hoy nai.

## 15. 4 lane (21 Dec 2026, user screenshot)
- `R6-RVW1/2`, `R6-RVE1/2` ar `R6-16` ekhon 4 lane (R4 section); naam R6-* e ache (`RoadNetwork.layoutR6Roads`). Road level / centreline bodlay nai.
- Screenshot e rail purono (J1-E er niche): v1.1 rail file game e boshse kina user ke jachai korte hobe.

## 16. East lake boro + R6-16 / R4-13 bad (21 Dec 2026, user screenshot)
- Lake (1020,390): R 120 gol -> `Lakes.ts EAST_LAKE_POLY` (screenshot camera fit), prai 0.15 km2, level 27.14 same. Housing ar baganbari (850,480) shukna rakha.
- J1-E: lake er upor baki faka tukra te bridge (`bridgeWetGaps`).
- R6-16 off (`roads.r6Link.enabled=false`), R4-13 off (`roads.r4Removed`). R6-8 uttor mukh ar R2-43 matha ekhon khola.
- PASS: tsc, build, road-bridges, bigwater, river-reconnect. Game e dekha hoy nai.

## 17. S2: nodi holud line porjonto (21 Dec 2026, user: "river er upore ja ja pore sob remove / relocate")
- `src/terrain/UserRiver.ts`: holud line polygon (0.43 km2, level 14.9), puro ta pani. Off korte BigWater / filter theke soraben.
- 11 building bad, 10 pole + 10 tower par e sorano, R2-19 e bridge (24 m), J1-E bridge er niche mati er baadh bad.
- road-bridges 10/10, river-reconnect OK, tsc, build PASS. bigwater-test er 1 FAIL iccha kore: J1-E 19 + R2-19 3 ta road point er niche ekhon pani (bridge).
- Game e dekha hoy nai: rail pier, power wire, J1-E bridge check korte hobe.

## 18. S1 DONE (v1.5): RVE1 + RVE2 jora
- Ekhon ek ta road `R6-RVE1` (RVE2 nai); east-1 rail ar J1-E er niche diye, matir level e. Data `R6RiverData.ts`, script `scripts/river-join-s1.ts` (river-roads.ts abar chalale er pore eta-o chalate hobe).
- Notun tukra te max grade 2.8 %, matir theke max 0.83 m. Rail pier centreline theke >= 20 m, tai sorate hoy nai. J1-E stayed bridge er pylon o road e nai.
- PASS: tsc, build, river-roads-check, road-bridges-check. bigwater-test er 1 FAIL ager (section 17, 22 point). Game e dekha hoy nai.

## 19. T1 DONE (v1.6): lake er paser baganbari sorano + notun list (user screenshot, 21 Dec)
- `baganbari` (850,480) -> (810,560), lake theke dure (`Placements.ts`). Road level / rail pier ager moto. tsc, build PASS. Game e dekha hoy nai.
- `scripts/object-clear-check.ts`: pani / road e pora building khoje. Baki: district_court (148,742) `R6-RVW1` er upor (T3).
- BAKI (ek session e ek ta): T2 poschim par er road purono road er sathe jora / upore pora thik (chobi 2); T3 district court er kacher faka + matha, J1-E crossing pad / marking; T4 bhanga road matha (chobi 1); T5 nodi par hoye engineering site road, 4 lane, notun bridge (chobi 3); T6 bridge er niche road check, wall + railing, walkway, park; shob test.

## 20. T2 DONE (v1.7): poschim par er purono road jora
- `R2-19` er poschim er ~1 km (`R6-RVW1` er upore / gaye) bad; R2-19 ekhon RVW1 er pub matha (1587,-320) theke S curve e shuru. Code `src/roads/r6/RiverTrim.ts`.
- R2-18, SH-23+24, SH-21+22, L-31, C-5 ekhon RVW1 e giye sesh (gap <= 0.4 m, level farak <= 0.23 m). `trimResidentialStubs` R6-RV road dhore na.
- RVW1 er niche porá 7 vacant plot bad (`PlacementsVacant.ts`; `city-vacant-build.ts` abar chalale filter ta abar boshate hobe).
- PASS: tsc, build, river-t2-check, road-bridges, river-reconnect. FAIL: river-roads-check SH-23+24 level 0.26 m bodleche (ichchakrito jog er jonno); bigwater 19 point (ager moto pani-r upor bridge); road-signs-test er FAIL ager motoi.
- Game e dekha hoy nai. Charge point cp-45 ekhon R2-19 er bodole RVW1 er pashe (~20 m).
- BAKI: R2-28 x RVW1 (~200 m), R4-14 x RVE1 (112 m), SH-19 x RVW2 (40 m) overlap; T3 (district court, junction pad, marking, AI traffic) theke.

## 21. T3a DONE (v1.8): district court er faka jora
- `R6-RVW1` + `R6-RVW2` ekhon ek road `R6-RVW1` (`scripts/river-join-t3.ts`), matir level e, max grade 2.4 %.
- `south-1` rail crossing e 26.5 -> 33.1 m (`RailPlan.RAIL_POINT_FLOOR`), road er upor 7.9 m, rail grade 2.49 %. Pier road centreline theke >= 16.5 m.
- `district_court` (148,742) -> (-196,1020), mukh R2-29 er dike (road theke prai 40 m, driveway nai).
- v1.7 er bhul thik: R2-19 er S curve er upor 2 ta bari (1629.5,-320), (1643.7,-320) bad (`RiverRemoved.ts`).
- PASS: tsc, build, road-bridges, river-reconnect, river-t2-check. FAIL: river-roads-check rail level (ichchakrito) ar SH-23+24 (ager); bigwater 19 (ager); rail-plan-test er 4 ta FAIL ager, tobe terrain probe 90 -> 106.
- Game e dekha hoy nai.
- BAKI T3b: road matha, J1-E crossing (463,144) pad / marking, AI traffic; overlap R2-28, R4-14, SH-19. Tarpor T4, T5, T6.

## 22. Lal dag step 2 DONE (screenshot, 21 Dec): CRR-E1-a -> R6-RVW1
- `riverExtend` (`RiverTrim.ts`): CRR-E1-a R2-28 par hoye (352, 368) te R6-RVW1 e jora, ~29 m, dhal 6.0 %. Switch `Config.roads.riverRoads.enabled`.
- R2-28 loop (X) age thekei bad (section 17-21 er code).
- PASS: river-e1-join-check, road-bridges-check 10/10, river-reconnect-test. river-t2-check output e gap <= 0.4 m.
- tsc: TrafficManager.ts e 2 ta error ager file-eo ache (ekhankar TS 6.0.3; project chay ^7). vite build chalano hoy nai. Game e dekha hoy nai.
- Junction pad / marking / AI traffic ei notun jog e nai.
- BAKI step 1: R2-28 er uttor bak (263,190) theke CRR-N1-a porjonto ~108 m notun road (user er ok er por).

## 23. Lal dag step 1 DONE: CRR-N1-link
- `RIVER_LINK` (`RiverTrim.ts`): R2-28 er uttor bak (258,184) theke CRR-N1-a (179,110), 108 m, dhal max 1.5 %, width corridor road er moto (~19 m). Lal dag er sob step shesh.
- PASS: river-e1-join-check, road-bridges-check, river-reconnect-test; object-clear-check e notun kichu nai.
- R2-28 er sathe sharu kon (Y). Junction pad / marking / AI traffic nai. vite build, game e dekha hoy nai.

## 24. Junction fix (2nd screenshot, 21 Dec): E1 / R2-28 / SH-8+11 / R6-RVW1
- CRR-E1-a ekhon prai sidha (355.3, 360.3) e R6-RVW1 e jore (age 27 deg bnak chhilo). E1 er R2-28 anchor tule dewa hoyeche, E1 x=270 theke 2 % dhale uthe RVW1 e jay.
- R2-28 er dokkhin sliver (~90 m, RVW1 er pashe) bad (`riverSplit`, z = 355.6 te kata). R2-28 ekhon E1 er upor T. Matha 60 m dhore 0.55 m uthe E1 level er sathe mile (`R2_END_RISE`).
- SH-8+11 (`shExtend`) E1 centre line porjonto barano (17.8 m).
- 2 ta building (shop-row 230.6|175.9, apt-slim-9 220.9|146.5) CRR-N1-link er upor porechilo; `RiverRemoved.ts` e hate jog kore soranno hoyeche (file er "generated" likha ache, scripts/river-clear-buildings.ts abar chalale eder jog korte hobe).
- BHUL SHODHON: section 23 e "object-clear-check e notun kichu nai" kotha ta bhul chhilo (output file khali chhilo). Ekhon check clean.
- PASS: river-e1-join-check (SH-8+11, R2-28 T soho), road-bridges-check, river-reconnect-test, south-r420-check, object-clear-check.
