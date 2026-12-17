# HANDOFF: vehicle turning feel (EVCity)

Goal: every vehicle should turn like the reference video: smooth turn-in, a sharp but smooth arc, speed loss in a hard bend, a little lean.
Rule from the user: fix only this, for all vehicles, no extra features. Tell what was NOT checked (game not run in a browser).

## Order of steps
1. DONE (EVCity_VehicleTurning_v1.0.zip): player-driven cars (smooth steering, grip per tyre, scrub, lean) + EV bike lean limit. See CHANGES_VEHICLE_TURNING.md.
2. NEXT: user plays and says how it feels (too slow / too heavy / OK). Tune ONE constant at a time (list in CHANGES_VEHICLE_TURNING.md).
3. AFTER THAT: AI traffic cars at junctions (src/traffic/AIDriver.ts, pure pursuit, look-ahead 4.5 + 0.9 v m, its own lock formula with v/16). They were NOT changed.
   Measure their radius through a junction first (scripts/ai-junction-audit.ts), then fix only what measures wide.

## Where
- Steering, scrub, lean: `src/vehicles/Vehicle.ts` (constants after `CAR_LOCK_V0`; steering block in `fixedUpdate`; lean in `syncModel`). CRLF line endings: keep them.
- AI cars and scripted tours use the old direct steering (`smooth` flag = no balance, no skid, `ai === null`, `tourInput === null`).
- Test: `scripts/turn-radius-test.ts` (needs `--import ./scripts/_dom-stub.ts`, a fake `document` for the model code).
- Setup for tests: `npm i three@0.186.1 @dimforge/rapier3d-compat@0.21.0 tsx @types/three --no-save`, then run from the repo root.
