# HANDOFF: Engineering Institute (eng-campus)

Goal: build the Engineering Institute in the blank area `eng-campus` (x -2200..-1775, z -3450..-3000 after C1b, NW satellite town). One step per chat, then STOP for OK. Banglish, short. Only changed files in the zip.

## Steps
| Step | Work | Status |
|---|---|---|
| C0 | Site check: ground, roads, rail, pad place | DONE 2026-11-28, OK'd (pad 280 x 180 at (-1930, -3190)) |
| C1 | Register the site (InfraSites + def + fence gate), admin, gate, lecture hall, library | DONE 2026-11-28, waiting OK (see C1 below) |
| C2 | Labs and workshops (mechanical unit) | DONE 2026-11-28, waiting OK (see C2 below) |
| C3 | Hostel, sports, grounds | DONE 2026-11-28, waiting OK (see C3 below) |
| C1b | Army-zone corner fixed, access drive to R6-7 | DONE 2026-11-28, waiting OK (see C1b below) |
| C4 | Voiced tour, campus test script, CHANGES note | DONE 2026-11-28, waiting OK (see C4 below) |
| C5 | Real-campus extras (departments, auditorium, mosque, medical, student centre, bank, Shaheed Minar, pond, bus stop + shuttle bus) and the 0-key button to the campus | DONE 2026-11-29, waiting OK (see C5 below) |

## C0 result (script: `npx tsx scripts/campus-site-check.ts`, env W H MIN_ROAD EDGE)
- Area is 450 x 450 m, dry (1 wet cell at the NE corner), ground 18-24 m. South part (z -3200..-3000) is flat at 19 m; a bump of 22-25 m runs across z -3400..-3200.
- Roads near the area: **R6-7 (id 12, half width 16 m)** enters at the NW, leaves by the west edge, comes back at the west edge (z about -3115) and leaves by the south edge near (-2010, -3000). R6-10 (id 14) and R2-6 (id 104) are outside the west edge. Rail is 245 m away: no clash.
- A 330 x 220 pad does NOT fit (area 450 wide, road on the west side). Fits: 300 x 200 (7 places, road clear 38 m max), **280 x 180 (17 places)**, 240 x 160 (63 places).
- **AI choice (not yet OK'd): pad 280 x 180 m at (-1930, -3190), yaw 0, rect x -140..140, z -90..90.** Road edge clear 62 m, natural relief 6.1 m (about +-3 m cut / fill, skirt 35 m). Reason: biggest pad that keeps 60 m from R6-7. Smaller alternative 240 x 160 at (-1900, -3130), relief 3.8 m, road clear 39 m.
- Open for C1: the gate. Plan: south side (local +z), near x -2020. R6-7 passes about 60 m south-west, so a short access link is needed; roads are not touched without the user's OK (rule: no random road).
- Existing user of the area: `MissionData.ts` meeting-campus uses `centre('eng-campus')` (radius 60): check it still lands inside the pad in C1.

NOT RUN: tsc, npm run build, game. Only the check script was run (tsx). No src file changed in C0.

## C1 result (2026-11-28)
New: `src/engineering/education/` (index.ts, campus/index.ts, layout.ts, parts/site.ts, lecture.ts, library.ts). Changed: `src/engineering/index.ts` (register campusDef), `src/engineering/InfraSites.ts` (id 'campus', pad rect x -140..140, z -90..90, mark 'I', colour #00e5ff), `src/city/EngineeringZones.ts` (gate eng-campus, S edge, world x -2020), `scripts/eng-zones-test.ts` and `scripts/site-optimize-test.ts` (campus added to the lists).
- Layout (local, origin = pad centre): gate (-90, 85); spine road z 55; admin (-45, 69) 34 x 14, 2 floors; lecture hall (0, -45) 64 x 32 x 12, 3 floors, portico; library (68, -45) 40 x 30 x 12, 3 floors, glass front; quad x -45..45, z -22..45 (lawn, paths, flag, monument); trees, lamps. Category 'civil'. Tour: 5 stops (menu needs >= 5), English text inline in campus/index.ts (voice file comes in C4).
- Reserved for next steps: west block x -132..-70, z -82..10 (labs, C2); east strip x 100..132 (hostel, C3); sports ground x 45..130, z 5..47 (C3). Mission `meeting-campus` stands at local (-45, -35): kept clear.
- Checks run: `npx tsc --noEmit` PASS for all new / changed files (3 errors remain in src/agro, the same files as in the original zip, not touched). `scripts/site-optimize-test.ts` runs (campus 516 meshes -> 74), `infra-lazy-test.ts` no FAIL, `engineering-tour-test.ts`: the 'every entry has ... stops' check PASS (needed 5 stops: first run FAILED with 3, fixed). `infra-test.ts`: no FAIL line for campus.
- Already FAILING in the ORIGINAL zip (not caused by C1): eng-zones-test FAIL eng-campus corner (-1751, -3001) is army zone (the south-east corner of the area belongs to the army zone, so the area rectangle touches it); eng-automation water and rail; eng-tech-park rail; infra-test 'road touches the pad' for swtp, stp, grid, mech, chem, vehicle, textile; engineering-tour-test stops with TypeError classList (no DOM in the headless run).
- OPEN: (1) access link from the pad gate (local (-90, 85), world (-2020, -3105)) to R6-7 at about (-2010, -3000), roughly 100 m: needs the user's OK (roads are not drawn without need). (2) campus corner / army zone clash above: decide in C1b or leave. (3) pad floor is 19.35 m (natural 6 m relief, cut / fill about 3 m).
- NOT RUN: npm run build (vite), the game (how it looks, collisions, tour camera). No picture made.

## C2 result (2026-11-28)
New: `campus/parts/workshop.ts` (mechanical workshop = the mechanical unit), `campus/parts/labs.ts` (materials & structures lab, electrical & electronics lab). Changed: `campus/layout.ts` (workshop, matlab, elab, serviceX, yardRoads), `campus/index.ts` (parts, AnimSet, labels, 3 more tour stops: 8 in all).
- Mechanical workshop (-101, -62) 56 x 26 x 9, open to the south: 6 lathes (chucks spin), 3 milling machines (spindles spin), 5 benches with vices, overhead crane (bridge runs along x, trolley along z, steel block hangs 3.3 m above the floor so it clears the machines).
- Materials & structures lab (-101, -26) 56 x 24 x 9, open to the south: universal testing machine (cross-head moves), cube compression machine, beam bending rig, sieve shaker (vibrates), curing tank.
- Electrical & electronics lab (-101, 2) 56 x 14 x 6, closed: 16 solar panels on the roof, test transformer at the west end, mini wind turbine at (-131, -6) with turning blades.
- Yard roads z -44 and z -9.5 (x -132..-66), service road x -66 from z -80 to 60 (joins the spine road). All inside the pad.
- Checks run: tsc PASS (new / changed files; only the 3 old src/agro errors remain). site-optimize-test runs (campus 771 meshes -> 152, 14 dynamic objects kept for the animation). infra-lazy-test and engineering-tour-test (8 stops, entry check) no FAIL; infra-test no FAIL line for campus.
- NOT RUN: npm run build, the game (look, collisions, animation speed, tour cameras for the 3 new stops), no picture.
- STILL OPEN: access link pad gate -> R6-7 (about 100 m), army-zone corner of eng-campus, hostel and sports (C3), voiced tour and test (C4).

## C3 result (2026-11-28)
New: `campus/parts/hostel.ts`, `campus/parts/sports.ts`. Changed: `campus/layout.ts` (hostelA, hostelB, mess, sports, eastX), `campus/index.ts` (parts, 4 labels, 2 tour stops: 10 in all).
- Hostel A (108, -66) and B (108, -36), each 28 x 26 x 13 (depth 28 -> 26 in C4: the first layout left only 2 m between them, now 4 m), 4 floors, balcony deck + rail on every floor, roof water tank, door to the east, bicycle racks. Mess hall (108, -10) 28 x 14 x 5 with kitchen vent. East road x 128 (z -86..58) joins the spine road, trees along it.
- Sports ground centre (87, 26): red running track (stadium, outer radius 18, inner 12, straights 34 m), football pitch 56 x 22 with lines and two goals, 4 floodlight masts, 3-tier bleachers on the north side, 5 runners going round the middle lane (path checked by a small script: continuous, exactly on the lane centre line).
- Fits: hostel x 94..122 (library ends x 88, east road starts x 125), sports x 52..122, z 8..44 (hostel / mess end at z -3, spine road starts z 50).
- Checks run: tsc PASS (only the 3 old src/agro errors). site-optimize-test runs (campus 1138 meshes -> 202, 19 dynamic objects). infra-lazy-test and engineering-tour-test (10 stops) no FAIL; infra-test no FAIL line for campus.
- NOT RUN: npm run build, the game (look, collisions, runner speed, new tour cameras), no picture.
- STILL OPEN: access link pad gate -> R6-7 (about 100 m); army-zone corner of eng-campus; C4 voiced tour + campus test + CHANGES note.

## C1b result (2026-11-28) - army corner and access drive
- ARMY CORNER: the army safety rectangle is x -1762..-1438, z -3031..-2809, so the south-east corner of eng-campus (east edge -1750) was inside it. Fix: `src/city/EngineeringZones.ts` east edge -1750 -> **-1775** (13 m clear of the army rectangle; area now 425 x 450). The pad (east edge -1790) is not affected. `eng-zones-test`: the eng-campus FAIL is gone (3 FAILs left, all old: eng-automation water + rail, eng-tech-park rail). Mission `meeting-campus` centre moves from (-1975, -3225) to (-1987.5, -3225), local (-57.5, -35): still on the pad, free ground (lecture hall starts x -32, labs end x -73).
- ACCESS DRIVE: `campus/parts/drive.ts` (new). A 8 m asphalt drive from the pad edge (local (-90, 88)) straight south to R6-7, widening to a 24 m mouth, dashed centre line, street lights. The last cross-section follows the edge line of R6-7 (asphalt + 0.6 m shoulder) and stops 0.8 m short; measured: all 3 end corners are 16.9..17.0 m from the R6-7 centre line (asphalt + shoulder 16.6 m), ground and road level equal within 0.04 m. Follows the real ground (`groundY` + 0.07 m); steepest step 8 % over 6 m at the last stretch (road embankment), the rest below 3 %.
- It is a SITE drive, NOT in the road network: no AI traffic, no line on the minimap, no road signs, no junction pad. To make it a real road later it must be a new road in RoadNetwork (own step, user's road rules).
- Keep-free ground: new optional `keep` (local rectangles) in `InfraPlacement` / `InfraSite.contains()` in `src/engineering/InfraSites.ts`; campus keeps x -102..-78, z 88..188 free of trees, rocks, grass and animals (checked: contains() true on the drive, false far away).
- Files: new `campus/parts/drive.ts`; changed `campus/index.ts`, `src/engineering/InfraSites.ts`, `src/city/EngineeringZones.ts`.
- Checks run: tsc PASS (only the 3 old src/agro errors); eng-zones-test (campus FAIL gone, no new FAIL); infra-test, infra-lazy-test, engineering-tour-test (no FAIL for campus); site-optimize-test (campus 1149 meshes -> 215); a script check of the drive ground and road distances (numbers above).
- NOT RUN: npm run build, the game (look of the T-junction, z-fighting, trees near the drive, where the vegetation test of the real game puts trees), no picture.
- STILL OPEN: C4 (voiced tour, campus test script, CHANGES note).

## C4 result (2026-11-28) - voiced tour, test, notes
- `src/i18n/voice/campus.en.ts` (new): 19 English narration lines (key = voiceId = future mp3 `public/assets/voice/en/campus/<key>.mp3`). `campus/tourScript.ts` (new): 19 stops with camera shots and yellow focus boxes; the inline tour in `campus/index.ts` was removed and `index.ts` now uses `CAMPUS_TOUR`. Walk: intro, gate, administration, quad, lecture hall, library, workshop, lathes, mills, crane, materials lab, testing machine, cube / beam / sieve tests, electrical lab, wind turbine, hostels, mess hall, sports ground, access drive.
- `scripts/campus-test.ts` (new, `npm run test:campus`, line added to package.json): pad inside the area (>= 15 m each side), pad = layout PAD, area clear of the army rectangle, area gate in line with the pad gate, mission meeting point on the pad and not inside a building, keep rectangle covers the drive, no two buildings closer than 3 m, buildings clear of the spine / service / east roads, all parts on the pad (drive in its corridor), no NaN geometry, tour (>= 5 stops, unique ids, voice line per stop, part ids exist, focus boxes valid), every voice line used, solids, update / labels / dispose. Result: ALL OK (9 parts, 1133 meshes, 19 stops, 107 solids). The first run found two things: the hostel gap (fixed) and my own too strict margin limit (east margin is 15 m since C1b, limit set to 15).
- Other tests after C4: tsc PASS (only the 3 old src/agro errors); site-optimize-test ALL OK (campus 1133 -> 215 meshes); infra-lazy-test ALL OK; eng-zones-test 3 old FAILs only; engineering-tour-test and infra-test no campus FAIL.
- Voice lines are English only (like the other engineering sites); Bengali recordings / lines are not made. The mp3 files do not exist yet: the game speaks the text with speakText.
- NOT RUN: npm run build, the game (looks, collisions, tour cameras and yellow focus boxes of the 19 stops, narration timing), no picture.
- STILL OPEN: nothing planned. Ideas: make the drive a real road in RoadNetwork (own step); Bengali narration; the rest of the blank engineering areas (13 left, list in the first message of this chat).

## C5 result (2026-11-29) - what a real campus also has, and a button to go there
User wishes: (1) a display campus showing what a real-world campus contains (the labs / workshop in it stay prototypes), (2) "if someone wants to see the big campus, a button press takes them there".
New: `campus/parts/academic.ts`, `campus/parts/community.ts`. Changed: `campus/layout.ts`, `campus/index.ts` (11 parts, labels, `anim.update(0)` so runners / forklift / bus stand on their first positions: before this they stood at the origin until the first update), `campus/tourScript.ts` (26 stops), `src/i18n/voice/campus.en.ts` (+7 lines), `scripts/campus-test.ts` (new rectangles), `src/ui/GotoPanel.ts` (new optional `places` list = quick buttons), `src/core/Engine.ts` (see ENGINE_PATCH_C5.txt: 2 small edits, the file itself is NOT in the zip).
- Departments of Civil Engineering (-20, -75) and Computer Science & Engineering (20, -75), 28 x 16 x 12, 3 floors, portico, signs. Auditorium (70, -75) 40 x 18 x 11 with a raised stage house, canopy, steps.
- Central mosque (moved in FIX1, see below) 20 x 20 x 7: big dome, 4 small domes, minaret 16 m, courtyard slab, door south. Medical centre (moved in FIX1) 14 x 12 x 5 with a red cross and an ambulance. Student centre (0, 71) 28 x 12 x 7, 2 floors, 4 outdoor tables. Bank (28, 71) with an ATM booth. Shaheed Minar (62, 73): stepped platform, 5 columns, red disc, lawn 44 x 22 and trees. Pond (100, 73) r 9 with a stone rim and 2 benches.
- Bus stop (-27, 48.5) with a glass shelter and a shuttle bus on the spine road: east-bound lane z 53, west-bound z 57 (left-hand traffic), 5 m/s, half circle at both ends, waits 4 s at the stop (checked: path continuous, step 0.50 m per 0.1 s, 7.9 s of waiting in 200 s).
- Button: press `0` (the existing go-to box, walking only) -> a new button "Engineering Institute - go to the big campus" -> the player arrives at local (-90, 70) inside the gate (world (-2020, -3120)) and drops onto the pad. The list is data driven (`gotoPlaces()` in Engine.ts): more places can be added later.
- Layout fix found by campus-test: the south pocket first went beyond the site / pad (SITE z is +-85, pad +-90, not 100); the student centre, bank, Shaheed Minar and pond were moved to z 62..84.
- Checks run: tsc PASS (only the 3 old src/agro errors); campus-test ALL OK (11 parts, 1501 meshes, 26 tour stops, 160 solids); site-optimize-test ALL OK (campus 1501 -> 290 meshes); infra-lazy-test ALL OK; eng-zones-test 3 old FAILs only; engineering-tour-test and infra-test no campus FAIL; a script check of the go-to spot (inside the pad) and of the bus path.
- NOT RUN: npm run build, the game (how the button looks, the teleport itself, looks of the new buildings, bus animation), no picture. The 0-key box is hidden until the key is pressed: if an always-visible button is wanted (a corner button or the N menu), say so.

## C5b result (2026-11-29) - "Real Site Visit"
User: the button "Engineering Institute - go to the big campus" "will be the real site visit". Done as: the 0-key box now has two groups of buttons: "Campus" (the Engineering Institute, arrives inside its gate) and **"Real Site Visit"** with one button for EVERY engineering site (17: SWTP, STP, thermal power, grid, mechanical works, dam, chemical, automation, renewable, vehicle, tech park, aircraft, pump, mine terminal, waste, textile and the campus is in its own group). Each button puts the player on dry ground just outside the pad of that site (12 m from the pad edge; south, east, west, north tried in this order; never inside another site or in water).
New: `src/engineering/InfraArrival.ts` (`infraArrival`), `scripts/infra-arrival-test.ts`. Changed: `src/ui/GotoPanel.ts` (group headings, 2-column grid, scroll), `ENGINE_PATCH_C5.txt` is replaced by a 3-edit version (import + argument + longer `gotoPlaces()`); the project copy of Engine.ts with the three edits passed `tsc --noEmit`.
- Checks run: tsc PASS (only the 3 old src/agro errors); infra-arrival-test ALL OK for 17 sites (dry, outside every pad, 30 .. 162 m from the site centre); campus-test ALL OK; infra-lazy-test ALL OK.
- NOT RUN: npm run build, the game (look of the box, the teleport itself, that nothing blocks the arrival spot such as a fence or a tree), no picture. The button label of a site is its `nameBn` (many are English).
- OPEN IDEA: after arrival the site tour could start by itself (InfraTour), and the campus lecture hall could show the list as a "practical class" board. Not done.

## C5c result (2026-11-29) - the tour menu opens after the jump
User: "tour menu will come". After a button of the 0-key box (campus or any Real Site Visit button) has moved the player, the existing engineering **Tour menu opens by itself** after 0.6 s, with the site just visited at the top of the list; one click on it starts that site's guided tour (the normal Tour button flow, `startById`).
Changed: `src/tour/TourManager.ts` (new public `openMenu(firstId?)`: does nothing while a tour runs), `src/ui/GotoPanel.ts` (`GotoPlace.after`, called after a successful jump), `ENGINE_PATCH_C5.txt` (third version: `gotoPlaces()` gives every button `after: openTours(id)`; still 3 edits in Engine.ts).
- Checks run: tsc PASS (only the 3 old src/agro errors; the Engine.ts edits were applied to the project copy); infra-arrival-test ALL OK; campus-test ALL OK; infra-lazy-test ALL OK; engineering-tour-test: only the old headless `classList` TypeError (it also fails in the original zip).
- NOT RUN: npm run build, the game: whether the menu really shows over the closing 0-key box, whether the menu keeps its place with the mouse / pointer lock, and what the list looks like with the visited site on top. The menu does not start the tour by itself: the player picks it (as the user asked: "the tour menu comes").
- OPEN: none for the buttons. Possible later: start the visited site's tour without the menu; a "practical class" board in the campus lecture hall.

## FINAL (2026-11-29) - campus work closed
All steps C0, C1, C1b, C2, C3, C4, C5, C5b, C5c are done. One cumulative zip `EVCity_CAMPUS_FINAL_v1.zip` holds the final state of every new / changed file (it replaces the 8 separate step zips; it also holds the waste complex W1 / W2 files because InfraSites.ts, EngineeringZones.ts, engineering/index.ts and two test scripts carry both sites). Engine.ts is NOT in it: apply `ENGINE_PATCH_C5.txt` (3 edits).
- Last checks run: tsc PASS (only the 3 old src/agro errors; the original zip has the same 3 and `npm run build` = `tsc --noEmit && vite build` stops there, so run `npx vite build` or fix those 3); `npx vite build` OK (everything bundles, 3 s); campus-test ALL OK (11 parts, 26 tour stops, 160 solids); infra-arrival-test ALL OK (17 sites); infra-lazy-test, site-optimize-test ALL OK; eng-zones-test 3 old FAILs only.
- A plan view made from the real built geometry (`docs/campus_plan.png`, north up) was looked at: roads, quad, labs, hostels, sports ground, mosque, medical centre, student centre, bank, Shaheed Minar, bus lane, gate and drive stand where the layout says, nothing overlaps. Found and fixed: pond rim had the pad colour (now dark). The plan draws each mesh as its bounding box, so the drive and the track look like wide rectangles there; they are not.
- STILL NOT SEEN: the 3D look in the game (no browser here), the teleport / tour menu in the 0-key box, bus and loader animation speed. Please build and look; send what looks wrong.
- Not part of the campus (by decision): real sites stay separate; the labs and the workshop in the campus are prototypes. The access drive is a site drive, not a road of the network. English voice lines only, no mp3 files.

## FIX1 (2026-11-29) - user: "the mosque fell to the back, and the medical centre could stand side by side"
The mosque stood at the back-left (-110, 30), behind the labs, and the medical centre was a separate small box next to it. Now both stand **side by side east of the quad, between the library and the sports ground**, where they are seen from the quad and the spine road:
- Central mosque (62, -10) 20 x 20 x 7 (x 52..72, z -20..0): door south (courtyard slab toward the sports ground), the wall toward the quad is the prayer (mihrab) wall facing west; dome r 5.4, four small domes, minaret 16 m at the south-east corner (74, 0), clear of the quad trees.
- Medical centre (83, -10) 14 x 12 x 5 (x 76..90, z -16..-4), 4 m east of the mosque, door south, red cross on the south wall, ambulance parked in front of the door.
- Changed: `campus/layout.ts`, `campus/parts/community.ts`, `campus/index.ts` (2 labels), `campus/tourScript.ts` (2 stops), `scripts/campus-test.ts` (medical now checked against the east road instead of the service road), `docs/campus_plan.png` (new plan; pond now visible, the long drive ribbon is no longer drawn).
- The old mosque / medical place (south-west of the quad, x -135..-70, z 12..45) is now EMPTY. Free for something later (a garden, parking, a second small building) if wanted.
- Checks run: tsc PASS (only the 3 old src/agro errors); campus-test ALL OK (all gaps >= 3 m, 160 solids); plan view looked at again; `npx vite build` OK.
- NOT RUN: the game (3D look).

## FIX2 (2026-11-29) - user: "a big pond beside the electrical lab, where the mosque and the medical centre were"
New `campus/parts/lake.ts` (part id 'lake'): the campus lake at (-103, 30) in the free south-west pocket under the electrical lab. Water outline = a soft ellipse with two bays, half axes 23.5 x 10.5 m (about 47 x 21 m of water), a dark stone bed, a 4 m sand promenade around it (x -133 .. -73, z 14 .. 46), a **solid** low stone wall 0.9 m high all along the water edge (72 boxes: nobody can walk into the water), 8 benches facing the water, 4 lamps, an island (r 4) with a pavilion (4 posts, two red roof slabs) and 2 trees, 7 ducks that swim on their own ellipses around the island.
Changed: `campus/layout.ts` (L.lake + comment), `campus/index.ts` (12 parts, label 'Campus Lake'), `campus/tourScript.ts` (stop 'lake', 27 stops), `src/i18n/voice/campus.en.ts` (+1 line), `scripts/campus-test.ts` (lake part exists; the lake keeps 3 m from the electrical lab, stays clear of the spine road tree row and 1 m from the service road, inside the site), `docs/campus_plan.png` (now draws the real outlines: lake, track).
- The old small pond (100, 73) beside the Shaheed Minar was NOT touched. Ask the user whether to remove it now that the big lake exists.
- Checks run: tsc PASS (only the 3 old src/agro errors); campus-test ALL OK (12 parts, 27 stops, 232 solids = 72 more for the lake wall); plan view looked at (the lake lies where the mosque stood, nothing overlaps); infra-lazy-test, site-optimize-test, infra-arrival-test and `npx vite build` rerun below.
- NOT RUN: the game (3D look, the duck animation, whether the water looks right with the game's light).
