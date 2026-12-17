# HANDOFF: vehicle weight feel (EVCity)

Rule: fix only this, for ALL vehicles, no extra features. One micro-step per chat; after each step a changed-files zip, then STOP and wait for OK.
Game NOT run in a browser: feel is judged from headless numbers only.

## Order of steps
1. DONE (EVCity_WEIGHT_changed_v1.0.zip): measure only (`scripts/weight-feel-test.ts`).
   CORRECTION (found in step 2): the v1.0 test measured roll wrongly (always 0.00). Real baseline roll existed but was far too stiff: sedan ~0.65 deg/g, bus ~1.5 deg/g (real cars 4-6, bus 6-8).
2. DONE (EVCity_WEIGHT_changed_v1.1.zip): physical body roll + load transfer (`src/vehicles/Vehicle.ts`, constants `ROLL_*` after `SCRUB_K`).
3. NEXT (after OK): pitch check/tune only if needed (dive/squat already 2-3 deg/g, same order as a real car), then decide with the user whether bend grip (2-3 g, real ~1 g) should come down. NOTE: a lower grip limit (1.7 g) was tried on 2026-12-17 and reverted, the player found turning too slow.
4. After that: final before/after table (vehicle-test: old failures 9, bike-test: old failures 2, none new).
5. Only after OK: AI traffic cars (`src/traffic/AIDriver.ts`) the same way.

## Step 2: what changed (Vehicle.ts only, CRLF kept)
- Extra roll torque about the nose axis = filtered lateral g (capped at 1 g, ~0.25 s filter) x roll stiffness of the springs (m x stiffness x sum wheel x^2) x extra deg/g.
  Extra deg/g: cars 2.5, heavy (> 5000 kg) 3.5, hypercars/sport (frictionSlip >= 13) 1.0. The springs carry it, so the outer wheels get more load.
- Only for 4+ wheel cars (not bike, tracks, 3-wheelers), on the ground (>= 3 wheels, upright). Capped at 1 g because 2.7 g of roll torque flipped the sedan in a test.
- The v1.0 visual-only lean is switched off (the model follows the body now, so it would double).

## Run
`npx tsx --import ./scripts/_dom-stub.ts scripts/weight-feel-test.ts [ids]` (env KMH=60), `scripts/turn-radius-test.ts` as before.
Tune ONE constant: roll too small/large -> `ROLL_DEG_PER_G*`; roll stops growing at -> `ROLL_MAX_G`; roll-in speed -> the `4 * dt` filter in `fixedUpdate`.
