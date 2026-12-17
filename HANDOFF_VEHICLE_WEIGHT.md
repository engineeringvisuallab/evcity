# HANDOFF: vehicle weight feel (EVCity)

Rule: fix only this, for ALL vehicles, no extra features. One micro-step per chat; after each step a changed-files zip, then STOP and wait for OK.
Game NOT run in a browser: feel is judged from headless numbers only.

## Order of steps
1. DONE (EVCity_WEIGHT_changed_v1.0.zip): measure only. New `scripts/weight-feel-test.ts` (no game code changed). See findings below.
2. NEXT (after OK): physics weight transfer in `src/vehicles/Vehicle.ts` (roll + lateral load transfer first, then tune pitch only if needed).
3. Check: `vehicle-test.ts` (old failures 9, none new), `bike-test.ts` (old failures 2, none new), `turn-radius-test.ts`, `weight-feel-test.ts`: before/after numbers.
4. Only after OK: AI traffic cars (`src/traffic/AIDriver.ts`) the same way.

## Step 1 findings (headless, flat asphalt, 60 km/h)
- Yaw inertia (box formula in Vehicle.ts): sedan 2264 kg m2, real-car range ~1450-2800. NOT too low.
- Brake dive: sedan 2.56 deg at 11.7 m/s2. Throttle squat: 1.37 deg. Already present from the suspension, same order as a real car.
- Roll in a bend: 0.00 deg for EVERY car (physics). Only the visual lean exists (v1.0). No left/right load transfer.
- Bend grip: sedan 2.7 g, jeep 2.15 g, hypercar 3.0 g (a real taxi on road tyres ~0.8-1.0 g).

## Run
`npx tsx --import ./scripts/_dom-stub.ts scripts/weight-feel-test.ts [ids]` (env KMH=60)
