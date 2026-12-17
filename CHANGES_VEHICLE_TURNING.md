# CHANGES: vehicle turning feel (v1.0, 2026-12-17)

## Why
The reference video (a taxi taking a junction turn) shows a gradual turn-in, a smooth arc, some speed loss in the bend and a little body lean.
Measured in the headless physics test, our cars did the opposite: full steering lock in 0.06 s, yaw acceleration 26-30 rad/s2 (a jerk), 3.2 g
of grip for every car (rails), no speed loss in a bend. The EV bike was the only vehicle with a really wide radius (12.7 m at 30 km/h, 47 m at 60 km/h).

## What changed (all in `src/vehicles/Vehicle.ts`)
1. **Smooth steering (player-driven cars):** the wheel is wound by a critically damped spring (no jerk, no overshoot).
   `STEER_OMEGA = 20` rad/s at walking pace (80 % of lock in ~0.15 s), slower at speed (`STEER_OMEGA_MIN = 7`), back to centre 1.4x quicker.
2. **Grip follows the tyre:** `CAR_GRIP_PER_SLIP = 0.3` x frictionSlip, clamped 1.4-3.0 g (sedan 2.7 g, jeep 3.0 g, bus 2.4 g). Was 3.2 g for every car.
3. **Cornering scrub:** lateral acceleration above `SCRUB_FROM_G = 1.0` g costs speed: braking = `SCRUB_K = 0.3` x the excess. A hard bend at speed slows the car like in the video.
4. **Body lean (visual only):** the body leans out of the bend, 0.045 rad/g for cars, 0.06 for heavy vehicles (mass > 5000), 0.03 for hypercars. Physics unchanged.
5. **EV bike:** `BIKE_MAX_LAT_G` 0.62 -> 1.0 (45 deg lean): radius 7.8 m at 30 km/h (was 12.7), 29.7 m at 60 km/h (was 47).

NOT changed: AI traffic cars and scripted tour cars (they keep the direct steering they were tuned with), tanks (skid steer), Suprim flight/dive.

## Measured (headless, real Rapier, flat asphalt, full steer held 4 s, throttle holds speed)
| sedan | before | after |
|---|---|---|
| 30 km/h: 80 % yaw rate reached in | 0.05 s | 0.17 s |
| 30 km/h: max yaw acceleration | 26.0 rad/s2 | 12.2 rad/s2 |
| 60 km/h: max yaw acceleration | 29.8 rad/s2 | 10.0 rad/s2 |
| 100 km/h: max yaw acceleration | 18.6 rad/s2 | 4.4 rad/s2 |
| 60 km/h: speed after 4 s of full lock | 60 | 43 km/h |
| 100 km/h: speed after 4 s of full lock | 100 | 69 km/h |

Existing tests: `vehicle-test.ts` has the same 9 failures before and after (top-speed ranges etc., not caused by this change; no new failure).
`bike-test.ts` (its terrain stub was stale, fixed): 3 failures before, 2 after (hard braking and wall are old); "circle at 16 m/s" now passes.

## NOT checked
The game was not run in a browser, so the feel (and the visual lean) is judged from numbers only. If it feels too slow / too heavy, change one constant:
- turn-in too slow -> raise `STEER_OMEGA` (20 -> 26); too sudden -> lower it (20 -> 15)
- car slows too much in a bend -> lower `SCRUB_K` (0.3 -> 0.15) or raise `SCRUB_FROM_G`
- bend too wide at speed -> raise `CAR_GRIP_PER_SLIP`
- lean too much / too little -> `leanPerG` in `fixedUpdate`

## Tests
`npx tsx --import ./scripts/_dom-stub.ts scripts/turn-radius-test.ts [ids]` (env `SPEEDS=30,60,100`): radius, turn-in time, yaw jerk, speed loss per vehicle.
`npx tsx --import ./scripts/_dom-stub.ts scripts/bike-test.ts`
