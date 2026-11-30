# SHIPS SH-3a: ship sea theke ashe, berth e dhoke, chole jay (EVCity_Ships_SH3a_v1.0)

Game e ekhon ekta passenger ferry chole: container quay er purbo pranto (x ~2128, quay er sathe lage).
Cycle: berthed (180 s) -> unberth (sidestep) -> pivot (basin e ghure) -> depart (sea) -> away (90 s) -> approach -> sidestep -> berthed ...
Game shuru hole ferry quay te thake.

Notun file:
- src/ships/ShipPath.ts: way point theke smooth path (kon e arc).
- src/ships/ShipTraffic.ts: schedule state machine (speed limit: sea 16 kn, harbour 3 m/s last 700 m; brake aDec 0.1; sidestep 1 m/s; pivot 0.06 rad/s). onPhase callback (gangway/cargo porer step e).
- src/ships/ShipRoutes.ts: ferryRoute(): breakwater mole er purbo pranto ar oil jetty er majh diye ashe (x 2260), z 3100 line e pashchim e, stop x 2128, tarpor 137 m sidestep quay te (port quay, starboard door quay er dike).
- src/ships/ShipManager.ts: game glue (world root e absolute coordinate, halka heave/roll, 2600 m er dure draw hoy na).
- src/ships/index.ts
- scripts/ship-route-test.ts: npx tsx scripts/ship-route-test.ts

Changed: src/core/Engine.ts (4 line: import, field, create after spawnBoats, update + dispose).

Test: route er niche shob jayga e pani >= draft + 2.5 m (min 7.4 m), full call, top speed 8.2 m/s, max acceleration 0.15 m/s2. tsc pass.

Ekhono nai: ship er bhitor game e dhuka (cholar jahaj er opor hnata = SH-3b), gangway, cruise er berth (notun platform lagbe), container/bulk/tanker ship.
Note: purono static box ship (container, bulk) ager moto thake; oder dynamic version porer step e.
