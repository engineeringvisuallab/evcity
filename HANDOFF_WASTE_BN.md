# HANDOFF: Integrated Solid Waste Management Facility (eng-waste)

Goal: build the next blank engineering site (chosen by the AI as design engineer after the Engineering Institute): `eng-waste` (environmental engineering: waste management, recycling), area x 0..400, z -2900..-2600. One step per chat, then STOP for OK. Banglish, short. Only changed files in the zip. Same code pattern as the campus (`src/engineering/education/campus`, HANDOFF_CAMPUS_BN.md).

## Why this area (W0 comparison, scripts/campus-site-check.ts with AREA=<id>, pad 300 x 200, road clear 30 m, edge 30 m)
- eng-steel (first choice): the 6-lane motorway M8 cuts across the whole area (NW to SE) and the ground climbs 20 -> 80 m; only 220 x 180 .. 275 x 150 pads fit, with 13-16 m relief. Dropped.
- eng-aerospace, eng-fire-safety, eng-rural: no pad fits (roads). eng-biomed relief 26 m, eng-geotech 69 m, eng-structures 10.7 m, eng-nuclear 13.5 m.
- **eng-waste: 25 places fit, relief 1.0 m (ground 19.4 - 21 m, all dry), no road inside, rail 119 m away.** R6-13 (id 17, half width 16 m) runs 25 m south of the area, so a short access drive is possible. Next best: eng-transport (relief 6 m).

## W0 result (done 2026-11-29, waiting OK)
- Roads near: R6-13 (tier 1, half width 16) closest point (192, -2575); R2-74 (tier 3, half width 4.5) 96 m east of the area. Nothing inside.
- Pads (road clear >= 30 m from the road EDGE): 360 x 230 none; **340 x 220: 8; 320 x 210: 12; 300 x 200: 25**.
- **AI choice (not yet OK'd): pad 320 x 210 m at (210, -2735), yaw 0, local rect x -160..160, z -105..105 (world x 50..370, z -2840..-2630).** Relief 1.2 m, road edge clear 39 m (R6-13 on the south side), 50 m from the east / west area edges, 60 m from the north edge, 30 m from the south edge. Gate on the SOUTH side, in line with R6-13 (short access drive about 40 m, like the campus drive, a site drive not in the road network, unless the user wants a real road).
- Proposed name `waste`, category 'civil' (the tour menu has no 'environmental' category), nameBn 'Integrated Solid Waste Management Facility', colour #84cc16, mark 'V'? (check it is free in InfraSites in W1).

## Steps
| Step | Work | Status |
|---|---|---|
| W0 | Site check, pad | DONE, OK'd (pad 320 x 210 at (210, -2735)) |
| W1 | Register site (InfraSites + def + fence gate), gate house, weighbridge, admin + lab, site roads, street lights | DONE 2026-11-29 (see W1 below) |
| W2 | Receiving and recycling: tipping hall, conveyors, sorting cabin (pickers), balers, material bays (plastic, paper, metal, glass) | DONE 2026-11-29 (see W2 below) |
| W3 | Treatment: waste-to-energy furnace + boiler + turbine + flue gas cleaning + stack; compost yard; biogas digester | DONE 2026-11-29, waiting OK (see W3 below) |
| W4 | Sanitary landfill cell with liner, leachate pond and treatment, gas wells, access drive to R6-13 | not started |
| W5 | Voiced tour, campus-style test (`scripts/waste-test.ts`), CHANGES_WASTE_BN.md | not started |

## Checks to keep (same as the campus)
tsc (only the 3 old src/agro errors), site-optimize-test, infra-lazy-test, eng-zones-test (3 old FAILs), engineering-tour-test (every site needs >= 5 tour stops), infra-test, own test script. NOT RUN unless said: npm run build, the game, pictures.

## W1 result (2026-11-29)
New: `src/engineering/environmental/` (index.ts, waste/{index,layout}.ts, waste/parts/{gate,admin}.ts). Changed: `src/engineering/index.ts` (register wasteDef), `src/engineering/InfraSites.ts` (id 'waste', pad rect x -160..160, z -105..105, colour #84cc16, mark 'B'), `src/city/EngineeringZones.ts` (gate eng-waste, S edge, world x 210, width 40), `scripts/eng-zones-test.ts`, `scripts/site-optimize-test.ts` (waste added to the lists).
- Gate (local x 0, z 100): 26 m haul road (x -13..13, z 104..-90) with an in lane (x -9, north-bound) and an out lane (x +9, south-bound), gate house on the island, barrier arms, name sign on two posts. Cross road z 70 (10 m, whole width).
- Weighbridges on both lanes (steel platform 3.6 x 14 m, cabin, display sign), wheel wash on the out lane (z 57: trough with water, spray bars).
- 4 waste collection trucks (blue cab, grey compactor body, yellow hopper, 6 wheels) drive in on the in lane, make a half circle at z -60 and drive out on the out lane at 4.5 m/s (they are hidden outside the gate and reappear at the start).
- Administration 34 x 14 x 8, 2 floors (-70, 88) with a car park; environmental lab 28 x 14 x 5 (70, 88) with a fume hood vent, sample drums, a weather mast; green belt of trees along the south wall and the cross road; street lights along the haul road. Category 'civil', 5 labels, 6 tour stops with inline English text (voice lines in W5).
- Reserved (layout.ts): W2 x -150..-30, z -95..55; W3 x 25..150, z -35..55; W4 x 25..150, z -95..-40.
- Checks run: tsc PASS (only the 3 old src/agro errors); site-optimize-test ALL OK (waste 348 meshes -> 132, 4 dynamic objects); infra-lazy-test ALL OK; campus-test ALL OK; eng-zones-test: eng-waste row clean, only the 3 old FAILs; engineering-tour-test and infra-test no FAIL for waste. A sanity script (deleted afterwards): both parts inside the pad, 4 trucks, truck path continuous (the only big step is the hidden wrap at the gate), 34 solids.
- NOT RUN: npm run build, the game (looks, collisions, truck speed), no picture. No waste-specific test script yet (W5).
- STILL OPEN: access drive from the gate to R6-13 (W4), W2, W3, W4, W5.

## W2 result (2026-11-29)
New: `waste/parts/helpers.ts` (rng, belt, worker), `waste/parts/receiving.ts`, `waste/parts/recycling.ts`. Changed: `waste/layout.ts` (hall, mrf, apron, bays, branchZ, forkZ), `waste/index.ts` (2 parts, 7 labels, tour now 11 stops, `anim.update(0)` puts moving things on their first positions).
- Tipping apron x -50..-14, z -88..-40 (dark slab, 4 yellow bay lines, BAY 1..3 numbers on the slab). Tipping hall (-85, -64) 70 x 40 x 14, open to the east, heap of mixed waste (46 boxes + 3 mounds, fixed random numbers), sign.
- Wheel loader shuttles from the hopper side to the heap (bucket down going east, bucket raised coming back to the hopper). Infeed hopper (-116, -54) and an inclined infeed conveyor with moving dots (belt passes through the hall south wall and the MRF north wall: no wall opening is drawn) up to the trommel.
- Recycling building MRF (-85, -8) 70 x 36 x 10, open to the south: trommel (rotating drum, 14 m long), raised sorting belt (30 m) with glass screens, 12 pickers (6 each side, arms swing), 3 colours of items flowing on the belt, overhead magnet, eddy-current drum, belt to the baler, baler (7 x 3.4 x 3.2) with a moving ram, bale stack.
- 4 material bays x -118..-48, z 16..30 (plastic blue, paper brown, metal grey, glass green) with 3.2 m concrete walls, bales / heaps, signs; forklift (z 37) carries a bale along the bays and back.
- Branch road z 48 (8 m) from the haul road west to x -150; fire water tank (-140, 38) r 4.2 h 7 + pump house (-140, 58).
- Checks run: tsc PASS (only the 3 old src/agro errors); site-optimize-test ALL OK (waste 800 meshes -> 242, 21 dynamic objects); infra-lazy-test ALL OK; campus-test ALL OK; eng-zones-test waste row clean (3 old FAILs only); engineering-tour-test and infra-test no waste FAIL. A sanity script (deleted): every part inside the pad, hall-MRF gap 18 m, MRF-bays gap 6 m, moving groups stay x -116..-50, 255 solids.
- NOT RUN: npm run build, the game (looks, loader / forklift / picker animation, collisions), no picture. First build found 4 small mistakes that were fixed before this zip (worker head inside the body, loader direction, fire tank and pump house on the branch road, conveyor end 4 m away from the trommel).
- STILL OPEN: W3 (waste-to-energy, compost, biogas), W4 (landfill, leachate, access drive to R6-13), W5 (voiced tour, waste-test.ts, CHANGES note).

## W3 result (2026-11-29)
New: `waste/parts/wte.ts`, `waste/parts/organics.ts`, `docs/waste_plan.png` (plan view of the whole complex from the real built geometry). Changed: `waste/layout.ts` (bunker, boiler, turb, stack, cool, compost, dig1, dig2, roadX, eastZ), `waste/index.ts` (2 more parts, 6 in all: gate, admin, receiving, recycling, wte, organics; 10 more labels; tour now 18 stops with 7 new English texts), `waste/parts/gate.ts` (`truck()` exported), `waste/parts/admin.ts` (`tree()` exported).
- East branch road z 14 (8 m, x 13..152) from the haul road, with lane marks and lamps. 2 collection trucks drive east on the north lane to the bunker apron (x 49.5), wait 4 s, half circle, drive back on the south lane; hidden near the haul road.
- Waste-to-energy plant (z -28..0): bunker hall x 28..55 (open to the apron, heap of waste, grab crane whose bridge, trolley and grab move), boiler house x 56..80 (28 m, steam drum + duct on the roof, feed chute), turbine hall x 81..104 (open to the south: turbine casing, generator, spinning shaft, condenser, steam pipe from the boiler), flue gas cleaning x 106..128 (duct, bag filter house with 4 hoppers, scrubber tower 17 m, lime silo 13 m, carbon silo 12 m), stack (126, -8) 45 m white with 2 red bands, blinking red light, steam plume of 6 rising puffs; cooling tower (141, -14) 14 m with mist puffs; switchyard (transformer with radiators, gantry with 3 insulators) and 2 pylons at the east edge.
- Compost yard x 28..92, z 22..52: slab, 5 windrows (46 m, half-buried cylinders), a turner that drives along row 3 with a spinning drum, bagging shed (open to the windrows, pallets), rotating screen. Biogas: reception pit with a feed belt (moving dots), digester 1 (112, 38) with a green membrane roof, digester 2 (134, 38) with a white gas holder, pipes, gas engine container with exhaust, flare (146, 50) with a flickering flame. Road x 100 (z 14..70) joins the east branch road and the cross road. A few trees.
- Checks run: tsc PASS (only the 3 old src/agro errors); site-optimize-test ALL OK (waste 1147 meshes -> 363, 43 dynamic objects); infra-lazy-test ALL OK; campus-test ALL OK; eng-zones-test waste row clean (3 old FAILs only); engineering-tour-test no waste FAIL (old classList TypeError); infra-test no waste FAIL; plan view looked at (all parts where the layout says, nothing overlaps, W4 area still empty). Truck / crane / turner / duck-style animations are code only (not seen).
- Note on a number: a bounding box of the 'gate' part reaches z 108 (> pad 105) only because the hidden wrap-around truck is counted; it is hidden outside the gate (W1).
- NOT RUN: npm run build (use `npx vite build`, see the campus notes), the game (3D look, animation speed, collisions), no 3D picture.
- STILL OPEN: W4 (landfill cell x 25..150, z -95..-40, leachate pond, gas wells, access drive to R6-13), W5 (voiced tour, waste-test.ts, CHANGES_WASTE_BN.md).
