# Speedboat: real wake (dheu), 250 km/h, AI pilots in the sea (30 Nov 2026)

- Speed: `BoatSpec.ts` power 900 kW, thrustStatic 14 kN, rudderSpeed 70, steerRadius.v2 0.11, new downforce / downforceZ / fastDamp; `Boat.ts` adds v^2 downforce + speed-stiffened roll/pitch damping. Test: top ~253 km/h, 0-100 in 2.3 s, roll < 5 deg.
- Wake (NEW `src/boats/WakeRibbon.ts`): ribbon mesh behind the bow, real height field on top of the Gerstner sea: hull trough, berms, two Kelvin arms (~19 deg) with cross waves that spread and fade, foam. Water is no longer just "parting". `WaterMaterial.ts` exports `SharedSky` so the wake uses the same sky/sun. `Boat.ts` owns `ribbon`.
- AI (NEW `src/boats/BoatAI.ts`, `BoatManager.ambient`): up to 4 people in speedboats appear on open deep sea 120-250 m from the player, cruise (each with own throttle), look ahead, turn from shores, slow down, back off if stuck, removed beyond 700 m. Player cannot enter them (F ignores AI boats).
- Test: `npx tsx scripts/boat-250-test.ts` ALL OK; `boat-test.ts` limits updated for 250 km/h.
- NOT checked in a real browser (only tsc + headless). Look in game: wake brightness, AI spawn frequency, other boats do not ride the wake yet (`ribbon.heightAt` is ready).
