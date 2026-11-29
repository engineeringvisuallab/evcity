# HANDOFF - natural gas field (EVCity)
One micro-step per chat. Zip of changed files only. Replies in Bangla.

## Place (fixed by the user: keep the place, design it nicely)
- Engineering area `eng-gasfield` (src/city/EngineeringZones.ts): x -3650..-3150, z 2200..2650, ground 'land'. Resource group colour #6d4c41, minimap mark 'N'.
- Ground: west part flat 24.3 m (it is the South-West Farm, levelled by farmPads), rises to the east (east side 27-35 m, north-east corner 46 m). No water. Highway R4-7 touches the area's east / north-east edge, collector R2-8.1 runs ~90 m south of it (the gate is on the south edge).
- Pad: InfraSites 'gas', centre (-3462, 2425), rect local x -150..150, z -165..165, lift -3.573 (floor 24.32 m = farm level), blend 30. The pad is 8 m east of the first try so the farm column x -3696 keeps full 96 m fields.

## Local frame of the model (src/engineering/resource/gas-field/index.ts)
x east, z south, floor 0, entrance south (+z). Main road x -5..5 (whole length), cross road z 68..78 (x 5..145).
Zones (GAS_ZONES): wells (-80,-55) 120x190; process (85,15) 120x90; storage (85,-100) 120x90; gate (-72.5,120) 125x70. South-east corner (x 10..150, z 85..155) is free gravel (parking, GAS-5).

## Steps
- GAS-1 DONE: pad, roads, zone slabs, labels, 5-stop tour, farm fields regenerated (`npm run gen:farm`), `npm run test:gas`.
- GAS-2 DONE: well field (src/engineering/resource/gas-field/wells.ts): WELLS W1..W6 (2 x 3, x -110/-50, z -115/-65/-15), RIG_PAD (-80, 18, 44 x 30), gathering header x = -28 from z -115 to 30 (HEADER_END_Z), isolation valve z 22. Gas pipe kind `gas`, flow dots 0xffe9a0.
- GAS-3 DONE: processing (src/engineering/resource/gas-field/processing.ts): rack over the road (RACK_Y 7.5), SEP (45,30), TEG tower (80,30), REBOILER (80,48), CANOPY (120,30) with 2 compressors z 27/33, COOLER (125,-8), discharge header x 126. Condensate line ends (45,-28), sales gas line ends (126,-28), both with an isolation valve.
- GAS-4 DONE: storage (src/engineering/resource/gas-field/storage.ts): DIKE x 30..70 z -135..-80, tanks T-201 (55,-120) T-202 (55,-98), METER (126,-68) 14 x 16, PIG (131,-118), KO_DRUM (140,-129), FLARE (140,-141) 35 m, EXPORT markers z -118 from x 160 to 300 every 28 m (buried, uses opts.groundY). The flame is plain meshes named 'fx' (no PointLight).
- GAS-5 DONE: gate + office (src/engineering/resource/gas-field/office.ts): GATEHOUSE (-14,150), ADMIN (-100,120) 2 floors, CONTROL (-60,120), FIRE_TANK (-125,96), PUMPHOUSE (-105,96), fire main z 81.5 with 8 HYDRANTS, PARKING x 14..80 z 92..150 with CARS, WINDSOCK (12,160), ASSEMBLY (-22,160), 13 LIGHTS.
- GAS-6 DONE: access.ts (DRIVE x 0 z 163..316 draped, GATE z 225 posts, BAY apron x 5..30 z -98..-80, LOAD_ARM (22,-98)) and activity.ts (Mover timeline class, TANKER_ROUTE, PICKUP_ROUTE, 7 WORKER_ROUTES, GUARD). Lanes (left-hand): north-bound x -2.5, south-bound x +2.5, cross road east-bound z 70.5, west-bound z 75.5. No collision for moving things.
- GAS-7 DONE: final checks only (no code change): optimizer merges 1017 -> 283 meshes and keeps the 48 moving ones; minimap and Tour menu pick the site up from InfraSites / registry; Bangla area name already in i18n/bn.ts.

## Done. Ideas for later (not requested)
- Join the access drive to the real road network (now a visual strip ending 6 m before collector R2-8.1).
- Collision for the moving tanker / pickup, a second loading bay, more wells, a gas flare light (PointLight) if the frame rate allows.
- Tour voice: stops use inline English text (narrationLang 'en'), like the other sites.

## Rules learned
- Every InfraPlacement needs a registered InfrastructureDef (engineering/index.ts) or InfraManager breaks.
- engineering-tour-test needs >= 5 tour stops per site.
- A pad's `near()` blocks farm cells: after moving a pad run `npm run gen:farm` and check the field table diff.
- Pad floor = median NATURAL ground; where a farm circle overlaps the pad the final ground is the farm level, so use `lift` to match it.
- Moving things (vehicles, people) are plain meshes moved by `every(anim, ...)`; they have no collision. Use the `Mover` class (activity.ts) for any new route; routes are tested to stay clear of solids.
- Known old FAILs (not ours): eng-zones-test campus / automation / tech-park, infra-test 'a road touches the pad area', farm-test overlaps, tsc errors in src/agro.
