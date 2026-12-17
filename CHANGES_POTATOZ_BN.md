# Potato Z (notun gari) - 2026-12-17

Blender model (Untitled.glb) theke notun alada gari **Potato Z** (`id: 'potatoz'`). Ager `potato` gari ager moto-i ache.

## Ki ki bodlalo
- `src/vehicles/PotatoZData.ts` (NOTUN, generated): GLB er geometry + material (body, wheel alada). Hat diye edit korona.
- `tools/potatoz/make_potatoz_data.py` (NOTUN): GLB -> PotatoZData.ts converter. Blender theke notun export dile:
  `python3 tools/potatoz/make_potatoz_data.py Untitled.glb src/vehicles/PotatoZData.ts`
- `src/vehicles/VehicleModel.ts`: `potatoZ()` builder (body parts damage stage soho, 4 ta wheel game er suspension/steer/spin e).
- `src/vehicles/VehicleSpec.ts`: `POTATOZ` spec (4.45 m, wheelbase 2.95, tyre R 0.41), `SPECS`, `SPEED_BOOST`.
- `src/vehicles/VehicleLights.ts`: potatoz lamp position.
- `src/core/Engine.ts`: N menu te "পটেটো জেড".
- `scripts/potatoz-test.ts` (NOTUN): headless physics test (`npx tsx scripts/potatoz-test.ts`) - ALL PASS.
- `tools/potatoz/check/entry.ts` (NOTUN): browser render check harness.

## Jene rakho
- Gari ta **open roadster**; seat, dash, steering wheel model er nijer (static). Game cockpit (live speedometer, ghurano steering wheel) ekhono nai.
- Default rong: Russet Bronze. N menu viewer theke rong bodlano jay (`Potato_Skin` material).
- Seat hips y=1.02 m, scale 0.85, driver eye y=1.5 m: game e boshe dekhe tune korte hobe.
- Door nai (model e nei).

# v2 (2026-12-17): speed real game er moto + high-speed steering fix

## SPEED_BOOST (VehicleSpec.ts) - ager ×2 chilo
| Gari | Ager top | Notun top | Boost |
|---|---|---|---|
| sedan | 288 | ~201 km/h | ×1.4 (GTA V stock car 210-222) |
| jeep | 271 | ~155 | ×1.15 |
| hypercar | 542 | ~406 | ×1.5 (Forza hypercar 400-490) |
| evhypar / potato | 466 | ~396 | ×1.7 |
| potatoz | 491 | ~417 | ×1.7 |
| suprim | 488 | ~390 ground | ×1.6 |
| bus | 150 | ~150 (Bangladesh e bus 150 porjonto jay, tai ager moto) | ×2 |
| rickshaw | 140 | ~53 | ×1.2 |
| auto | 103 | ~57 | ×1.1 |
| evbike | ×1.5 | ×1 (~300) | |
| tank | ×2 | ×1 (~70) | |
Opor e na thaka: pickup, tractor, combine, truck, tanker, ambulance, firetruck (job/mission er jonno ager moto).
Aro druto/dhire chaile `SPEED_BOOST` er ek ekta number bodlaw.

## Steering (Vehicle.ts)
Minimum lock (0.05 rad = 2.9°) ager moto sob speed e fixed chilo. Ekhon 130 km/h er upore 1/v² hishabe kome.
Test (1 s full left): hypercar 400 km/h ager: 108°/s yaw + ulte gelo (upY -0.95), notun: 14°/s, stable.
Potato Z 300 km/h ager: ulte gelo, notun: 18°/s stable. 100 km/h er niche kono poriborton nai.

## Scripts
`npx tsx scripts/speed-measure.ts` (speed + lock angle per gari; IDS=sedan,hypercar chaile), `npx tsx scripts/steer-compare.ts`.

# v4 (2026-12-17): smooth steering, option C (Vehicle.ts)
Constants at the top of Vehicle.ts: `CAR_GRIP_G = 1.7` (ager 2.3), `STEER_WIND_S = 0.19` (ager 0.12), `STEER_RETURN_S = 0.12` (ager 0.08). Minimum lock 0.037 rad (ager 0.05) - 1.7 g er sathe milano.
Aro sharp/naram chaile ei 3 ta number bodlaw. Bike (balance) ar skid (tank) er steering ager moto.

| Sedan | Ager | Ekhon |
|---|---|---|
| 60 km/h turn radius | 12 m, 2.3 g | 17 m, 1.7 g |
| 100 km/h turn radius | 34 m, 2.3 g | 47 m, 1.7 g |
| 60 km/h yaw rate | 77 deg/s | 57 deg/s |
| Steer er por 90 % turn | 0.15-0.18 s | 0.22 s |
Low speed (rickshaw 3 m, sedan 5 m, bus 11 m radius) ager moto. 400 km/h e 1 s full steer: 5 deg, stable.
Scripts: `scripts/turn-measure.ts` (radius/g), `scripts/turn-response.ts` (response time).

# v5 (2026-12-17): option C ULTA kora hoyeche
Option C (grip 1.7 g, response 0.19 s) steering ke aro dhire korechilo, kintu player er feel chilo "turn nite time lage". Vehicle.ts ager (v3) value e firano: `CAR_GRIP_G = 2.3`, `STEER_WIND_S = 0.12`, `STEER_RETURN_S = 0.08`, minimum lock 0.05 rad (130 km/h er upore 1/v^2). Speed (SPEED_BOOST) ar Potato Z er change ager moto.
Check kora hoyeche: keyboard A/D input e kono smoothing nai (VehicleManager: steer = +-1), touch wheel full lock = 110 deg. Camera heading follow rate 3.2/s (VehicleCamera.ts line ~162) - sondeho: camera dhire ghurle view e turn dhire mone hoy.

# v6 (2026-12-17): SHARP turning (arcade, jemon real game gulo)
Vehicle.ts (top constants): `CAR_GRIP_G` 2.3 -> **3.2**, `STEER_WIND_S` 0.12 -> **0.06**, `STEER_RETURN_S` 0.08 -> **0.05**, notun `CAR_LOCK_V0` 34 -> **48** (high speed e beshi lock). Minimum lock grip er sathe scale kore.
VehicleCamera.ts: camera heading follow 3.2 -> **5.5**/s (side view 2.2 -> 3.5), view dhire ghurar jonno.
| Sedan | v3/v5 | v6 |
|---|---|---|
| 60 km/h radius | 12 m | 9 m |
| 100 km/h radius | 34 m | 25 m |
| steer er por 90% turn | 0.15-0.18 s | 0.12 s |
| 60 km/h e ghurar speed | 77 deg/s | 107 deg/s |
Test: kono gari ulte jay ni (sedan, jeep, pickup, bus, rickshaw, hypercar), 400 km/h e 1 s full steer: 10 deg, stable. Bike/tank ager moto.
Aro sharp/naram: `CAR_GRIP_G`, `STEER_WIND_S`, `CAR_LOCK_V0`, ar camera rate.
