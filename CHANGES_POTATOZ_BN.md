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
