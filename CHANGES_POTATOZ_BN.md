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
