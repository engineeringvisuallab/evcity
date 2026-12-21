# HANDOFF_RIVER_SOUTH_BN.md - dokkhin er nodi mohona choura (user 21 Dec 2026)
Obostha: RS-1 DONE (section 6). RS-2a user er "ok" er por.
Trace: `docs/river_south_trace.json` (top / bottom line, world x,z). Chobi: `docs/river_south_plan.png` (holud = road, magenta = rail).
Camera fit (screenshot X -69, Y 2091, Z 661): 33 point er 20 ta 10 px er moddhe, median 8.5 px. World e bhul dhoro +-15 m.
Scan: `npx tsx scripts/river-south-scan.ts`

## 1. User order
Screenshot er duta red line er majhe puratai nodi (sea theke purber rail bridge porjonto).

## 2. Mapa
- Width 270-300 m. Ekhon pani 75-95 m.
- Area 0.48 km2, ekhon pani 0.17 km2, notun khudte hobe prai 0.31 km2.
- Ei area r mati 0.7 - 28.5 m. Pani 0 - 4 m. MANE GOBHIR KATA lagbe (W1 er "kata na" niyom shudhu walkway r jonno chilo).

## 3. Ki pore ar ki korte hobe
| jinish | line er bhitore | kaj |
|---|---|---|
| M8 (boro road) | 412 m, level 20.8-21.5 | lomba bridge, level same, pier pani te |
| R4-20 | 356 m, level 16.5-20 | lomba bridge; 6% er moddhe ramp |
| R6-3 (baka road, matha ekhane) | 136 m | matha chhete south par e anbo (bridge na) |
| rail ring-south | 331 m, level 24.5-27.5 | rail bridge, level same |
| rail south-1 | 88 m, 27.5 | pier / span bodol |
| power tower 132 / 230 kV | 12 ta (grid-stp 4, grid-swtp 4, grid-mineload 3, renew 2; 1 ta common) | dui par e sorano, tar nodi par hobe |
| STP pad | 2% | line er kinar 10-20 m bakano, plant sorbe na |
| SWTP pad | 1% | oi; intake pani pay kina dekhte hobe |
| haate bosano building | 0 | - |
Fill building, gach: notun pani te ja porbe auto bad dite hobe (count kora hoy nai).

## 4. User er final decision (21 Dec 2026)
1. M8: ONEK UCHU lomba bridge. 2. R4-20: lomba bridge. 3. R6-3: matha chhete dokkhin par e.
4. Rail: duita line e rail bridge, STATION SORE JABE. 5. Tower: dui par e sorbe.
6. STP / SWTP: nodir par bakbe, plant sorbe na.

### Prostab (user number dey nai, bodlate parbe)
- M8 deck pani theke 30 m upore (ekhon ~21 m). 4% ramp hole dui pashe prai 225 m+ kore. RS-2 te M8 er jog (R6, ramp, Hatikamrul) er sathe milie dekhte hobe.
- R4-20: pani theke min 8 m, ramp 6% er moddhe.
- Station = `south-interchange` (350, 1450), nodir purbo matha r pashe (dhore neoa). South par er shukna jomi te sorbe; thik jayga RS-3 e scan kore. south-1, south-2, ring-south er platform / approach abar hobe.

## 5. Step (ek bar e ekta, tar por "ok")
| step | kaj | check |
|---|---|---|
| RS-1 | `UserRiver.ts` e dokkhin polygon, `BigWater.ts` e gobhir kata, sea r sathe jog | bigwater-test, tsc, build |
| RS-2a | M8 uchu bridge + dui pasher ramp | road-bridges-check, dhal |
| RS-2b | R4-20 bridge; R6-3 matha chhata | road-bridges-check |
| RS-3a | station sorano (`RailPlan.ts` STATIONS / LINES) | rail-plan-test, rail vs building / road |
| RS-3b | rail bridge south-1, ring-south | rail-mesh-test, clearance |
| RS-4 | 12 tower dui par e | power-route-check |
| RS-5 | STP / SWTP par bakano, fill building, gach, protection wall | site overlap 0% |
| RS-6 | puro check + user er game screenshot | |

Note: RS-1 er por RS-2 / RS-3 na howa porjonto road / rail er niche pani ashbe, pier / bridge thik dekhabe na (majhkhaner obostha).

## 5. Prothom screenshot er road mark (alada kaj, user er nischit kora baki)
Amar dhorona (camera X 345, Y 607, Z 195):
- X deya: nodir pase 6-lane er dokkhiner alada baka road ta bad.
- Baam er lomba red dag: oi road ta, station road theke boro road er junction porjonto.
- Daan uporer dag: baka road ta boro road e jekhane lage, sei mukh.
Lomba dag ar mukh er dag e KI korte hobe (bad / rakha / notun junction) bola nai. Na jene hat dibo na.

## 6. RS-1 DONE (21 Dec 2026)
- `UserRiver.ts`: `SOUTH_RIVER` (enabled, ramp 500), `SOUTH_RIVER_POLY` (trace), `southRiverDist`, `southRiverLevel`. `SOUTH_RIVER.enabled = false` -> ager world.
- `BigWater.applySouth`: shudhu mati nichu kore. Bed pani theke 5.6 m, bank 1:2; lines er baire 70 m er moddhe puron uchu pani notun level e name.
- `TerrainGenerator.sampleBuilt`: applySouth, plant pad (rect + 5 m) bad. Road / rail er mati-o kata hoy (bridge RS-2 / RS-3).
- LEVEL (section 2 er "pani 0-4 m" BHUL: scan shudhu prothom 8 ta level dekhachchhilo, ager nodir kichu ongsho 14-15 m). Ekhon: user river er matha e 14.9, 500 m e dhalu (gor 3%, max 4.5%), tarpor 0 = sea. User ke dhal dekhiye confirm korte hobe.
- Phol: line er bhitore 0.446 km2 er 99.3% pani; width 270-295 m; sea -> user river jora.
- Niche pani / mati kata: road M8, R6-3, R4-20; rail south-1, ring-south. Onno kono road / rail na. M8 / R6-3 / R4-20 er oi ongsho RS-2 porjonto bhanga thakbe (mati 22-29 m porjonto neme geche).
- Check: river-south-check ALL OK; river-reconnect-test ALL OK; road-bridges-check 10 PASS 0 FAIL; tsc ok; npm run build ok.
- bigwater-test FAIL: road centre 165 of 22960. RS-1 er AGEO fail chhilo (19). Baki 146 notun nodir road (M8 / R6-3 / R4-20) theke dhore neoa; RS-2 er por abar chalate hobe. Ager 19 er karon dekha hoy nai.
- Water-edge "deyal" (pani er pashe 1 m+ nichu shukna mati): 6 ta grid point baki.
- NOT verified: game e dekha (dhalu pani, boat, gach, bank er chehara, gari road e, tower pani te, FPS, minimap).
