# HANDOFF: vehicle weight feel (EVCity)

Rule: fix only this, for ALL vehicles, no extra features. One micro-step per chat; after each step a changed-files zip, then STOP and wait for OK.
Game NOT run in a browser: feel is judged from headless numbers only.

## Order of steps
1. DONE (EVCity_WEIGHT_changed_v1.0.zip): measure only (`scripts/weight-feel-test.ts`).
   CORRECTION (found in step 2): the v1.0 test measured roll wrongly (always 0.00). Real baseline roll existed but was far too stiff: sedan ~0.65 deg/g, bus ~1.5 deg/g (real cars 4-6, bus 6-8).
2. DONE (EVCity_WEIGHT_changed_v1.1.zip): physical body roll + load transfer (`src/vehicles/Vehicle.ts`, constants `ROLL_*` after `SCRUB_K`).
3. DONE (no code change): bend grip kept as is (user decision). Pitch kept: dive/squat already 2-3 deg/g.
4. DONE (EVCity_WEIGHT_changed_v1.2.zip, test script + this file only, Vehicle.ts unchanged from v1.1): AI traffic cars checked.
   AI cars are the same `Vehicle` class (`car.ai = new AIDriver(...)`) and the roll block in `fixedUpdate` is NOT gated on player control, so v1.1 roll already applies to them.
   Measured with the AI steering path (`AI=1 ... weight-feel-test.ts`): sedan roll 4.6 deg, bus 7.9 deg in a full-lock bend (real AI bends are far gentler).
   NOT applied to AI on purpose: smooth critically damped steering, per-tyre grip, cornering scrub (all gated by `smooth` = no AI). They change how fast the AI steers; lane keeping could not be tested here.
5. Same-before/after checks: vehicle-test 9 old failures, bike-test 2, crash-feel-test 3, vehicle-use-test 4 (all identical to the original Vehicle.ts; no new failures), taxi-test ok, rollover-roof-test ok.
   NOT finished in 110 s (both versions, so no comparison): station-ride-test, carjack-test.

## Step 2: what changed (Vehicle.ts only, CRLF kept)
- Extra roll torque about the nose axis = filtered lateral g (capped at 1 g, ~0.25 s filter) x roll stiffness of the springs (m x stiffness x sum wheel x^2) x extra deg/g.
  Extra deg/g: cars 2.5, heavy (> 5000 kg) 3.5, hypercars/sport (frictionSlip >= 13) 1.0. The springs carry it, so the outer wheels get more load.
- Only for 4+ wheel cars (not bike, tracks, 3-wheelers), on the ground (>= 3 wheels, upright). Capped at 1 g because 2.7 g of roll torque flipped the sedan in a test.
- The v1.0 visual-only lean is switched off (the model follows the body now, so it would double).

## Run
`npx tsx --import ./scripts/_dom-stub.ts scripts/weight-feel-test.ts [ids]` (env KMH=60), `scripts/turn-radius-test.ts` as before.
Tune ONE constant: roll too small/large -> `ROLL_DEG_PER_G*`; roll stops growing at -> `ROLL_MAX_G`; roll-in speed -> the `4 * dt` filter in `fixedUpdate`.
