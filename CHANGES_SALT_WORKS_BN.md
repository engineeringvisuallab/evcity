# Lobon (salt) factory - Solar Salt Works (2026-12-13)

## Kothay
- Engineering area `eng-salt`: x -2040..-1480, z 2300..3100 (south-west coast, sea dokkhin e).
- Pad 440 x 280 m, centre (-1760, 2500), floor 29.83 m (graded: ground 21..37 m). Gate uttor e, world x -1690.
- Sea pad theke ~320 m dokkhin e: shore pump station + pressure main diye pani uthano hoy.
- (Sea er dhar er flat jayga sea airport, tai ata noy. Road ar port ta bad diye ei jayga ta ekmatro fit hoy.)

## Ki ki ache (real life salt works er moto)
1. Sea Water Intake: shore pump station (2 pump, solar panel), suction pipe + screen, pressure main, surge tank.
2. Evaporation ponds: R1 -> P1 -> P2 -> P3 (3 -> 25 Be), sluice gate, rong badlay (nil, sobuj, pink).
3. Crystallizer beds C1..C4 + brine feed canal + transfer pump: salt crust, rows.
4. Harvest: harvester machine, kormi, tractor trailer (cholche).
5. Wash plant (saturated brine wash), screw, hydrocyclone, centrifuge, conveyor.
6. Stockpile: boro salt heap, front loader (cholche).
7. Refinery: crusher, bucket elevator, rotary dryer (ghure), screen, iodiser (KIO3), bagging, packet conveyor, silo.
8. Warehouse + dispatch apron + truck (2 ta cholche), weighbridge.
9. Admin office, quality lab, workshop, generator, bittern tanks (MgCl2), street light, fence + gate.
- Tour: 12 stop (English narration).

## Kon file
New: src/engineering/chemical/salt-works/index.ts, src/i18n/voice/salt-works.en.ts, scripts/salt-site-test.ts
Changed: src/engineering/InfraSites.ts, src/engineering/index.ts, src/engineering/chemical/index.ts, src/city/EngineeringZones.ts,
src/english/sites.ts, src/i18n/bn.ts, scripts/eng-zones-test.ts, scripts/site-optimize-test.ts, package.json

## Test
- npm run test:salt ALL PASS; tsc ok; eng-tour PASS (31 site); site-optimize ok (1224 -> 373 mesh).
- infra-test: salt floor 29.83, no road touch, no water in pad. eng-zones-test: salt FAIL nai (baki 3 FAIL ager).
- Game e chalie dekhi ni. Dekhte hobe: pad er cut/fill slope, pressure main er pipe slope e thik boshche kina, FPS.
