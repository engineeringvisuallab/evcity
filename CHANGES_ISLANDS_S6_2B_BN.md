# CHANGES_ISLANDS_S6_2B_BN.md - island boro kora + cliff island er top hata-chola-joggo (30 Nov 2026)

User er kotha: (1) rock mountain (17, 27, 28, 29) er top ato uchu-nichu je hata chola jay na, gach er majhe kalo gorto; (2) kisu island onek choto, boro koro.

## Shomossa 1: cliff top
Karon (SeaIslands.ts, kind 'cliff'): `top = ridged(...)` ar `lip` er `fbm(x*0.03)` (33 m wavelength e ~25 m uchu-nichu) + shader er rock slope > 0.10..0.26 ar height > 250 m e rock.
Ki bodlalam:
- EDIT src/terrain/SeaIslands.ts (cliff branch + notun `cliffBumps`): ridged noise BAD. Top = soft fbm (wavelength ~900 m, amplitude 22 % of (peak - wall height)) + 2 ta smooth gaussian pahari (spine er 35 % ar 70 % e, uchuta = peak - wall height). Lip noise (freq 0.012, 6 %) shudhu coast er kache, wallW + 220 m er moddhe fade out. Wall (wallW m, 80+ deg) ager moto; ledge shudhu wall e. Peak ager moto (17: 256, 27: 186, 28: 313, 29: 148 m).
- EDIT src/terrain/TerrainMaterial.ts: `CLIFF_GLSL` (SEA_ALL_ISLANDS er kind 'cliff' theke generate kora capsule mask, uniform lage na) + `cl` mask. Rock mountain e: rock shudhu slope 0.26..0.38 (~45-52 deg) e, height-er rock (250 m+) ar snow bondho, dry straw kom, olive grass beshi. Onno island (hilly 14 / 21 / 25 ...) er shader hubohu ager moto.

## Shomossa 2: boro island
- EDIT src/terrain/SeaAllIslands.ts: 17, 25, 27, 28, 29 er paths / wobble / coreW notun (final coordinate). 22 (mangrove) boro hoy ni, shudhu path + creek + shallows 450 m dokkhin e shorano (28 er jonno jayga). 28 ke E-W lomba kora, wobble 110 (230 hole cliff top e steep spike hoy).
- Test measure (land >= 0.6 m, sea-all-islands-test):
| Island | Ager km2 | Target | Notun km2 |
|---|---|---|---|
| 17 | 2.38 | 6 | 6.09 |
| 27 | 1.32 | 5 | 5.04 |
| 28 | 1.31 | 6 | 5.96 |
| 29 | 1.21 | 4 | 3.92 |
| 25 | 2.17 | 5 | 4.76 |
| 22 | 3.12 | 3 | 3.13 |
- Island 22: test e ager-i 3.1 km2 chilo (dry >= 1.5 m ongsho 2.0 km2, >= 2.5 m 1.3 km2; mangrove peak 4.4 m), tai boro kora hoy ni. Dry ongsho beshi chaile alada kore barate hobe.
- Kono chain / sand island (15, 19, 23, 24) soranor lagey ni. City island 14 / 18 / 20 / 26, Island 15 / 16 / 19 / 21 / 23 / 24 KONO CHANGE NAI.

## Test (shotti run, ei session e)
- `tsx scripts/sea-all-islands-test.ts` ALL PASS. Notun check: 6 ta island er land km2 >= 93 % of target; boro island gulo (17 / 22 / 25 / 27 / 28 / 29) er sathe onno island er gap >= 100 m; cliff top: wall er upor 60 m bhitore (top = height >= 0.6 x wall height, wall er niche er 0-1 m beach apron inland na) 17 / 27 / 28 / 29 te 100 % cell slope < 20 deg (ager 72 / 89 / 57 / 96 %), max slope 19 / 12 / 19 / 9 deg (< 30), kono sudden slope spike nai. Coast wall max 81-86 deg (>= 70). `want` peak update: 17: 220, 27: 165, 28: 285, 29: 130. Core theke >= 750 m (ekhon 950 m), map edge >= 300 m, old square + south sea + blend 13000 random point IDENTICAL, kono island jol er niche na.
- `island-wildlife-test` ALL PASS (test er 2 ta "open sea" point (6200, 4800), (-9500, 16000) ekhon island er bhitore, tai (6000, 3000), (9000, 9000) kora hoyeche), `sea-all-test`, `sea-south-check`, `sea-minimap-check`, `map-limit-test` ALL PASS, `island-bridge-ground-check` ALL PASS, `island-link-ground-check` 8 PASS 0 FAIL.
- `tsc --noEmit`: shudhu `vite/client` types nai (node_modules nai) ei ek ta error; SeaIslands / SeaAllIslands / TerrainMaterial e kono type error / unused nai. Tomar machine e `npx tsc --noEmit` chalao.
- NOT run: `scripts/sea-airport-test.ts` (three.js lage, ei session e nai), `npm run build`, GLSL game e dekha (shader syntax ami generate kora string dekhe check korechi, GPU te compile dekha hoyni), FPS, phone.

## Animal
`ISLAND_KIND_HABITAT` ager moto. Animal spawn player er kache ring e + global cap, tai boro island e total animal er sonkhya bare na (shudhu beshi jayga). Cliff island e ekhon puro top e hata jay (ager steep top e animal chilo na): goat / sheep / deer / rabbit puro top e. Cap bodlayni.

## Jante hobe
- Wall er niche (sagor er upor) 0-1 m choura beach apron ache (~80 m): eta land (h > 0.6) hishebe dhora hoy, tai "coast theke inland" metric e wall cell dhukey jay. Test e top = wall er upor.
- Notun cliff island (17 / 27 / 28 / 29) er upor gach / ghas ager moto nai (age shader e olive grass), alada step.
- Island 25, 22 er shared terrain / minimap e notun shape ashbe (minimap whole picture auto).
- docs/sea_all_plan.png notun (shotti scan theke).
