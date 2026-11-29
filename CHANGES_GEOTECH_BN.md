# Geotechnical Engineering Site (G1 - G4, sob ekshathe)

Jayga: engineering area `eng-geotech` (steep hill, west of the map). Pad 240 x 170 m at x -4160, z -1350 (yaw 0), grading skirt 110 m, entrance east, east gate z -1350.
Placement ta game er asol terrain scan kore thik kora (scripts/geotech-find-pad.ts): ei pad e cut/fill soborcheye kom (median floor theke ~38 m).

## Ei file gulo project er same path e paste koro (purono file replace hobe, NOTUN likha file notun)
- package.json                                        ("test:geotech" script)
- src/city/EngineeringZones.ts                        (east gate of eng-geotech)
- src/engineering/InfraSites.ts                       (id 'geotech' + placement)
- src/engineering/index.ts                            (register geotechDef)
- src/engineering/civil/index.ts                      (export)
- src/engineering/civil/geotech/index.ts              (NOTUN: site shell, labels, 13-stop tour)
- src/engineering/civil/geotech/parts/helpers.ts      (NOTUN)
- src/engineering/civil/geotech/parts/drilling.ts     (NOTUN: Z1)
- src/engineering/civil/geotech/parts/insitu.ts       (NOTUN: Z2)
- src/engineering/civil/geotech/parts/slope.ts        (NOTUN: Z3)
- src/engineering/civil/geotech/parts/foundation.ts   (NOTUN: Z4)
- src/engineering/civil/geotech/parts/lab.ts          (NOTUN: soil lab)
- scripts/eng-zones-test.ts                           (geotech pad ta nijer area er bhitore)
- scripts/geotech-test.ts                             (NOTUN: test)
- scripts/geotech-find-pad.ts                         (NOTUN: jayga khujar helper)

## Ki ache (local metre: x east, z south, pad centre = origin)
- Entrance road, parking, street light, gatehouse, site office
- Z1 drilling yard (x -97..-27, z -70..-20): SPT tripod rig (hammer drop animation), water tank + mud pump, soil profile column, core trays, casing rack
- Z2 in-situ (x -97..-27, z 20..70): CPT truck (push head animation), plate load test, data hut
- Z3 slope + walls (x -12..68, z -70..-20): unstable slope (crack, slip arc, instrument), soil nail wall, cantilever retaining wall (cross section at south end), total station
- Z4 foundations (x -12..68, z 20..70): glass soil bin (footing, raft, pile), trial pit model
- Soil lab (x 81..103, z 32..48): sieve shaker (shakes), balance, liquid limit, direct shear, triaxial, consolidation, oven, tube shelves, Proctor table, desk
- Tour: 13 stop (English narration)

## Ami ja chalaiyechi (ei sandbox e, headless)
- eng-zones-test: geotech nijer kono FAIL toiri kore ni. 4 ta FAIL (eng-campus, eng-automation x2, eng-tech-park) ORIGINAL zip e-o ache, geotech er na.
- geotech er terrain / gate / fence / road checks: shob PASS (pad + skirt area er bhitore, jol nai, main road nai, fence e 30 m gate, cut/fill 37.7 m).
- Shob notun file er syntax check.

## Ja chalate pari ni (three.js nei)
- Visual build (mesh, tour, animation) ar `npm run build` (type check). Code ta strict + noUnusedLocals mene likha, material nam gulo check kora.

## Janar moto
- Ei hill onek steep, tai pad er chardike boro cut/fill skirt (110 m) lage. Game e boro ekta bench-moto dekhabe. Ota chhoto korte hole site er size chhoto korte hobe.
- Trial pit asole ground e gorto na, slab er upor shoring model.
- Hammer, CPT head, sieve shaker nore; plate load / lab er baki jinish static.
