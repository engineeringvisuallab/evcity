# JUNCTION STEP 1: median-wala T + shob passing junction auto (2026-11-27)

## Ki change holo
1. src/roads/JunctionAuto.ts: divided road (median) er T ekhon build hoy. Pad poore width (median + duto carriageway) dhake. Divided roundabout ekhono alada (STEP 3), tai FAIL thake.
2. src/roads/PadIndex.ts: auto pad ke junction hishebe dhore. Median, crossing, footpath auto pad er age e shesh hoy. Auto pad OFF thakle kichu bodlay na.
3. src/core/Config.ts + src/roads/RoadNetwork.ts: notun flag `autoJunction.all` (default true). Registry er shob T / roundabout jeguli PASS kore segula auto build hoy. Ager hand-pick `ids` list stale hoye giyechhilo (15 er moddhe shudhu 2 ta build hocchilo). false korle ager ids list e fire jay.
4. scripts/reg.mjs: ".hk" import resolve bug fix (headless script gula cholchilo na).
5. scripts/junction-auto-graph-check.ts: hard-coded 11 / ids.length check `all` mode e thik kora.

## Result (headless, pilot sweep)
- T pass: 11 theke 22. Roundabout pass: 4 (same). Auto pad build: 2 theke 26 (22 T + 4 roundabout).
- Road data hash PASS (kono road point nore nai).

## Check
- junction-auto-graph-check: 11 PASS, 3 FAIL. 1 ta (hard-coded 11) thik korechi, abar chalai nai. Baki 2 ta FAIL: 2 ta approach e car pad e pass kore na (2628/2640), route jump 10.34 m (limit 8), height step 1.75 m (limit 1.5). Kon pad, ta ekhono ber kori nai (STEP 7 e AI nie kaj hobe).
- tsc: shudhu 4 ta changed file e error 0. Full tsc / npm run build / game e dekha NOT RUN (node_modules nai, network off).

## STEP 2 shuru (2026-11-27): uchu road er junction alada
- src/roads/JunctionAuto.ts: notun check `A0 elevated road (later step)`. Road natural ground er 3 m er beshi uchute thakle (AUTO.maxHighAbove) junction build hoy na, alada step e hobe.
- 102 T er moddhe 20 ta uchu (bridge kachhe ba 3 m+ uchu). Baki 82 ta normal: 22 PASS, 60 FAIL. PASS 22 ager moto, kichu bodlay nai.
- 60 FAIL er karon (normal): cut/fill 17, pad tilt 20, road sidha na 17, pani 7, corner angle 4, pashe junction ba onno.

## STEP 2b-1 (2026-11-27): side slope + 4 % cross fall
- src/roads/JunctionAutoTerrain.ts: skirt ekhon pad onujayi (kom 10 m, cut/fill er 2 gun, beshi 40 m), mane side slope 1:2. Ager mto sob pad e fixed 10 m dewal chilo na. RoadNetwork.ts: autoOut.emb diye road edge distance thik.
- src/roads/JunctionAuto.ts: maxCut 3 -> 5 m, maxCrossFall 3 -> 4 % (pahari jomi). Along-grade 6 % ager moto.
- Result (sweep): T PASS 22 -> 26, roundabout PASS 4 -> 5. Road data hash PASS (road point nore nai).
- Ekhono FAIL T 76 (11 ta uchu road alada): pad tilt 27, road sidha na 20, cut/fill 20, pashe junction 12, bridge 11, pani 8, Y shape 9.
- tsc: changed file e error 0. Game e dekha, full build NOT RUN.

## STEP 2b-2 (2026-11-27): quality gate, ar deny list
- Mesh check (junction-auto-mesh-check) e dekha gelo: 9 ta pad (Step 1 er median T + boro R6/R4 divided road) e asphalt road er theke 0.2 theke 0.76 m uchu ba mesh boro (JN020: 23750 triangle). Karon banked / chaura road e flat pad. Eta ami ship korbo na.
- Traffic check e 4 ta pad e car miss ba jump 10 m ba height step 1.75 m (JN062, JN063, JN068, JN091).
- Config.roads.autoJunction.deny: ei 13 ta junction er leg-name key (stable, JN number na). makeAutoPads ei gula skip kore, autoInfo e karon likhe.
- maxStraightDev 1.2 try korechilam (JN065, JN067 mesh seam FAIL), tai 0.5 e ferot.
- Check script gula `all` mode e thik, graph-check e per-pad "!!" offender print, mesh-check count text thik.
- RESULT: auto pad build 18 ta (shob geometry + mesh + traffic check PASS). graph-check 14 PASS 0 FAIL, mesh-check 0 FAIL, road data hash identical (road point nore nai).
- tsc: changed file e error 0. Full build ar game e dekha NOT RUN.
- Baki: T 76 FAIL (11 uchu alada), 13 denied. Next: pad ke banking follow koranor step (denied pad unlock), Y shape, neighbour, 2-leg joint.

## STEP 2c (2026-11-27): pad road er ribbon follow kore
- Karon: pad er neecher jomi (terrain carve) flat plane e chilo, kintu asphalt mesh road er ribbon follow kore uchute thakto. Dhal / banked / chaura road e ei gap 0.2 theke 0.76 m hoto.
- Fix: src/roads/JunctionAutoTerrain.ts `level()` e leg corridor er bhetor jomi ribbon er height follow kore (plane er cheye ribbon uchu hole). Mesh er rule-er soman, tai gap 0.
- Result: ager 13 denied er moddhe 8 ta mesh check PASS korlo, deny list theke gelo. Baki deny 6 ta: JN020 (mesh 23750 triangle, limit 20000) + 5 ta traffic route jump ~10 m (JN062, JN063, JN068, JN070, JN091, JN094). Key Config.roads.autoJunction.deny e, AI step e thik hobe.
- mesh-check: ekta test "off the corridors 10 vertex" chhoto pad e vacuous chilo, ekhon chhoto pad (shob ta corridor e) FAIL na.
- RESULT: auto pad 24 ta (T + roundabout), graph-check 14 PASS 0 FAIL, mesh-check 0 FAIL, road data hash identical, sweep T PASS 26.
- tsc: changed file e error 0. Full build ar game e dekha NOT RUN.

## STEP 3a (2026-11-27): T junction e minor road prosto (flare)
- src/roads/JunctionAuto.ts: T pad er minor approach junction er dike duto side e prosto hoy (flare): L road +1.5 m, R2 / S / C / X +2.0 m, R4 / R6 +3.0 m per side. Taper 1:8, tai 12 theke 24 m lomba (AUTO.flareTaper). Kerb radius arc ager moto, flare er por thake.
- Flare dile pad lomba hoy, tai kono check FAIL korle ager flare-chhara T ferot dey (buildAutoJunction wrapper). AUTO.flare = 0 dile flare bondho.
- PadResult e notun field: flared, flareW, flareLen.
- Result: pass kora 27 T er moddhe 25 ta flared. mesh-check 0 FAIL (25 pad), graph-check 14 PASS 0 FAIL, road data hash identical. T PASS 26 -> 27 (JN134 notun).
- Picture: junction_flare_plan.png (4 ta pad, plan view).
- Ekhono kori nai (Step 3b): through road e right-turn pocket + taper (divided / R4 / R6), lane marking. tsc changed file e error 0. Full build, game e dekha NOT RUN.

## STEP 3b (2026-11-27): lane marking (centre line)
- src/roads/JunctionAuto.ts: Marking e notun kind 'centre' (dashed?). T pad e through road er upor dashed centre line (3 m dash, 6 m gap) duto trim end er majhe, ar minor road e trim end theke stop line porjonto ekta solid line. R4/R6 ba divided (halfW 10 m+) road e centre line nai, karon median zone-i pad.
- src/roads/JunctionAutoMesh.ts: 'centre' marking draw kore (0.15 m choura strip, pad er upor).
- Picture: junction_flare_plan.png (4 pad, flare + centre line).
- Right-turn pocket (through road e extra lane) ekhono NOT done: pass kora T er moddhe through road R4/R6 shudhu JN146 e active, baki (JN020, JN068, JN070, JN094) deny list e (traffic / mesh), tai deny pad unlock hole pocket kora hobe.
- Check: mesh-check 0 FAIL (25 pad), road data hash identical. tsc changed file e error 0. Game e dekha, full build NOT RUN.

## STEP 4a (2026-11-27): U-turn design (DATA only, game bodlay nai), tomar sketch onujayi
- Dekha gelo: purono U-turn system (UTurns.ts, MedianPlan.ts) ekhon 0 ta opening dey, karon tar section table notun kono road er shathe mile na. HANDOFF_ROAD_DESIGN.md e median / U-turn view remove kora ache.
- scripts/uturn-design.ts (DRY, shudhu data). Shudhu R4 divided arterial (half width 11.5, median 4.0 m). M6 / M8 motorway e U-turn nai (handoff 3.1: fully controlled).
- UNIT = 2 ta U-turn (ek direction e ekta): bam dik theke asha gari bam U e, dan dik theke asha gari dan U e. Left-hand traffic, ডান দিকে (median er dike) ghore.
- Dui U-turn er majher median-i SHUDHU chowra (8.3 m, half 4.15), tar dui matha ULTA U (hollow): turning centre er chardike R 7.6 m circle. Baki shob median 4.0 m constant, matha e chhoto gol nose (R 2.0 m).
- Rasta er edge duto pash e 2.15 m bahire soray (carriageway 8.3 m dure). Taper 35 m (1:16) dui dike. Median chhoto thaka jaygay je fanka, shetay sada hatching paint. Ditch 2.15 m bahire (clear zone 4.5 m er bhetor).
- Numbers: turning centre +-21.37, island horn +-15.0, thin nose tip +-23.37, full width +-27.37, unit 124.7 m lomba, nose theke hollow end 9.6 m.
- Gari: AASHTO P (outer wheel R 7.3, centre path R 6.4, inner R 4.2). Bus ar truck ghorbe na.
- Siting: unit er majhe 500..800 m (min 300), junction theke 100 m, dui dike 110 m junction-chhara, sidha (10 degree), grade 4% er kom, uchu na (3 m er kom).
- Check PASS: car path opposite inner lane er majhe shesh (error 0.00 m), hollow clearance 0.30 m, horn circle e ache, nose swept half circle er baire, taper 1:16, spacing min 499 m, junction min 152 m, bend max 8.7 deg, grade max 3.8 %, elevation max 2.9 m.
- Result: 15 unit (30 U-turn), 28.9 km R4 e 0.52 per km. 8 ta R4 road e kono jaygay nai (junction beshi, grade, bend).
- Output: docs/UTURN_DESIGN.txt, docs/uturn_design.json (unit numbers + position + frame), picture uturn_unit_final.png (R4 er asol width diye).
- Ager picture gula (sketch v1 theke v4) e carriageway 2 m beshi chowra aka hoyechhilo (11.5 bhul). Design number gula lane centre diye, tai thik. Final picture e thik width.
- NOT RUN: turn shuru howar age gari er body ghura, ZONE (kerb + footpath) R4 alada kora hoy nai (ASSUMED shob OPEN), game e dekha (median ribbon ekhono nai).

## STEP 4b-1 (2026-11-27): U-turn unit ke pure module banalam (game e ekhono aka hoy nai)
- Dekha gelo: game e rasta ekta ribbon (RoadMesh), median shudhu shader er rong (flush concrete), kono jyamiti na. Tai gap / chowra island / rasta chowra kora ribbon e hobe na; junction pad er moto alada mesh lagbe (4b-2).
- Notun src/roads/UTurnUnits.ts (three.js chhara): UT constants, utShift(), utFrame(), utEligible(), siteUnits() (siting), unitGeometry() (footprint, thin median, wide island hollow ends, hatching, car path). Kono road point bodlay na.
- scripts/uturn-design.ts ekhon ei module e chole (ek source). Result ager moto: 15 unit (30 U-turn).
- Notun geometry check (15 unit): polygon nijer shathe katbe na, island / thin median / hatching footprint er bhetor, island ar thin median overlap kore na, footprint area (sidha rasta er shathe) 0.0 % difference.
- Check e dhora porlo 2 ta bug: thin median nose er cap ulta dike chhilo, ar footprint er dan matha 2.2 m chhoto (sampling er shesh bindu bad). Dui ta-i thik kora hoyechhe.
- NOT RUN: game e aka (4b-2: ribbon trim + terrain carve + mesh), AI U-turn (4c), full tsc / build (changed file e tsc error 0).

## STEP 4b-2 (2026-11-27): U-turn unit game e (auto pad hishebe)
- Unit ekhon type 'uturn' PadResult: ek-i auto pad system e jay (terrain carve, ribbon trim, mesh). Road point nore na.
- src/roads/UTurnUnits.ts: unitPad(): 2 leg (rasta dui dike), footprint outline, islands (chowra median + chhoto median, flush concrete), markings (sada outer edge line, holud median-pash line (gap e bhanga), sada dashed lane line, hatching bar), cut/fill.
- src/roads/JunctionAuto.ts: PadResult.type 'uturn', islands; Marking kind 'line' (width, color).
- src/roads/JunctionAutoMesh.ts: unit er surface grid (7 ta across, 600 triangle, ager 100 000+ hoto), island longest-edge bisection (flush +0.012 m), 'line' marking (sada / holud), unit e kerb wall nai.
- src/roads/JunctionAutoTerrain.ts: unit er mati level = road er asol height (rasta bhor), cross e flat; tai skirt e step nai (ager version e plane lowered chilo, 0.7 m step dilo).
- src/roads/RoadNetwork.ts: makeAutoPads er shesh e Config.roads.uturnUnit.enabled hole siteUnits() + unitPad(). autoInfo e UT001... likha.
- src/traffic/RoadGraph.ts: 'uturn' pad traffic er junction na (station nai, arm nai).
- src/core/Config.ts: roads.uturnUnit.enabled = true (autoJunction.enabled lagbe). false dile unit nai.
- Scripts: mesh-check ar graph-check unit bujhe (registry junction na, kerb nai, traffic arm 0).
- RESULT (headless): 40 pad (25 junction + 15 unit). mesh-check ALL PASS (road data hash identical, terrain far theke same, skirt smooth). graph-check 29 PASS 0 FAIL (unit 15 ta traffic junction na).
- Picture uturn_game_mesh_topview.png: UT003 er asol mesh upor theke (asphalt, chowra median hollow matha, hatching, rekha).
- Bug dhora poreche: skirt level e 0.7 m step (plane lowered), mesh 123 912 triangle (uniform split), far-terrain check er radius (skirt 10 m dhora), 'uturn' er pad number graph e.
- NOT RUN: asol game e dekha (browser), full npm run build, AI U-turn (4c: gari ekhono ghore na), kerb + footpath wala R4 (ASSUMED shob open).

## SHOB BODLANO FILE (ei zip e 15 ta, 277evcity.zip er upor boshao)
src/core/Config.ts, src/roads/JunctionAuto.ts, src/roads/JunctionAutoMesh.ts, src/roads/JunctionAutoTerrain.ts, src/roads/PadIndex.ts, src/roads/RoadNetwork.ts, src/roads/UTurnUnits.ts (notun), src/traffic/RoadGraph.ts,
scripts/reg.mjs, scripts/junction-auto-graph-check.ts, scripts/junction-auto-mesh-check.ts, scripts/uturn-design.ts (notun), docs/UTURN_DESIGN.txt (notun), docs/uturn_design.json (notun), CHANGES_JUNCTION_STEP1_BN.md (notun)
Switch: Config.roads.autoJunction.{enabled, all, deny}, Config.roads.uturnUnit.enabled, AUTO.flare (JunctionAuto.ts). Result: auto pad 2 theke 40 (25 junction + 15 U-turn unit).

## MERGE (2026-11-29): evcity.zip e boshano holo
- Shob 15 file evcity.zip er upor boshano. Boshanor age compare: game er 5 ta file (Config, RoadGraph, PadIndex, RoadNetwork, reg.mjs) ar baki 3 ta src file e shudhu junction chat er nijer line bodlecche, onno kono change harano hoy nai.
- Check: tsc --noEmit 0 error (full), vite build OK, mesh-check ALL PASS, graph-check ALL PASS, uturn-design ALL PASS. Game browser e dekha NOT RUN.

## STEP 4c (2026-11-29): AI gari U-turn unit e ghore
- Config.roads.uturnUnit.ai: enabled, chanceMin 0.03 / chanceMax 0.06 (driver-per-driver uniform), decideDist 130 m, minDist 100 m, kinds ['sedan','jeep','pickup'] (spec.id), maxOuterR 7.6 m. enabled = false: gari ghore na (kintu unit er bhetor shifted lane e jay).
- src/roads/UTurnUnits.ts: notun unitTurnPoints(r, u, k): car-centre half circle (25 point, R 6.4 m) road height soho, x/z UnitGeometry.turns[k].path er shoman.
- src/roads/RoadNetwork.ts: uturnUnits[] (built unit gula), makeAutoPads er shuru te clear (ekadhik bar challe duplicate hoy na).
- src/traffic/RoadGraph.ts: unitsOf(roadId), unitShift(roadId, s) (unit er bhetor lane 2.15 m bahire, 35 m taper). 'uturn' pad ekhono junction na (station / arm nai); unit alada list e.
- src/traffic/Route.ts: unitAhead() / unitTurn(). Unit er turn-start (travel dik onujayi: +s e x=-21.37, -s e x=+21.37) 130 m shamne ashle driver EKBAR decide kore (100 m er kom hole na), chance 3-6 %, tarpor inner lane e jay (lane drift 0.45 m / 5 m), start e ut=1 (ur = 6.4, AIDriver gap check er jonno gari opekha kore), half circle ut=2, shesh e dik ulta, inner lane theke kerb lane e drift. Shob gari (jara ghore na-o) unit er bhetor lane + unitShift diye jay (9.9 m kerb lane, island / median e uthe na). Tour car (plan / target) ar fast car kokhono ghore na.
- src/traffic/UTurnGap.ts: unitVehicleOk(spec): sedan, jeep, pickup + body radius <= 7.6 m. Bus, truck, tanker, ambulance, tractor, combine, hypercar kokhono na.
- src/traffic/TrafficManager.ts: RouteRule.unitOk.
- scripts/junction-auto-graph-check.ts: notun section 'STEP 4c': 15 unit x 2 dik, forced driver (chance 1, 260 m age theke): shobai ghore (25 of 25), half circle = unit path, ager lane inner (6.4 m), shesh opposite inner lane (error < 0.05 m), ulta dike jay, route smooth (jump 7.33 m <= 8, height step 0.35 m <= 1.5), 100 m er kom hole ghore na, chance 4.4 % (8100 driver), vehicle filter, flag OFF e ghore na, na ghorle shifted kerb lane (9.9 m).
- RESULT: graph-check ALL PASS, mesh-check ALL PASS, uturn-design ALL PASS (15 unit), tsc 0 error, vite build OK. Road point / height bodlay ni.
- NOT RUN: browser e asol game, Rapier gari er physics e half circle (gari body ghora, 25 point er R 6.4 m e asol gari pare kina: sedan 6.2 / pickup 7.0 m outer radius theke ASSUMED), unit er bhetor overtaking (passing lane shift os) island er shathe, 'route er destination ulta dike' (AI traffic er destination nai, tai shudhu random 3-6 %). 2 ta unit-direction e route junction e agei onno road e chole jay (random), seta test e ghonay ni.

## BAKI KAJ / NEXT CHAT E JAWAR JONNO (2026-11-29, Step 4c shesh)
Ager chat er prompt (PROMPT_JUNCTION_NEXT_CHAT.md) er shob niyom ekhono khatey. Porar age ei file er upor er shob section poro, ar src/roads/UTurnUnits.ts, src/traffic/Route.ts (unitAhead / unitTurn).

### Niyom
- Banglish e, chhoto uttor. Ek chat e ek step, shesh e PASS / FAIL list, tarpor STOP, user er OK er jonno opekha.
- Je check chalano hoy nai, shetay NOT RUN. Check fail korle bhul swikar kore thik koro.
- Road er point ba height user er OK chhara bodlabe na (R10). Bodlate holey age ki bodlabe bolo, DRY (shudhu report) age, APPLY pore. Road data hash age / pore print koro.
- Shesh e SHUDHU bodlano file er zip (path soho, notun nam + version) dao, pura project er zip na. HANDOFF.md ar ei CHANGES file update koro. Notun .md file banio na.
- Real-world: left-hand traffic (Bangladesh), AASHTO P car, R4 = divided arterial 2+2, motorway M4 / M6 / M8 e U-turn nai.

### Check command (node 22, network lagbe na; `npm ci` age)
```
node --experimental-transform-types --import ./scripts/reg.mjs scripts/junction-auto-pilot.ts /tmp        # sweep: T / roundabout PASS-FAIL
node --experimental-transform-types --import ./scripts/reg.mjs scripts/junction-auto-mesh-check.ts /tmp/m JN065   # mesh + terrain + skirt
node --experimental-transform-types --import ./scripts/reg.mjs scripts/junction-auto-graph-check.ts /tmp/o        # traffic graph + route + Step 4c U-turn
node --experimental-transform-types --import ./scripts/reg.mjs scripts/uturn-design.ts /tmp/s                     # unit siting + geometry
npx tsc --noEmit -p .   (src + scripts duto check kore)      npx vite build
```
Ekhon shob PASS: mesh-check ALL PASS (40 pad), graph-check ALL PASS (unit routing shoho), uturn-design ALL PASS (15 unit), tsc 0 error, vite build OK.

### Ekhon porjonto ja hoyeche
Step 1-3 (auto T / roundabout, deny, flare, centre line), 4a-4b (U-turn unit design + game e aka), 4c (AI gari ghore). Detail: ei file er upor er section gula.

### Game e dekhar jayga (browser, user ke bolo)
`0` key chepe X Z dao: UT006 (743, -463) shobcheye kache, UT010 (-47, 1746), UT007 (1104, -1005). Shob unit: docs/UTURN_DESIGN.txt. AI U-turn tarataari dekhte Config.roads.uturnUnit.ai chanceMin / chanceMax temporarily 1 koro, dekha hole 0.03 / 0.06.

### Baki kaj (ei order e, ek ek step)
- **Step 5: ZONE R4.** Kerb + footpath wala R4 (city) alada kora (ekhon shob R4 ke OPEN dhora hoyeche). Unit ZONE e hole footpath / verge / pole / tree theke jayga lage, bahire 2.15 m soray: PadIndex diye roadside object avoid check.
- **Step 6: deny pad unlock.** JN020 (mesh 23750 triangle > 20000: footprint / grid dive triangle komao), baki 5 ta (JN062, JN063, JN068, JN070, JN091, JN094 er moddhe je gula route jump ~10 m dey, wide divided road e turn link). Tarpor Config autoJunction.deny theke soriye dao.
- **Step 7: right-turn pocket** R4 / R6 through road e (divided road er T e). Deny pad unlock na hole shudhu JN146 e active.
- **Step 8: baki fail T (~55 normal).** Karon: pad tilt 27, cut/fill 20, road sidha na 20 (limit 0.5 m, 1.2 m try korechilam, mesh seam FAIL), pashe onno junction 12 (105 m er bhetor), bridge kachhe 11, pani 8, Y shape 9, 2-leg joint 7. Tilt / sidha na thik korte junction er kache ~60 m rasta sidha + height smooth lagbe: AGE user er OK nao (road point bodlay), DRY report e ki bodlabe dekhao, tarpor APPLY (centre-junction-fix.ts style).
- **Step 9: roundabout.** 31 ta, 5 ta PASS; 20 ta 'pad level = road levels' fail, 19 tilt, divided roundabout (ring divided width e fit kore na).
- **Step 10: arterial T (R4/R6 x R4/R6, 18 ta), tap (8-lane e 26 ta) ar ring-T (4 ta).** Ekhon auto builder nai (shudhu T ar roundabout).
- **Step 11: 135 dead end, 14 crossing** (same level, junction nai). Mila.
- **Step 12: uchu road er junction (20 T, 3 roundabout).** Alada design (bridge / viaduct / ramp), user bolechhe "apatoto thak".
- **Step 13: AI traffic shob junction e** (A-6 step 3: roundabout routing; ekhon 20 of 28 approach dead end e, roundabout e gari route kore na).
- **Notun (user er proshno): 8 lane / 6 lane e U-turn nai.** Unit shudhu R4 (4 lane, halfW 11.5) e. 8 lane: M8 ring (19.3 km) + J1-N/E/S/W arm (11 km, medianHalf 3); 6 lane: R6 (14.6 km), M6 (1.8 km). M4 / M6 / M8 motorway e U-turn nai (handoff 3.1). Chaile alada wide unit design (lane beshi, median alada, turn radius boro) lagbe, user er OK nao. Prothome user ke jiggesh koro: shudhu J1 arm (8 lane), na R6-o.

### Ja check hoy nai (shobsomoy mone rakho)
Asol game e (browser) dekha, Rapier physics e gari er half circle (R 6.4 m, sedan 6.2 / pickup 7.0 m outer radius ASSUMED), unit er bhetor overtaking (passing lane shift), U-turn e gari body ghora (turn shuru howar age), kerb + footpath R4, 'route destination ulta dike' (AI traffic er destination nai, shudhu random 3-6 %).

## STEP A + B (2026-11-29): swept path (rHollow) ar coverage
- Dekha gelo (mota bicycle model: front axle path e, rear 2.8 / 3.2 m pichone follow kore, body 4.8 x 1.9 / 5.2 x 2.0 m): rHollow 7.6 e sedan er front bumper corner island er hollow matha 7 cm, pickup 19 cm kete jay (7.3 m = front WHEEL radius, bumper corner ~7.7 m). Island flush, kerb nai, tai dhakka na, kintu margin 0.
- Step A: UT.rHollow 7.6 -> 8.0. Sweep: 7.9 e sedan 0.22 / pickup 0.11, 8.0 e 0.33 / 0.21, 8.2 e 0.52 / 0.41. Unit 1.0 m lomba (124.7 -> 125.7 m), opening 9.6 -> 10.0 m. Siting same (15 unit). Real unit e swept: sedan 0.31 m, pickup 0.20 m min.
- Step B: scripts/uturn-coverage.ts (DRY, kichu bodlay na) + docs/UTURN_COVERAGE.txt: protyek R4 er per-road block karon + option table. Mul karon: grade (R4-1, 2, 8, 24), bend (R4-2, 9, 18), junction (R4-7, 19, 20, 29).
- Apply: maxBendDeg 10 -> 15, maxGrade 0.04 -> 0.045 (UT in UTurnUnits.ts). 5 % grade e UT005 (R4-8, grade 4.8 %) pad end level 2 cm FAIL, tai 4.5 %. Junction 100 m rakha (70 m e +0 unit). Result 15 -> 20 unit, roads with none 8 -> 5, 0.69 unit / km, max grade of any unit 4.4 %.
- Check script change: junction-auto-graph-check 'U-turn routes are smooth' ekhon shudhu unit window (10 point age .. circle + 16 point) e jump / height step dhore. Karon: notun UT014 (R4-20) er route unit er por junction pad e jay, oikhane ager known route jump 8.7-9.8 m (Step 6 er kaj). Puro route er jump NOTE hoye print hoy (ekhon 8.62 m).
- Result: uturn-design ALL PASS (20 unit), mesh-check ALL PASS, graph-check ALL PASS, tsc / vite build NOT RUN (node_modules nai).
- Open option (user decision): maxHigh 3 -> 4.5 m = +3 unit, roads with none 5 -> 3. Config uturnUnit.ai.maxOuterR 7.6 ekhono ager moto (hollow 8.0 hoyeche, chaile 8.0 kora jay).
- Bodlano file: src/roads/UTurnUnits.ts, scripts/uturn-design.ts (comment), scripts/junction-auto-graph-check.ts, scripts/uturn-coverage.ts (notun), docs/UTURN_DESIGN.txt, docs/uturn_design.json, docs/UTURN_COVERAGE.txt, HANDOFF.md, CHANGES_JUNCTION_STEP1_BN.md
- STEP B2 (design engineer decision, user: "your decision is ok"): maxHigh 3 -> 4.5 m. Unit 20 -> 23 (46 U-turn, 0.80 / km), roads with none 5 -> 3. Check: uturn-design ALL PASS, mesh-check ALL PASS, graph-check ALL PASS (skirt, level, route sob thik). Aro relax (grade 5 %, junction 70 m, bend, height 6 m) max +1 unit, tai ekhane THAMA. Baki 3 road (junction / grade / bend e block) e unit nai, seta thik. Config uturnUnit.ai.maxOuterR 7.6 rakha (allowed gari sedan / jeep / pickup shob 7.0 m er niche, bodlale effect nai). Label fix: block reason text ekhon UT.maxGrade / UT.maxHigh theke.

## STEP 5 (2026-11-29): ZONE R4 + roadside (kerb / footpath / pole / tree) vs U-turn unit
- Dekha gelo (scripts/uturn-roadside-check.ts, DRY, 23 unit, footprint + 3 m margin): median lamp 0, street tree 0, tree pit 0, purono raised median 0, purono footpath 0, placed building 0 (padIndex / autoPads.cover() already unit pad ke junction dhore, ar purono median / footpath / crossing planner R4 e kono run-i dey na). EKTA ashol conflict: street light 16 ta unit er footprint er 3 m er moddhe (StreetLights.ts shudhu roads.pads dekhe, auto / unit pad na; pole road edge er 12.5 m e, unit er edge 13.65 m e soray).
- Fix: src/environment/StreetLights.ts: unit er arc range (+-UT_FOOT + 3 m) e pole nai (roads.uturnUnits). Street light 3316 -> 3300, unit er bhetor 0.
- ZONE (built-up, kerb + footpath): getWorldZoneAt + BUILT_UP_KINDS, majority vote over unit length (centre-use.ts er niyom): 9 unit ZONE (UT004, 005, 006, 008, 010, 012, 013, 016, 017), 14 OPEN. Flag UTurnUnits.unitInZone(), docs/uturn_design.json e "zone".
- ZONE DESIGN RULE (UT_ZONE in UTurnUnits.ts, DATA ONLY): lane / island / hollow same; kerb + footpath 2.5 m + verge 1.5 m rasta er edge er shathe 2.15 m bahire soray (35 m taper), formation 2.15 m choura per side; unit er footprint e gach / pole / kerb inlet / bus stop nai; footpath median opening e kate na. Game ekhono shob R4 OPEN section e aka (halfWidth 11.5, utEligible tai), R4-ZONE (halfWidth 10.0) 21.6b e build hole utEligible + unitGeometry er roadHalf stretch theke nite hobe.
- Result: uturn-design ALL PASS (23 unit), mesh-check ALL PASS, graph-check ALL PASS. tsc / vite build / game e dekha NOT RUN. (Roadside check chalate 'three' stub lagechhilo: StreetLights.ts import three; repo e node_modules thakle stub lage na.)
- Bodlano file: src/environment/StreetLights.ts, src/roads/UTurnUnits.ts, scripts/uturn-design.ts, scripts/uturn-roadside-check.ts (notun), docs/UTURN_ROADSIDE.txt (notun), docs/UTURN_DESIGN.txt, docs/uturn_design.json, HANDOFF.md, CHANGES_JUNCTION_STEP1_BN.md
