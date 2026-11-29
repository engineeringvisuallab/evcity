# HANDOFF: Electric line (tower / pole + cable), engineering site theke shuru

Notun chat-e evcity zip (full repo) attach kore "Part A" paste koro. Tarpor ek chat-e ek step, "Part C" theke.

**Ekhon porjonto: Step P1 done (route, headless ALL OK). Step P2 code likha (tower + cable mesh + collider + Engine hook), data check ALL OK, kintu mesh / collider / game-e (browser) NOT RUN. NEXT: P2 browser-e dekhe fix, tarpor P3 (site power + electric shock).**
Note: `npm run typecheck` (asol tsc) ar `npm run test:mall` ei sandbox-e NOT RUN (three / rapier install nai). Ager step-gulor moto tumi chalao.

---

## Part A: Context (prothom message-e paste koro)

```
Ami evcity game-e electric line (tower + cable) korchi. Project zip attach korlam.
Ami Banglish e likhi, tumio Banglish e, chhoto ar shohoj bhashay uttor dao. Ami coding jani na.

Age HANDOFF_POWER_LINES_BN.md pore nao (Part B, C, Done log). Tarpor src/power/ (PowerNetwork.ts, PowerRouter.ts, PowerWorldAdapter.ts), scripts/power-route-check.ts, docs/power_routes.json pore nao.

Niyom:
- Ek chat-e ek step. Shudhu changed file dao (repo path soho, zip kore) ar HANDOFF_POWER_LINES_BN.md update kore dao (Done log + "Ekhon porjonto").
- src bodlanor age shohoj bhashay bolo kon file-e ki bodlabe.
- Jei check chalano hoy ni, shetake spashto "NOT RUN" likho. "ALL PASS / ALL OK" shudhu headless chalanor por.
- Kono decision ami na bolle nijer matha theke nebe na, proshno koro (ASSUMED likhe dekhao).
- Rail plan, ring, J1 arm bodlabe na. Config.ts / RoadNetwork.ts shudhu dorkar hole, age bole.
- PERFORMANCE_RULES.md mane cholo (lazy build, instanced, kache collider, dur-e dispose).
- Water check age: wet = water > ground (NaN na hole).
```

---

## Part B: Decision gulo (tumi bolechho)

1. Network: power plant (Thermal, Dam, Renewable) theke Grid Substation, tarpor Grid theke baki shob engineering site.
2. Pillar: boro steel HV tower dur-e, chhoto pole site ar city-r kache ("real world engineer-ra jevabe kore").
3. Route: shoja line ar road-er pashe, dui-i, "real world condition".
4. Line site-er sathe jora: line theke site "power pay" (light / indicator).
5. Chhoto pole line: real world engineer-ra jevabe kore (road-er pashe diye, city feeder).

**ASSUMED (tumi number dao ni, bodlano jay):**
- 230 kV: plant -> grid. 132 kV: grid -> site. Tower height 42 m (230 kV) / 34 m (132 kV), span 350 m / 300 m, max span 420 / 360 m.
- Tower thake 14 m+ road / rail edge theke dure, jol-e na, no-go jayga-e na (site pad +10 m, mall +30, EVLab +30, airport +30, city core, J1 360 m), dhal <= 50% (pahari valley-te 90% porjonto).
- Cable sag = span^2 / 13500 (350 m-e 9 m). Cable matir theke target 8 m, hard minimum 7 m. Cable clearance-er jonno tower 60 m porjonto lomba hote pare (dam gorge).
- Notun 132 kV line nearest existing 132 kV tower-e "tee" kore shuru hote pare (real-world), nahole grid terminal theke.
- Pump station (shohor-er bhetore) HV line-e na, pole network-e (P4).
- Terminal tower site-er pad-er 20 m bahire.
- Road-er pashe: road theke 14..55 m-er strip route-e ektu shosta (x0.88), road-er pavement-er opor / pashe chole na (x3.5), road paar hobe ~shoja.

---

## Part C: Step prompts (ek ek kore, order-e)

### Step P1: Route + tower position (pure maths). DONE (27 Nov)
Dekho "Done log".

### Step P2: HV tower + cable (visual + collider)
```
Step P2: docs/power_routes.json / PowerRouter-er towers theke game-e tower ar cable dekhao. Age open proshno ek message-e jiggesh koro, tarpor shuru:
1. Lattice tower model (230 kV ar 132 kV, 2 ta size), InstancedMesh, shadow nai, texture nai. Tower type: terminal, strain (bend / tee), suspension. Cross-arm yaw tower.yaw (bisector).
2. 3 phase cable + upor-e earth wire, span-wise catenary (sag = len^2 / 13500), one merged line / thin ribbon geometry per chunk. Tee tower-e dui line.
3. Lazy build: kache gele (Quality.ts-e distance, low / medium / high) toiri, dur-e gele dispose (LazyInfra / chunk pattern, PERFORMANCE_RULES). Tower collider shudhu kache (base box), cable-e collider nai.
4. Quality.ts-e notun field (visible distance, cable segment count) low / medium / high.
5. Test: scripts-e tower ginti, instance, collider ginti, headless check.
```

### Step P3: Site-e power (substation gantry + "power pay")
```
Step P3: prottek site-er terminal tower theke site-er bhetore gantry / substation, ar site "power pay" (light / indicator). Age proshno: power koi bhabe dekhabe (site-er light, gate-er sign, HUD / map), power cut hole kemon hobe (plant bondho, line kata).
```

### Step P4: 11 kV pole line (road-er pashe, shohor / site-er kache)
```
Step P4: road-er pashe pole line (real world: road-er pavement-er baire, ~40-50 m por por, bend-e dui pole, road paar-e pole road-er dui pashe), pump station + city area. Age proshno: kon road / city area, transformer kothay, pole-e light lagbe kina.
```

### Step P5: Map / minimap overlay + performance + final
```
Step P5: map / minimap-e line, draw call / triangle ginti, low / medium / high, mobile, test full, HANDOFF final update.
```

---

## Done log

### Step P1 (27 Nov): route planner + tower position
**Tomar decision (P1 shuru-te):** network (plant -> grid -> shob site), HV tower dur-e + pole site / city-r kache, route shoja ar road dui-i, site-e power, pole line real-world moto.
**Changed files (shob notun):**
- `src/power/PowerNetwork.ts`: kon site kar sathe (`lineSpecs()`: 3 ta 230 kV plant line + 10 ta 132 kV site line), tower class (`HV`, `SUB`), `sagOf`, `CLEAR_MIN` (8 m), `CLEAR_HARD` (7 m), `MAX_GRADE`, `MAX_EXTRA`, `terminalPoint()`, `POLE_SITES` (pump).
- `src/power/PowerRouter.ts`: `PowerRouter` (pure, three.js nai): 50 m grid-e A* (jol x5, road corridor x3.5, road-er pashe x0.88, no-go x8, dhal), shoja korano (shortcut jodi cost beshi na), tower boshano (bend-e strain, majhe suspension, valid jayga-e shorano, ridge-e extra tower, clearance-er jonno tower lomba), tee-off, retry (valid jayga na pele oi jayga bad diye, tarpor steeper ground).
- `src/power/PowerWorldAdapter.ts`: real `TerrainGenerator` theke `PowerWorld` (ground + wet = water > ground, road / rail edge distance, no-go area).
- `scripts/power-route-check.ts`: real terrain-e chalay (~1 min), `docs/power_routes.json` lekhe.
- `docs/power_routes.json`: prottek line-er tower (x, z, y, height, type, yaw).
- `package.json`: notun script `test:power-route`.
**Result (real terrain, 10 km world):** 13 ta line (3 x 230 kV + 10 x 132 kV), ~33.3 km, 189 tower. Longest: renew -> grid 7.3 km (37 tower), thermal -> grid 5.5 km, grid -> mineload 4.3 km (swtp line theke tee), grid -> aircraft 3.0 km (textile line theke tee). Tee kora line: mech, auto, tech, mineload, textile, aircraft.
**Test (sotti obostha):**
- `npm run test:power-route`: ALL OK (headless, real terrain): 13 line, kono line fail na, tower jol-e / road-e / no-go-te na, dhal, span <= max, cable >= 7 m (1 ta span 7..8 m: dam gorge, warning), tower <= +40 m lomba (5 ta), 189 tower, line shoja-r 2x-er kom, shob site grid-er sathe jora, ek line-er tower onno line-er tower theke 12 m+ dure.
- tsc (pure file-gulor, three / rapier lage na): clean.
- Game-e (browser) kichu dekha jay na: NOT RUN (P2-te asbe).
**Limitations / janar jinis (ekhono check hoy ni):**
- Port, farm pad, 300 ft junction, ring road-er structure no-go list-e nai (ekhon shudhu site pad, mall, EVLab, airport, city core, J1). Tower oi jayga-e porle P2-te dekhe bolo.
- City plot / building ekhon obstacle na (shudhu city core circle).
- Cable-er upor-er "road paar" clearance (real 8.6 m) alada kora hoy ni (shob jayga-e 7..8 m target).
- Dam-er terminal pahari dhale (183 m), tai oi 3 ta tower-e 70-80 m lomba tower lagche (leg extension, dui ta 50%+ dhale).
- Pole line (11 kV) ar pump station: P4.

### Step P2 (28 Nov): tower + cable mesh + collider (CODE LIKHA, game-e NOT RUN)
**Tomar decision (P2 shuru-te):** tower real engineering moto (4-leg ba single pole, ja dorkar, ami thik korechi), 1.5 km porjonto dekha jabe, tower pa solid + electric shock.
**Tower dhoron (ASSUMED, real-world):**
- 230 kV: sob-shomoy 4-leg steel lattice, double circuit (6 conductor, 3 arm level, dui pashe) + 1 earth wire. Bend / end-e base 30% choura.
- 132 kV: sojasuji line-e single tapered steel pole (single circuit, 3 conductor, arm alternate side) + 1 earth wire. Bend / tee / terminal-e 4-leg lattice.
- 3-leg tower nai (real transmission line-e proye dekha jay na).
- `Tower.h` = niche-er conductor-er attach point + 3 m. Tower-er upor-er ongsho (arm, peak) tar upore (230 kV: +16 m, 132 kV: +11 m), tai tower-er asol uchchota boro.
**Changed / notun files:**
- `src/power/PowerCables.ts` (NOTUN, pure): cable-er attach point (`LAYOUT`), `attach()`, `catenary()` (sag = len^2 / 13500), `shapeOf`, `baseHalf`.
- `src/power/PowerMesh.ts` (NOTUN, three.js): `latticeGeometry` (leg, ring, X bracing, arm, insulator, merged, vertex colour), `poleGeometry`, `cableGeometry` (cross-ribbon, 4 triangle per piece).
- `src/power/PowerManager.ts` (NOTUN): tower-e InstancedMesh (prottek dhoron + height-e ek-ta, shudhu `Q.powerDist`-er bhetorer tower instance), span-er cable mesh kache gele toiri / dur-e gele dispose (+100 m), tower leg collider (350 m-er bhetore, Rapier fixed body), 0.4 s-e ekbar check, per-frame allocation nai, shadow / light / texture nai.
- `src/power/PowerRoutesData.ts` (NOTUN, GENERATED): P1 route theke (game chalar shomoy plan kore na). `npm run test:power-route` abar chalale notun kore lekhe.
- `src/core/Quality.ts` (SHARED): notun `powerDist` (low 700 / medium 1100 / high 1500 m), `powerCableStep` (24 / 16 / 12 m).
- `src/core/Engine.ts` (SHARED, 4 line): `PowerManager` import, `readonly power`, `new PowerManager(...)` (City Mall-er pore), `this.power.update(dt)`, `this.power.dispose()`.
- `src/power/PowerNetwork.ts`: `MAX_EXTRA` 40 -> 60. `src/power/PowerRouter.ts`: cable-er dui pashe (arm porjonto) dhal-er matir clearance-o check kore (hillside).
- `scripts/power-mesh-check.ts` (NOTUN), `scripts/power-route-check.ts` (PowerRoutesData.ts-o lekhe), `package.json` (`test:power-mesh`).
**Test (sotti obostha):**
- `npm run test:power-route`: ALL OK (headless, real terrain): 13 line, 33.2 km, 188 tower, shob PASS.
- `npm run test:power-mesh`: ALL OK (headless, real terrain): 175 span, shob conductor (925 cable) matir 7 m+ upore (lowest 9.2 m), cable ordering, tower matir-e, tee tower.
- tsc (three / rapier stub diye, src/power file-gulor): clean.
- Mesh banano (`PowerMesh.ts`), instancing, collider, Engine hook: NOT RUN (three / rapier install nai, game chalano hoy ni). Draw call / triangle mapa hoy ni: NOT RUN.
**Loder upor probhab (ashumani, NOT RUN):** MEDIUM. Tower ~1,700 triangle (lattice), 1.5 km-er bhetore ~10 tower. Cable ~4 triangle per 12 m per cable, ek span 7 cable (230 kV). Collider: tower prothi 4 ta (shudhu 350 m-er bhetore). Draw call: ~5-8 tower mesh + 10-20 cable mesh.
**Janar jinis / baki:**
- Electric shock ekhono nai: P3-te (line "live" holei, power plant theke). Player-er health / damage system ar helicopter / aeroplane cable-e legele ki hobe, P3-te proshno korbo.
- 4 ta tower (dam gorge) 60 m lomba extra, mane 100 m-er kachakachi tower. Dekhte oshobhabik lagle bolo.
- Terminal tower-e shudhu ek-ta tower, site-er gantry / substation P3-te.
- Tee tower-e notun line host-er arm theke bereye onno dike jay, cable-e halka cross (jumper) dekhte pare.
- Pole line (11 kV, pump station, shohor) P4.

### Step P2b (29 Nov): line overlap fix (game dekhe user bolechilo tower overlap, cable lagalagi)
- Karon: grid-mineload (132 kV) ar renew-grid (230 kV) ~2 km ek-i corridor-e, tower 15 m dure dure; same-style aro 20 jaygay (22 jora 60 m-er bhetore).
- Fix (`PowerRouter.ts`): (1) age planned line-er dui pashe 75 m "halo" (cost x6), tai notun line side-e shore jay; (2) onno line-er tower theke kom-pokkhe 40 m; (3) notun tower onno line-er cable theke 45 m-er bhetore boshbe na. Terminal / tee exempt.
- Check (`power-route-check.ts`): notun check "kono tower onno line-er cable-er 30 m-er bhetore na". Ekhon 13 line ALL OK, 35.0 km, 194 tower (age 33.2 km, 188). Tee-r jayga kichu line-er bodle gese (jemon grid-swtp ekhon grid-stp#1 theke).
- `power-mesh-check` ALL OK (16319 cable piece). `PowerRoutesData.ts` ar `docs/power_routes.json` abar toiri.
- NOT RUN: typecheck / build, game-e dekha. Janar jinis: dam-grid-er ekta tower (1575, 2275) grid-mech-er cable theke 36 m (crossing-er kache), 30 m-er niyome pass.

### Step P2c (29 Nov): cable-er niche gach hobe na (tree buffer)
- Niyom: prottek cable span-er (tower theke tower) dui pashe gach-mukto strip: 230 kV = 22 m, 132 kV = 16 m (prottek dike). Bodlate hole shudhu `src/power/PowerTreeClear.ts`-er `TREE_BUFFER_M`.
- Kothay: `PowerTreeClear.ts` (notun, three.js chhara, chunk worker-e cholbe), `TreePlacement.ts`-er shesh "final filter"-e ek line. Tai shob source (jongol, rastar gach, plot, park, lata-pata) ek-sathe bad jay. Route abar toiri hole (PowerRoutesData.ts) strip nijei sathe sathe cholbe.
- Check `npm run test:power-tree` (real tree placer, 76 chunk): filter chhara 101546 gach strip-er bhetore, filter shoho 0, strip-er baire 164091 gach thake. ALL OK. `power-mesh-check` ALL OK.
- NOT RUN: typecheck / build, game-e dekha. Gach koma-te grass / pathor-er opor kono porivartan kora hoy ni.

### Step P4a (29 Nov): shohor-er substation-er jayga (SHUDHU PLAN, game-e kichu dekha jay na)
- Real-world chain: grid substation (132 kV) -> 1 main city substation (132/33 kV) -> 3 distribution substation (33/11 kV) -> road-er pashe 11 kV single pole -> transformer.
- Shohor-er bhetore jayga bhorti (plot, road, rail, nodi) ar uttor / uttor-poshchim pahari (slope), tai shob substation shohor-er KINARAY (centre theke ~1.0-1.3 km): data `src/power/PowerCitySubs.ts`, pad 70 x 50 m.
  - (P4b2-te sorano, pad frame thik kora hoyeche) city-main (432, 1241) grid-er kache, city-se (799, 644), city-e (1160, 40), city-sw (-869, 821); gate rastar dike
- Check `npm run test:power-city` ALL OK (pad + 10 m margin faka: jol / rail / building / farm / site / rasta / shohor area / HV line strip noy; mati 3 m-er bhetore soman; rasta kache 45-63 m; ek-ar theke >= 500 m).
- NOT RUN: typecheck / build, game. Ekhono kono mesh / cable nai.
- Shimabodhota: uttor / uttor-poshchim / poshchim dike free somoton jayga nai (pahari), tai oi dik P4c-te 33 kV / 11 kV line diye E / SW substation theke jabe.
- NEXT P4b: grid -> city-main 132 kV line (router-e notun consumer) + city-main -> 3 sub 33 kV line; P4c: 11 kV pole line; P4d: substation mesh. Prottek ek step, OK-r por.

### Step P4b (29 Nov): grid -> city-main 132 kV line (33 kV line P4b2-te)
- Notun line `grid-city-main`: 862 m, 6 tower (terminal -> 2 suspension (pole) -> 2 strain -> terminal), grid substation theke SOJASUJI (`noTee`, onno line theke tee noy). Ager 13 line-er route ek-i thake (length ek).
- Code: `PowerNetwork.ts` (`EndId` = engineering site ba city substation, `placementOf` city sub pad dey, `lineSpecs` shesh-e city line), `PowerRouter.ts` (`noTee`), `PowerWorldAdapter.ts` (city substation pad + 15 m no-go; `terrainPowerWorld(gen, half, citySubPads)`), `PowerCitySubs.ts` (`CitySubId`).
- Check: `power-route-check` ALL OK (14 line, 35.8 km, 200 tower), `power-mesh-check` ALL OK (16627 cable piece), `power-tree-check` ALL OK (gach buffer notun line-eo), `power-city-check` ALL OK.
- NOT RUN: typecheck / build, game-e dekha. City-main-e shudhu terminal tower thakbe (site-er moto, gantry / substation mesh P4d-te).
- 33 kV (city-main -> 3 distribution sub) ekhono nai: notun 33 kV tower / cable class lagbe (LAYOUT, mesh), tai alada step P4b2.
- Router change-er karone `PowerRoutesData.ts` / `docs/power_routes.json` abar toiri.

### Step P4b2 (29 Nov): 33 kV line (city-main -> 3 distribution substation)
- Notun class `MV` (33 kV): span 160 m (max 220), height 18 m, 3 conductor delta (2 cross-arm-e + 1 upore), earth wire nai; sojasuji-te single steel pole, bend / shesh-e chhoto lattice tower. Code: `PowerNetwork.ts` (`Kv` = 230 | 132 | 33), `PowerCables.ts` (`LAYOUT[33]`, `shapeOf`, `baseHalf`), `PowerMesh.ts`, `PowerRouter.ts` (arm 2.2 m), `PowerTreeClear.ts` (33 kV gach buffer 12 m prottek dike).
- Notun line: city-main-se 573 m (5 tower), city-main-e 1593 m (13 tower), city-main-sw 1771 m (18 tower). Total 39.7 km, 235 tower, 17 line. Boro line-gulor route ager moto.
- Bhul dhora porlo: substation pad-er ghurano (yaw) router / no-go / check-e tin rokom chhilo. Ekhon ek niyom (`citySubYaw`, `citySubLocal` in `PowerCitySubs.ts`): InfraSite-er moto frame, gate = local +z, pad 70 (local x) x 50 (local z). Tai 4 substation-er jayga / gate-er dik bodle gese (uporer list).
- Check ALL OK: route (17 line), mesh, tree, city. NOT RUN: typecheck / build, game-e dekha. Substation-e ekhono shudhu terminal tower; gantry / mesh P4d.

### Step P4c (29 Nov): 11 kV single pole line, city-e substation theke road-er pashe
- User-er decision: shudhu E substation (age test-er jonno); transformer ar pole-e street light porer step (P4d / P5-er age); "real world engineer-er moto".
- Ki hoy: city-e (1160, 40) theke 346 m-er moddhe kono road nai (P4a-er "75 m road kache" asole rail chhilo), tai line age sojasuji lead-in diye R2-19 (collector)-e jay, tarpor road-er EK pashe (shoulder-er 1.5 m baire) R2-19 + R2-18 hoye shohor-er kinara (centre theke ~614 m) porjonto. Nodi (~70 m jol) EK span-e, dui paar-e uchu (12.1 m) twin pole. Transmission line (thermal-grid) -er niche diye jay, gap 25 m.
- Pole: ~45 m por por, bend / shesh / nodi-pole = twin pole, 3 conductor (2 cross-arm-e + 1 pole-er matha-e, pin insulator), earth wire nai. HEIGHT (user bollo age-er ta kom: pole 9.2 m / cable 6.1 m): ekhon pole matha 11 m, nichu cable 9 m, upor-er cable 11.4 m (`PL.height` 12, `LAYOUT[11]`); nodi-pole matha 14 m (`PL.crossHeight` 15). Cable-er kom-pokkhe 5.5 m uporey niyom ager moto.
- Code: `src/power/PolePlanner.ts` (notun, pure maths), `scripts/power-pole-check.ts` (notun), `src/power/PoleLinesData.ts` (GENERATED, 22 pole bhora) + `docs/power_pole_e.json`, `PowerNetwork.ts` (`PL`, `Kv` = ... | 11, `POLE_FEEDERS`), `PowerCables.ts` (`LAYOUT[11]`, `shapeOf`), `PowerMesh.ts` (11 kV pin insulator, slim pole, twin pole), `PowerManager.ts` (pole line-o ankhe, `Q.polePowerDist`), `PowerTreeClear.ts` (11 kV: 4 m gach-mukto), `PowerWorldAdapter.ts` (`terrainPoleWorld`), `Quality.ts` (`polePowerDist` 450 / 700 / 1000), `package.json` (`test:power-pole`).
- Check (sandbox-e cholano, ALL OK): `test:power-pole` (22 pole, 912 m, 0 warning, nodi 85 m span, 7 twin pole, sabche nichu cable 7.2 m, transmission line-er niche gap 20 m), `test:power-mesh` (218 span), `test:power-tree` (pole line-er 4 m gach-mukto strip-o dhora). Partial tsc (`--types ""`) power file-e error nai.
- NOT RUN: `npm run typecheck` (sandbox-e vite install hoy ni), game chalie dekha. Tomar PC-te: `npm install`, `npm run typecheck`, `npm run dev`.
- Dekhar jayga: nodir uttor par-e twin pole (1160, -158), dokkhin par-e (1160, -243); line tarpor R2-19 road-er pashe pochchim dike (x 1117 .. 612, z ~ -298 .. -42).
- Shimabodhota: shudhu city-e feeder; pole-er collider slim cuboid; pole-er opor light / transformer nai.

### Step P4c2 (29 Nov): baki 3 substation (city-se, city-sw, city-main) -- TRY KORA HOYECHE, ekhono PASS NOY, game-e shudhu city-e ache
- `POLE_FEEDERS`-e 3 ta joga diye `test:power-pole` chalano hoyechilo. city-e ALL OK thake, baki 3 ta-te planner-er shomossha (tai game data-te dhukai ni, `POLE_FEEDERS` abar shudhu city-e):
  - city-se: R2-43 road-er 152 m-er por chain thame (shohor-er kinara theke 924 m dure, road-er shesh), `walk()` onno road-e jete pare na. Upore 33 kV (city-main-se) line-er niche diye jay, gap 3.1 m.
  - city-sw: nodi 134 m span (limit 110 m), ekta pole plot / pad-er bhetore, 2 pole 12 m dure, 33 kV (city-main-sw) cable-er upor diye jay (gap -1.4 m: 11 kV 33 kV-er niche thakte hobe).
  - city-main: highway R6-5 junction-e `no valid corner pole` warning, pole road-er bhetore (-21 m) ar 2 pole 0 m dure; line 929 m dure e thame.
- Kaj baki: `PolePlanner.walk()` junction / road-shesh-e onno road-e jaoa, fallback pole invalid jayga-e na boshano, 33 kV crossing-e pole-er height / jayga. Ek ek substation ek ek chat-e (prothome city-se).
- `power-pole-check.ts`: crossing check ekhon pole-er asol height diye (age sob-cheye uchu pole dhore hoto), ar 33 kV-er niche kom-pokkhe 2.5 m, boro line-er niche 5 m.
