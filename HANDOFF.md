## 2026-12-16 (2): N = sorasori showroom, traffic e sedan beshi
- N chaplei 3D showroom (purono button-menu bad). Heli / speedboat list-e ache (3D nei, shudhu daka). Arrow = gari bodol, Enter = daka, N / Esc = bondho.
- Traffic weight: sedan 0.15 -> 0.47, potato 0.35 -> 0.03.
- **Game er vitore user er dekha baki.**

## 2026-12-16: build fix + N menu 3D showroom (gari rong)
- Build error: `VehicleLights.ts` DEF e `potato` chilo na, jog kora hoyeche.
- N menu -> "3D শোরুম · রং বদলান": `src/ui/VehicleViewer.ts` (notun, nijer renderer, dark studio; drag / pinch / wheel / arrow), rong `src/vehicles/VehiclePaints.ts` (potato-car pack theke shudhu color).
- Rong localStorage e thake; N menu theke DAKA notun garite boshe (agei rasta-y thaka gari / traffic bodlay na). Save theke fire asha gari-te rong thake kina check hoy ni.
- N menu te Potato CAR jog holo. 3D khola thakle main world draw hoy na (`Engine.ts`).
- Model / wheel / physics bodlano hoy ni. `npm run build` OK; viewer headless browser e dekha; **game er vitore user er dekha baki**.

# HANDOFF - EVCity (engineering-visual-city 0.9.0)

Anyone (developer or AI) should be able to continue from this file. Read it first, then the newest CHANGES_*.md.

## What it is
Browser open-world game, 100% Bangla UI/voice, to learn civil/mechanical/electrical engineering. 10x10 km map, roads, rail, city, vehicles, airport, port, farm, engineering zones, missions.
Stack: TypeScript, Vite, three.js 0.186, Rapier physics. Entry: `src/main.ts`, main class `src/core/Engine.ts`.

## Commands
- `npm ci` then `npm run typecheck` (`tsc --noEmit`), `npm run build`
- tests: `npx tsx scripts/<name>-test.ts` (97 scripts). Run few at a time: many are heavy (50-200 s).

## Rules for working on it
- Do not break existing systems. Finish with `npx tsc --noEmit` + the tests of the area you touched, write a `CHANGES_*.md`, update this file.
- `Engine.ts`, `bn.ts` etc. use CRLF line endings: keep CRLF when editing.
- Never overwrite `Engine.ts` from an old zip: merge hunks by hand (see merge notes).
- Deliver the FULL project zip (with `.git`) at the end of each finished phase.

## Big Water (30 Nov 2026): wider rivers + middle hill lake
User: land beshi, pani barate hobe, shob thik rekhe; only the middle hill may be cut. `src/terrain/BigWater.ts` is a LATE layer at the end of `TerrainGenerator.sample()` (switch `Config.terrain.bigWater.enabled`): rivers widen where free land exists (clearance from roads / rail / pads / buildings / farms / eng areas / power lines >= 25 m), the middle hill gets a 0.6 km2 lake (level 54 m, `HILL_LAKE_POLY`). Headless test `npx tsx scripts/bigwater-test.ts` ALL OK (+0.51 km2 river water, roads / buildings unchanged). NOT seen in a running game, tsc not run in sandbox. Details: `CHANGES_BIG_WATER_BN.md`.
Step B1 done (data only, `scripts/bigwater-bridges.ts`, `TerrainGenerator.bwBlocked`): 18 real river crossings listed in `CHANGES_BIG_WATER_BN.md`. Step B2 done: `RoadNetwork.liftBridges` made 4 bridges longer + 6 m higher (M8 -543/2322, R4-20, R2-19, R6-11), but the river only gained +0.01 km2 (banks hemmed in by roads / zones). Step B3 done (`scripts/bigwater-lift-test.ts`): only R2-19 and R6-11 stay lifted (M8 needs its own ring step, R4-20 touches the ring check), climb auto-lengthened, no extension over cuts. Next: W1 = new lake on free land (more water), or a ring step for M8.

## Speedboat upgrade (29 Nov 2026): faster, prettier, easier, N-call from the water
- Physics (`src/boats/BoatSpec.ts`, `Boat.ts`): 6.4 m sport bowrider, 1000 kg, 85 kW (turbo 145 kW) -> ~110 km/h, turbo ~120+; 0-50 km/h in ~2 s. Easy handling: speed-sensitive rudder (less lock + slower swing at speed), steering assist (target yaw rate from a turn radius `steerRadius`, gain `steerGain`), keel side force acts AFT of the COM (`keelAft`, directional stability, no spin-out), roll/pitch damping, faster throttle lever, S while moving fast = real brake (`brakeThrust`), Space anchor brake stronger.
- Model (`BoatModel.ts`): fully new procedural lofted hull (V-bottom, rising sheer, navy bottom / red boot stripe / white topsides), teak cockpit, bucket seats + rear bench, dash with screens, windshield, chrome bow rail, sun pad, swim steps, big outboard with prop. Same API (`animate`, `root`, `dispose`). BOAT.look has new colours.
- Wake (`BoatWake.ts`): 72 puffs + bow-wave foam at speed.
- N key: while SWIMMING, N = a new speedboat appears next to the player and he is put behind the wheel (`Engine.callSpeedboat`, `BoatManager.callNear/board`). N menu has a 'Speedboat' entry too (from the shore: boat goes on the nearest open water within 120 m, then F). Max 2 called boats, older empty ones are removed (`BoatManager.called`).
- Test: `npx tsx scripts/boat-test.ts` ALL OK (top 111 km/h, turn +-88 deg in 4 s). The model was checked only with a software preview (no real GL), and the N call only by tsc: look at it in the game. Details: `CHANGES_SPEEDBOAT_BN.md`.

## Exit-on-bridge fix (29 Nov 2026): getting out of a car on a bridge / over water no longer drops you to the ground
Bug: `VehicleManager.exit()/forceExit()/enter()` put the player (and the AI driver pulled out) at `terrain.heightAt`, so on a bridge / elevated road / over water they landed on the ground (sea floor) far below the car; AI people thrown out (`eject`) were then snapped to `terrain.heightAt` every frame while fleeing / retaking / wandering.
Fix: (1) `VehicleManager.standY(v, x, z)` = ray down from the car for a solid floor near the car's floor level (bridge deck), else `max(terrain, car floor)` (water surface -> swimming). Used in `exit`, `forceExit`, `enter`. (2) `Person.deckY` (set in `PeopleManager.adopt` when a road deck is within 1.2 m of the drop point via `RoadNetwork.roadHeightAt`); `footY()` / `passableFor()` keep the person ON the deck while he walks on it; when he leaves the deck he is put on the ground as before. Used in the flee, retake and wander/sidewalk walk code.
Limits / NOT verified in a running game (tsc only): a bridge crossing exactly over another road may pick the lower road in `roadHeightAt` and drop the person; the deck test uses road asphalt (+2.5 m probes), not footpaths beside the deck; decks that are not roads (mall roof, station platform) only keep the one-time drop height. Check: drive onto M8 ring bridge / island bridge, press F, then F again near an AI car; stop over water with the Suprim and get out. Details: `CHANGES_EXIT_DECK_BN.md`.

## City Mall C5 (27 Nov 2026)
Products on the shelves: 10 per category (800 demo products), real shelf models, one InstancedMesh per shop, one clickable PickInfo per instance, example link via `SHOP_LINK`. Details + what to check in the browser: `HANDOFF_CITYMALL_10FLOOR_BN.md` (Step C5 done log), `CHANGES_CITYMALL_C5_BN.md`. Next: C6 or H1.

## City Mall C8 (27 Nov 2026): lifts in the atrium, lifts + stairs to the rooftop
Lifts now stand in the round atrium (x = +-12, z = 44.2, bridges to every floor), levels 0..10 (10 = rooftop y = 70), stairs have one more flight, roof has holes + a parapet + a floor disc under the dome. Details, what is NOT verified (lift exit on an upper floor fails in the test) and the full TODO list (rooftop restaurant, garden, aquariums...): `HANDOFF_CITYMALL_10FLOOR_BN.md` (Step C8 + BAKI KAJ), `CHANGES_CITYMALL_C8_BN.md`.

## City Mall C7 (27 Nov 2026): floors 2 m taller, every shop object has a link
`MALL_FH` 5 -> 7 (stairs: 21 treads per flight, same slope), fixtures (shelf / rack / counter) open the shop page. Rooftop restaurant + garden + aquariums NOT started (questions in `HANDOFF_CITYMALL_10FLOOR_BN.md`, Step C7). Details: `CHANGES_CITYMALL_C7_BN.md`.

## City Mall C5b (27 Nov 2026): smoothness inside the mall
Fixtures + products are cut into 24 / 48 m cells (frustum culling: ~112k instead of ~318k triangles in view), at most one floor is built per frame. Details, what is NOT verified (real collision cause not found): `HANDOFF_CITYMALL_10FLOOR_BN.md` (Step C5b), `CHANGES_CITYMALL_C5B_BN.md`, `npm run test:mall-cull`.

## Build fix (27 Nov 2026, GitHub Actions `npm run build` failed)
Mall step C2 added `PickInfo.action?: PickAction` (lift button object). `AgroPick` (`src/agro/AgroRooms.ts`) extended `PickInfo` with its own string `action` ('ask'|'lift'|'info'), so tsc gave TS2352/TS2430. Fix: `AgroPick extends Omit<PickInfo, 'action'>`, and the two casts in `AgroManager.ts` / `AgroViewer.ts` go through `unknown`. No behaviour change. `npx tsc --noEmit` and `npx vite build` pass. Lesson: always run `npm run build` (tsc + vite), not only `tsc` on touched files, after changing a shared type like `PickInfo`.

## State now (after merge of vehicles5 + step4 + Missions v1.1)
See `CHANGES_MERGE_VEHICLES5_STEP4_MISSIONS11_BN.md`.
- Vehicles: cockpit, live dials, lights (vehicles step 2-5) done. `src/vehicles/`.
- Fuel/charge: 94 road-side sites (44 fuel stations + 50 charge points, 2026-11-20): both sides of M8 (8 lane ring, ~every 3 km), J1-N/E/S/W (8 lane), the main 6-lane (R6, M6-1) and 4-lane (R4) roads, plus 1-2 sites in each of the 9 residential areas; the old F1-F7 sites are gone (those roads no longer exist) (`src/parking/RoadStationSites.ts`, generated by `scripts/gen-road-stations.ts`), level pads (`StationPads.ts`), lazy build near player (`StationStructures.ts`), colliders (`SignPhysics`). Main station still near the mall (`MAIN_STATION_LOT`).
- Missions: field / meeting / presentation (`src/missions/`), green markers (`MissionMarkers`), Presentation Hall mission (temporary stage scene, no building yet; all 70 topics are written in `src/missions/HallTopics.ts` (16 Islamic topics first: Islamic Life, Sunnati Life, Sahabi Iman, Namazi Life, Ilm, Iman, Dawat, Akhlaq, Halal Rizq, Huquq, Zikr and Dua, Sabr and Shukr, Tawbah, Quran Life, Akhirat, Sadaqah and Zakat; then 54 engineering topics: civil, electrical, mechanical, chemical, textile, food, computer science, biomedical, industrial, ethics; each 6 slides x 6 lines, English ASCII, lines <= 16 words, checked by `scripts/mission-test.ts`). `HALL_SOON` is now empty; to announce more topics, add `{ id, title, icon }` there (shown greyed out), then write them in `HALL_TOPICS` in later steps, one batch at a time, friendly and student friendly).
- EVLab campus REMOVED. Only `src/evlab/EVLabSite.ts` stays (level plot + keep-out) for the new building. EVLab parking lot stays.

## Tree shade (latest)
Trees looked too black in shade. Fixed in `TreeAssets.ts` (shade floor in leaf shader) + `Config.vegetation.leafDark` / `shadeFloor`. See `CHANGES_TREE_SHADE_BN.md`. Check in a running game and tune `shadeFloor`.

## Next planned
- Step 5: move the main fuel station away from the city (pump station in `src/engineering/civil/`, mine bonus and tanker logic are tied to it), then mine fuel processing.
- New EVLab office building (100/150 m, ground-floor conference room, 3D stage and audience) on the EVLab plot; Presentation Hall logic plugs in there.
- EVLab campus parking lot (Step 7): east of the lake beside the east promenade, entry road to F6; see `src/evlab/EVLabParking.ts`, `CHANGES_EVLAB_STEP7_BN.md`, `HANDOFF_EVLAB.md`. (The older `EVLAB_LOT` in `ParkingSite.ts` is the start-fleet lot near the mall, a different thing.)

## Known issues / not verified
- Nothing from step4 / missions v1.1 was seen in a running game (headless tests only): check look, FPS, station placement on slopes, tanker flow, Hall.
- `vehicle-test.ts` broken since Vehicle Energy step 1 (no `document` stub). Older notes list road-test, rail-plan-test, rail-link-test, people-test, mall-test, street-test as failing before.
- Test status after the merge (97 scripts, compared one by one with the project BEFORE the merge): every failing script fails the same way before and after (bike, combat-timing, eng-zones, fill, fill-runtime, infra, library, mall, people, people-rail, placements, port, quality-density, rail-link, rail-plan, suprim, traffic-signal, vehicle, vehicle-use, road, street, tunnel, station-ride, boat, drive, grass-city; many are headless `document` / `.jpg` loader problems). Only visible difference: `people-rail-test` counts 140 more changed ground probes, all within 50 m of the new road-side station pads (expected, the pad is beside the road).
- Not finished in the sandbox (1 CPU, over time limit even before the merge): grass-clump, grass-rock, rail-mesh, road-fit(passes), techpark, textile, thermal, train*, tree-physics, tunnel etc. Run them on a normal PC.
- Test scripts time out when run in parallel; run them one by one.
- Mine gate -> pad path has no road and is steep (~24 deg).

## Road corrections (hand-drawn screenshots)
Read `ROAD_CORRECTION_SYSTEM.md` first. All corrections are data in `src/roads/RoadCorrections.ts` (RC01 = F3/F6 corner at node W, RC02 = F4/F1 hairpin at node N, both done; RC03 = S12/S5 straight through J57 and RC04 = S12 over the railway box, via ROAD_FIXES / RAIL_BOX_COVER, done 2026-11-12, see ROAD_CORRECTION_SYSTEM.md section 4b), applied by `RoadNetwork.applyMainCorrections`; test `scripts/road-correction-test.ts`.

## 360 photo (equirectangular JPEG for Facebook) (2026-11-16) - code + headless tests PASS, NOT seen in a running game
USER: 'now 360 degree handoff poro and 360 er kaj kore daw'. Plan + result: `HANDOFF_360_PHOTO_BN.md` (P1-P6 done in code). New: `src/ui/Photo360Meta.ts` (pure), `src/ui/Photo360.ts` (CubeCamera -> shader -> JPEG + GPano XMP), `scripts/photo360-test.ts` (40 checks PASS), `Engine.ts` (toolbar button + key F8). Open: weather option, browser check (mirroring, brightness, seams, Facebook detection).

## Export panel: terrain raster image + Road Central Line (key 3) download (2026-11-16) - code + headless test PASS, NOT seen in a running game
USER: 'full terrain raster image hisebe download hok, ar 3 chaple road centerline ja show hoy seta download hobe. download option ase, agula add kro'.
- NEW `src/roads/debug/RoadCentreSet.ts` (pure data): `collectCentreSet(terrain)` = EXACTLY the lines key 3 draws (built 8/6 lane roads + CENTRE_ROADS + HOUSING_STREETS, junction marks), `CENTRE_COLOUR`. `RoadCentreLayer.ts` is NOT changed (still builds its own copy of the same three sources: if you add a 4th source there, add it here too).
- CHANGED `src/export/GisLayers.ts`: two new GIS layers `road_centre_view` (polyline, Z, fields SOURCE / ROAD_ID / CLASS / FLAG) and `road_centre_junctions` (point). They show up by themselves in the export panel GIS list.
- NEW `src/export/RasterExport.ts` (pure, runs in node): samples the WHOLE map with `TerrainGenerator.sample()` (20 / 10 / 5 m pixels = 500 / 1000 / 2000 square), writes ONE zip: `terrain_colour.png` (height colours + water by depth + hill shade), `terrain_roadlines.png` (same + key-3 lines, J-xx dots), `terrain_height.tif` (GeoTIFF Float32 metres, placed on the grid), `.pgw` world files, README. Grid like the GIS export: Easting = x + 5000, Northing = 5000 - z; row 0 = north.
- CHANGED `src/export/ExportPanel.ts`: new section 'টেরেন ইমেজ (রাস্টার)' (3 on/off buttons, 3 pixel sizes, download button, progress text). The game freezes a little while sampling (5 m = 4 million samples, slowest).
- NEW `scripts/raster-test.ts` (`npx tsx scripts/raster-test.ts /tmp/out`): new layers valid + zip built. Checked with PIL: PNG 500x500, GeoTIFF reads as float32 with tags, pgw ok. `npx tsc --noEmit` clean.
- NOT done / not seen: the panel in a running browser (button look, freeze time at 5 m), opening the files in QGIS (only PIL was used), key-3 layer itself unchanged. `scripts/export-test.ts` has 3 FAILs (junction_pads 0, road_medians 0, real-3D roads-only M8): SAME 3 on the original zip, not from this change.

## Residential buildings (2026-11-19)
Homes along the C / L / R2 / R4 roads inside the residential (abasik) areas, made by `scripts/residential-place.ts` into `src/buildings/PlacementsResidential.ts`. Full state, rules, areas: `HANDOFF_RESIDENTIAL.md`. Code + headless check PASS, NOT seen in a running game.

## Jungle deadwood + x1.5 (2026-11-20) - code + headless tests PASS, NOT seen in a running game
USER: jangle e sukno porha gach + sukno pata, jangle x1.5 ghono. Full: `CHANGES_DEADWOOD_BN.md`. New TreeKind 21 deadLog, 22 leafLitter (TreeTypes/TreeAssets), `TreePlacement.cellDeadwood`, `dense.thicket.layers` 10, `dense.deadwood` config.

## Road / Rail clash (2026-11-20) - ANALYSIS ONLY, nothing moved yet
USER: 'Road and Rail theke sob dhoroner object relocation koro' (agro / jomi / engineering site road-rail er upor poreche) + 'engineering site gular boundary replace koro SWTP er boundary diye'.
`npx tsx scripts/road-rail-clash-report.ts` prints it. Plant pads ON a road strip (negative = metres inside): stp M8 -22, grid R6-4 -16, mech R6-8 -17, chem R6-2 -16, vehicle R6-3 -16, agro pad R4-5 -13; auto touches rail east-2 (0). Areas (EngineeringZones rectangles) crossed by roads / rail: campus R6-7, mech-works R6-8, vehicle R6-3, automation rail east-2, steel M8, textile R2-74, chemical R6-2, aerospace M8, grid R6-4, tech-park rail north-1, fire-safety R6-12. Plant x/z live ONLY in `InfraSites.ts` (agro: `AgroSite.ts` AGRO_POS); buildings / local roads around them were made with `infraKeepout`, so a move needs a check there.

## Engineering boundary = fencing (2026-11-20)
USER: boundary wall er poriborte fencing. `src/zones/EngineeringBoundary.ts`: thin see-through mesh panel + steel top rail + slim posts (SWTP style), corner posts still group-coloured; colliders / gaps / gates unchanged. Not seen in the game. Road/rail relocation + SWTP boundary question still open (see section above).

## Other docs
`VEHICLE_ENERGY_HANDOFF_BN.md` (energy/station steps), `docs/CHARGING_POINTS.md`, `docs/ROAD_SIGNS_HANDOFF_BN.md`, `CHANGES_*.md`.

## Ring structures, Step 5.3c-1 (S1 cable-stayed) - DONE in code, NOT seen in a running game
- `src/roads/ring/RingBridgeGeometry.ts`: pure mesh data. Shared deck (box girder, parapets, abutments) + `cableStayed()` (one axial mast, tapered, pier to river bed, two cable fans inside the 6 m median). `RING_DESIGNS` picks the design per structure (S1 cable-stayed, S2-S6 plain girder placeholder). Numbers in `CS`.
- `src/roads/ring/RingStructureLayer.ts`: 3D layer, one Mesh per structure, one vertex-colour material, parent = `world.root`. Hooked in `Engine.ts` next to `streetLights` (field, constructor, dispose; CRLF kept).
- Lamps: the existing StreetLights already light the bridge decks (no extra lamps added in S1).
- Check: `npx tsx scripts/ring-bridge-mesh-check.ts` (all pass), `npx tsc --noEmit` clean.
- Rules kept: S3 grade line unchanged; fill over 25 m becomes a viaduct.
- Next: look at S1 in the game (mast position `CS.mastAt`, colours), then 5.3c-2 S2 steel network arch, S3 extradosed, S4 bowstring, S5/S6 box-girder viaducts.

## Ring structures, Step 5.3c-2 (S2 steel network arch) - DONE in code, NOT seen in a running game
- `RingBridgeGeometry.ts`: `networkArch()` + `NA` numbers. Two parabolic steel ribs inside the 6 m median (rise 0.16 x span), 2 x 11 crossing hangers (network), 3 cross struts between the ribs. `RING_DESIGNS[1] = 'network-arch'`. S1 was seen in the game and is good.
- Check: `scripts/ring-bridge-mesh-check.ts` all pass, `tsc` clean.
- Next: S3 extradosed (5.3c-3), S4 truss-bowstring, S5/S6 box-girder viaducts with slender piers.

## Ring structures, Step 5.3c-3 (S3 extradosed) - DONE in code, NOT seen in a running game
- `RingBridgeGeometry.ts`: `extradosed()` + `EX` numbers. One low pylon (7.5 m) in the median at mid-span, standing on the deck (no river pier), 2 planes x 2 sides x 4 shallow cables. `RING_DESIGNS[2] = 'extradosed'`. S2 not yet seen in the game.
- Check: `scripts/ring-bridge-mesh-check.ts` all pass, `tsc` clean.
- Next: S4 truss-bowstring (5.3c-4), S5/S6 box-girder viaducts with slender piers.

## Ring structures, Step 5.3c-4 (S4 truss-bowstring) - DONE in code, NOT seen in a running game
- `RingBridgeGeometry.ts`: `bowstring()` + `BS` numbers. Two steel trusses in the median (top chord rise 0.14 x span, 14 panels, verticals + Warren diagonals, 5 cross struts), deck = bottom chord. `RING_DESIGNS[3] = 'bowstring'`. S2, S3 not yet seen in the game.
- Check: `scripts/ring-bridge-mesh-check.ts` all pass, `tsc` clean.
- Next: S5 and S6 segmental box-girder viaducts with slender piers (5.3c-5; S6 is 800 m long, 100 points, needs a pier count/instancing decision).

## Ring structures, Step 5.3c-5 (S5 + S6 box-girder viaducts) - DONE in code, NOT seen in a running game
- `RingBridgeGeometry.ts`: `viaduct()` + `VI` numbers. Shared deck on slender twin-column piers (one column under each carriageway, tapering) with a cross-beam cap; span 36 m (S5: 1 pier) / 48 m (S6: 15 piers). `RING_DESIGNS[4..5] = 'viaduct'`.
- Column foot = lowest natural ground of 3 road points around the pier minus `VI.embed` (6 m). Ground beside the road is not sampled (pure geometry), so on a steep valley side a column may stand a little high: check in the game and raise `embed` if a column floats.
- No segment joints / haunches drawn (deck depth is the fixed STRUCT.deckDepth that the terrain carve uses).
- All six ring structures now have their own design (S1 cable-stayed, S2 network arch, S3 extradosed, S4 bowstring, S5/S6 viaduct). Seen in the game so far: S1 only.
- Check: `scripts/ring-bridge-mesh-check.ts` all pass, `tsc` clean.

## Ring structures, Step 5.3c-6 (colliders) - DONE in code, NOT seen in a running game
- Problem found in the game: cars drove INTO every ring structure (terrain physics is a heightfield carved under the deck; the deck had no collider, and the render mesh has no top face because the road ribbon draws the asphalt).
- Fix: `RingStructurePhysics.ts` (fixed trimesh body per structure, only near the player, 5 Hz, like SignPhysics; hooked in `Engine.ts` next to `stationPhysics`: field, create, update, dispose). `RingStructureLayer.solids` gives the triangles. `MeshData.collider` = collision-only deck top face (2 cm under the road, NOT drawn, so no z-fight). Deck, parapets, abutments, piers, pylon / arch / truss / cables are all solid.
- Check: `scripts/ring-bridge-physics-check.ts` (Rapier ball dropped on each deck rests on it, ALL PASS), mesh check all pass, `tsc` clean.
- Not tested in the game: high-speed tunnelling through the thin deck trimesh (the top face is one thin surface), ride feel at the abutment joints, thin cables as colliders. If a car still falls through at speed, thicken the collider top (a box slab) instead of the single face.

## Step 5.4 (drive the whole ring) - lake problem FIXED (not seen in a running game)
- Found by `scripts/ring-drive-check.ts` (headless: terrain collider height vs road surface across the pavement, every ring point outside the structures): a lake (x -2414, z 172, R 159, level 18.6) lay beside the LEFT side of the ring at points 526-553 (224 m); the left outer lanes hung over water, no fill (the terrain rule does not fill into water, a structure is made only for a WET CENTRELINE).
- Fix (user decision: move the lake, keep the road out of the water): `src/terrain/Lakes.ts`: a lake candidate is rejected when any ring centreline point (alignment sampled every 20 m, RING_PIS) is closer than `1.3 * R + 60` m (biggest shoreline + pavement half width + margin); the placement loop then draws another position. Only when `Config.roads.ring.enabled`. Ponds (river ends) are not moved.
- Result: lakes now at (1021, 390), (829, -1721) and (2681, 738) (the first one moved from (-2414, 172)); nearest lake to the ring 219 m. The 6 structures are unchanged (same stations). `ring-drive-check` ALL PASS (0 of 15750 samples over 0.25 m), `ring-structures-check` ALL PASS, `tsc` clean.
- Side effect to look at in the game: the old lake place (-2414, 172) is now plain land; the new lake (2681, 738) is a new place (trees, boats or missions that were meant to be at a lake are not tied to coordinates in the code, grep found none). Pond (-920, -2633) is 110 m from the ring (water edge about 33 m from the centreline), it is fine but the closest.
- The outer 25 % of the half width is left out of the drive check on purpose (slope starts at the pavement edge, a 3.9 m cell straddles it).

## Ring structures: joint between road and bridge (car jolts sideways) - FIXED in code, NOT seen in a running game
- Cause: at the first / last deck point the terrain collider (3.9 m cells) lies below the road (ground under the approach slab is carved) and dips just BEFORE the structure; the deck collider started exactly at the end, so a car went into the dip and hit the deck edge.
- Fix: the collision-only deck top (`MeshData.collider`) now runs `COLLIDER_EXT` = 2 road points past both ends, level with the road (-5 mm), faces up. `RingStructurePhysics` builds the trimesh with `TriMeshFlags.FIX_INTERNAL_EDGES` (same as TerrainPhysics) so seams do not push a wheel sideways.
- Check: `scripts/ring-bridge-physics-check.ts` drops a ball mid-span, 8 m before the start, 8 m after the end and 4 m inside both ends of every structure: 30 balls, ALL PASS. `tsc` clean, mesh check ALL PASS. (The check uses the structure mesh only, not the terrain collider.)
- If a car still jerks: tell which end / structure; next tools are a thicker slab (boxes) instead of the single top face, and a finer terrain collider cell size near the ring.

## City Mall relocation (West of J1) - M1 (site) DONE in code, NOT seen in a running game
- The mall plot moved to the user's red area west of J1 (124,843 m2, smooth outline, flat pad floorY 18.42, ash-concrete apron up to 16 m towards the roads (MallManager.buildApron, NOT seen in a running game), 15 m clear of roads / rail, outside the J1 ground zone). MallBuilder / parking / spawn / door crossing still use the OLD mall spot: that is M2 / M3. Full state + next steps: `HANDOFF_CITYMALL_RELOCATION_BN.md` (Part B4). `start-test` fails until M3 (spawn / start lot).

## J1 AI cars inside the star (STEP J1-AI2, 2026-11-15) - code + headless test PASS, NOT seen in a running game
- AI cars never appeared inside the J1 star: arms start 315 m from the centre, normal spawn ring is 110-260 m, physics radius 300 m. Fix: `TrafficManager.trySpawnJ1` places cars in the lane zone (`RouteBuilder.startInJ1`). Details + how to test: `CHANGES_J1_AI_BN.md` (section J1-AI2). Test: `scripts/j1-ai-spawn-check.ts`. `tsc` / `npm run build` not run (no node_modules).

## Traffic signal design STANDARD (STEP SIGNAL-1, 2026-11-15) - code + headless test PASS, not wired into the game yet
- `src/traffic/SignalStandard.ts`: pure maths (no three.js). Yellow = t + v / (2a + 2gG), all-red = (W + L) / v, pedestrian walk + clearance, saturation flow (HCM 1900 per lane or IRC:SP:41 525 per m), PCU of mixed traffic, Webster cycle, green split, capacity, HCM delay, LOS, MUTCD signal head layout. `designSignal(input)` returns the full design + a step-by-step report, `signalReportText(report)` gives plain text (for the download button added later).
- Every source is in `SIGNAL_SOURCES` with a `checked` flag (opened and read = true). NOT opened: HCM (formulas recalled), Webster 1958 original, Austroads. Every default in `SIGNAL_DEFAULTS` is 'standard' (has a source) or 'assumption' (max cycle 120 s, min cycle 30 s, Y limit 0.85). The report prints both. PCU table (IRC Table 3.1) must be checked against the printed page.
- Test: `scripts/signal-standard-test.ts` (hand-calculated numbers + a J1 worked example with ASSUMED demand: cycle 95 s, LOS C). The existing game signals (TrafficSignals.ts, fixed 3.2 / 2.2 / 26 / 16 s) are NOT changed yet.
- NEXT (STEP SIGNAL-2): J1 only. TrafficSignals.makeJ1 takes its yellow / all-red / greens from `designSignal` using the real J1 geometry (W of each movement from the movement paths, crossing distance, pocket storage vs vehicles per cycle). Then the rest of the map one junction type at a time. Download button: later.


## J1 signal masts at the 4 corners (STEP J1-SIG, 2026-11-15) - code + headless test PASS, NOT seen in a running game
- The J1 signal used 8 plain 5.4 m poles at the kerb. Now ONE lighting-stand MAST per corner of the crossing box (the user's 4 red dots, arm frame o = 19.75 + 0.9 m setback, s = 19.75), 4 masts, 12 heads.
- Each mast: stepped base + tapered 8-sided pole (9.4 m), curved tapered mast arm (20.1 m, 7.2 m high at the pole, arches +0.6 m) over the 4 through lanes + 2 pockets of its arm, heads hang from it with black back plates, swan-neck street luminaire at the pole top (warm glow at night, follows `environment.lampOn`).
- Heads: through leg = 2 heads (over lane 2 and lane 4), pocket leg = 1 head (over the pockets). Lowest point of every head >= 5.48 m. Phases / timing / stop line / AI braking are NOT changed (24/9/24/9 s, 8 legs).
- Files: `src/traffic/J1MastSpec.ts` (numbers), `J1SignalMasts.ts` (mesh, 3 draw calls, ~3000 tris), `TrafficSignals.makeJ1` (head positions, `SignalArm.mast/headH/extraHeads`, `SignalPad.masts`), `TrafficLightLayer.ts` (mast legs have no own pole, extra heads share the leg colour), `Engine.ts` (create / update(lamp) / dispose).
- Test: `npx tsx scripts/j1-signal-mast-check.ts` (ALL PASS). `j1-ai-check`, `j1-ai-spawn-check`, `j1-game-check` still PASS. `tsc --noEmit` 0 errors. `traffic-signal-test` fails the same way as BEFORE (0 junctions, headless loader).
- NEXT: look at it in the running game (pole position vs the red dots, arm length 20 m may look long: shorten `tipO` / add a second mast on the island if wanted; pole collider is not made).
- FPS A/B: `?j1masts=0` in the game URL leaves the four masts out. Measured headless: masts build 18 ms, 3 draw calls, ~3000 tris, no per-frame cost beyond one colour set: they are NOT the heavy part. Use F2 / `?perf=1` (FPS, draw calls, triangles) and `?quality=low`, `?shadow=off`, `?merge=0` to find the heavy system. User reported heavy load / PC hang on 2026-11-15, cause NOT found yet (nothing since the merges was seen in a running game).

## J1 signal masts MOVED to the red dots + perf report breakdown (2026-11-15)
- The user's red dots are the 4 MEDIAN ISLAND HEADS (arm frame o = 0, s = 19.75, the refuge gap of the zebra), not the box corners. Masts now stand there (o = 0, s = 19.75 + 0.8, base on the 0.14 m island). The mast arm (18.9 m) runs over the inbound side (+o): pocket head at o 1.5, through heads at o 10.6 and 17.9. `MAST_S_IN`, `MAST_ISLAND_H` in `J1MastSpec.ts`. `scripts/j1-signal-mast-check.ts` ALL PASS, tsc 0 errors.
- Known weak point: the heads hang only ~3 m beyond the stop line (far side of the zebra), a stopped driver looks up steeply at them. If that is a problem in the running game: add near-side heads behind the stop line (extra poles) or lower the arm.
- PerfOverlay: `setProbe(scene, camera)` + `heavyList()`: "Copy report" now ends with the heaviest visible meshes (STEP PERF-1). Perf analysis of the user's 5 screenshots + the next steps: `PROMPT_PERF_FIX_BN.md`.
- CORRECTION (same day): the median island of an arm is at o = -5.15 .. -2.15 (centre -W = -3.65), NOT at o = 0 (that is the right pocket = road, where the mast had stood on the zebra). Mast pole now at o = -W, s = 19.75 + 0.8; arm 22.6 m long. `j1-signal-mast-check` now tests the pole base circle is INSIDE the median island polygon of `buildOpenJ1Plan()`.
- Perf: `PROMPT_PERF_FIX_BN.md` rewritten with the 3 real reports (top consumer: marineFish 1.18 M triangles in 1 mesh, then fill-buildings, trees, CityLibrary); it is the prompt for the next chat.


## PERF FIX (game heavy, PC hangs; GTX 1050, preset low) - plan: PROMPT_PERF_FIX_BN.md, steps 1-8 one by one
Status: **Step 1 DONE (marineFish)**, steps 2-8 not started. Details: `CHANGES_PERF_STEP1_MARINEFISH_BN.md`.
- Step 1 result (headless script, same formula as the F2 HEAVIEST list; NOT yet measured in a browser): marineFish 1,178,496 triangles -> 0 when no water is near, ~4 k in the open sea at low (worst case 39 k with no view culling, hard cap 56 k). Cause: 2232 triangles per fish (ten 12x9 spheres for eyes/fins) and 528 zero-scaled slots always drawn.
- How: `ReefFish.buildReefFishGeometry(detail 0|1|2)` (840 / 208 / 130 triangles), `MarineLife` packs only living, in-view, near fish into 3 instanced meshes every frame (`mesh.count`), `idle()` hides them when no water is near (called from `Underwater.update`), new `Q.marine*` fields in all 3 presets, one more line in the F2 report. Test: `npm run test:marine-fish`.
- NEXT: user takes F2 -> Copy report at the same 3 places and sends it (compare the `marineFish` line and the total), then Step 2 = trees (`vegetation > trees kind0..17`, target <= 400 k triangles at low).
- Not part of this job and unchanged: J1 signal masts (not the cause), `quality-density-test` (old FAIL).

## Mobile version (2026-11-15) - code + headless UI test, NOT seen on a real phone
- Landscape touch UI: steering wheel + GAS / BRAKE pedals + EASY MODE (AUTO cruise), joystick on foot, flight / boat layouts, feature menu. Files: `src/input/TouchControls.ts`, `InputManager.ts`, `VehicleManager.fixedUpdate`, `Engine.ts` (`setTouchMode`), `Minimap.ts`, `VehicleHUD.ts`, `index.html`, `public/manifest.webmanifest`. Details + checks: `CHANGES_MOBILE_TOUCH_BN.md`. Test on a PC with `?touch=1`.

## 360 photo viewer (2026-11-16)
User thought the 360 photo would turn with the mouse; the JPG is flat in a normal viewer. Added a standalone HTML viewer export (`src/ui/Photo360Viewer.ts`, panel row "ফাইল": both / JPG / viewer). Details: `HANDOFF_360_PHOTO_BN.md` (UPDATE section). `npx tsx scripts/photo360-test.ts` 54 PASS; tsc for Photo360.ts and the browser check NOT run.

## Menu auto-hide (STEP AUTOHIDE-1, 2026-11-16) - code done, partial tsc PASS, NOT seen in a running game
- New `src/ui/AutoHide.ts` (`autoHide(el)`, `holdUi(key, on)`, `wakeUi()`). Tagged menus are hidden at the start, fade in on mouse move / touch / press, fade out after 3.5 s without input. They stay while the pointer is over one, or while a panel holds them open.
- Tagged: top-left button row (`Toolbar.ts`: Tour, settings gear, 360 photo, export buttons), info board bottom-left (`HUD.ts` `board`). `SettingsMenu.ts` calls `holdUi('settings', ...)` in open / close.
- NOT tagged: minimap + X Y Z chip, vehicle controls, crosshair, speed gauge, area name banner, weapon chip, vehicle menu (modal).
- STEP AUTOHIDE-3 (user screenshot, 3 red circles): hidden = button row, info board, X Y Z chip (`Minimap.ts` `coords`), Missions button (`MissionManager.ts` `chipBtn`, `holdUi('mission')` while its panel is open). Gold chip is NO LONGER tagged (not circled): it stays visible; to hide it again add `autoHide(this.chip)` in `GoldHUD.ts`. START / tracked-mission chips stay visible. Logic test in headless Chromium: hidden after ~4 s without input (PASS).
- STEP AUTOHIDE-2: `holdUi` also in `TourUI.ts` (`showSites` / `hideSites`), `Photo360.ts` and `export/ExportPanel.ts` (`open` / `close`), keys 'tour', 'photo360', 'export'. Their panels now keep the button row visible while open.
- Checks: `tsc` on AutoHide, Toolbar, GoldHUD alone = 0 errors. Full `tsc` and `npm run build` NOT RUN (no node_modules, no network). Not tested in a browser or on a phone.
- NEXT: look at it in the game (PC + phone).

## Pointer: rail-corridor city road (CRR)
The 4-lane road along the rail viaduct (pier row = median) is in `HANDOFF_CITY_ROAD_DESIGN.md` section 11 (CRR-1, CRR-2, CRR-1b, CRR-2b, CRR-5a, CRR-5b, CRR-2c and CRR-2d (all 5 gap-exit connectors, data regenerated, crr-check no FAIL, see section 11 'CRR-2d FINAL'; flag still OFF) done 2026-11-19 (5b: the roads are in the game behind Config.roads.corridorRoads, default OFF; 14 rail piers stand in the 5 loops; 2c: the exact pier test finds NO passing loop on any line at V50, src unchanged, flag stays OFF, an engineer proposal 'gap exit' waits for the user's OK, see section 11): `scripts/city-rail-road-reach.ts`, `scripts/city-rail-road-loops.ts`, `scripts/crr-export-data.ts`, `scripts/crr-check.ts`, `scripts/crr2c-geo.ts`, `scripts/crr2c-gaps.ts`, `scripts/crr2d-connectors.ts`, `tools/city-rail-road-plot.py`, `tools/crr5b-plot.py`, `tools/crr2c-plot.py`, docs/city_rail_road_reach.*, docs/crr5b_roads.png, docs/crr2c_piers.png). Road work uses that file and `HANDOFF_ROAD_DESIGN.md`, not this one.

## Residential road level (2026-11-19, step RL1) - code + headless checks PASS, NOT seen in a running game
C / L / R2 / R4 roads inside the flat residential zones are now laid on the flat ground (`RoadNetwork.reprofileResidential`, called at the end of the TerrainGenerator constructor; `ResidentialFlat.weightAt`). The trench beside the roads is gone (R2-75: 4.7 m -> 0.0). Buildings regenerated (1671). Details, numbers, open items (RA-N / RA-SW = RL2): `HANDOFF_RESIDENTIAL.md` section 9. New scripts: `scripts/res-level-scan.ts`, `scripts/res-level-check.ts`.
RL2 (2026-11-19): all 9 residential areas (RA-N, RA-SW too): road follows the smoothed ground (raised in hollows), 28 m flat terrace beside the road, buildings regenerated (1883). `HANDOFF_RESIDENTIAL.md` section 10. New file `src/terrain/ResidentialAreas.ts`.
RL3 step 1 (2026-11-19): junctions between two moved residential roads now have one height (branch ramps to the through road inside its grade limit, `RoadNetwork.harmonizeResidentialJunctions`; check `scripts/res-junction-check.ts`). RA-N / RA-SW worst step beside the road 5.3 / 3.2 m -> 1.5 / 1.5 m, buildings 1892. `HANDOFF_RESIDENTIAL.md` section 11. Game NOT looked at.
RL3 step 2 (2026-11-19): west-homes 14 m was R4-29 ending inside the R6-15 bank (13 m high), not the rail: that stub is cut back 56 m (`RoadNetwork.trimResidentialStubs`). 3-4 m hole at R2-76 start = orphan station pads (host road F6 does not exist) - open question. `HANDOFF_RESIDENTIAL.md` section 12. Game NOT looked at.

## Video recorder (2026-11-19)
USER: "game a highquality game video recorder add koro, social media te publish korar jonno, baire theke sound add kora jabe". Done in code: `src/record/VideoRecorder.ts` (panel, toolbar 🎥, key F9, canvas crop + MediaRecorder + audio mix), `AudioTap.ts`, `VideoRecorderMeta.ts`, `Engine.ts` (`videoRecorder.onFrame()` right after `renderer.render`), `main.ts` (`installAudioTap()` after `trackAudioContexts()`), `scripts/video-recorder-test.ts` (PASS). Details: `CHANGES_VIDEO_RECORDER_BN.md`. Open: browser check, full-project tsc.

## Tree colour + banyan (2026-11-21)
Leaves were too light / yellow-green; now mostly deep green with some variety (`LEAF_FAMILIES` in `TreeChunkBuilder.ts`, atlas hue/light in `TreeAssets.ts`, `Config.vegetation.leafDark`). Bot (banyan) crown was a tight tangled dome; now long near-horizontal limbs (`Style.horiz`, `STYLE_BOT`). See `CHANGES_GUM_TREE_BN.md` v7. Game not run in the sandbox: check in the game and tune.
Triangles: ~93 % of a normal tree's near-LOD triangles are branch tubes (3x dal-pala); level-3 twigs now 3-point, level-2 3-sided (-27 % per tree, same shape). See `CHANGES_GUM_TREE_BN.md` v7b. Bot is almost never the cost.
Bot (banyan) is now a SIMPLE tree (`Style.simple`, like the gums): few limbs, big leaf cards, ~2.5k near-LOD triangles (was 13k). See `CHANGES_GUM_TREE_BN.md` v7c. `simple` can be used for any other kind to make it cheap.
Small broadleaf trees (< 10 m) are thinned to 25 % (`Config.vegetation.smallTrees`, `TreePlacement.thinSmall`), position-hash so stable. See `CHANGES_GUM_TREE_BN.md` v7d.

## Real trees Step 1 (2026-11-21)
- broadleaf/oak/vase/slender reshaped (tall bare trunk, few limbs, hanging gum leaves, simple:true); ~4x fewer triangles. See CHANGES_REAL_TREES_BN.md. tsc PASS, not seen in game yet. Next: user feedback, then other kinds if needed.

## Real trees Step 2 (2026-11-21)
- Jungle floor: more dry leaves (x2.7), more flowers, grass back in jungle (Config grass.jungle). Tree shadows only at shadow level high (setTreeShadows in Engine apply); low class starts at shadow low. See CHANGES_REAL_TREES_BN.md. tsc + shadow test PASS, not seen in game.
- Step 2b (2026-11-21): jungle grass shorter (tall 0.85), flowers taller (tallFlower 2.0), lighter JUNGLE_GREEN, lata-pata share 0.65. tsc PASS, not seen in game.
- Step 2c (2026-11-21): brighter sun (DayNight lightI 2.3 / 4.2, hemiI lower), bigger shadows (SHADOW_SPECS low 2048/210, medium 4096/300, high 4096/450), tree shadows at medium+high. tsc + daynight + shadow tests PASS, not seen in game.
- Step 2d (2026-11-21): krishnachura red bloom cards at 60% (PalmAssets bloom 7, TreeAssets far x0.6). tsc PASS.
- Step 2e (2026-11-21): city lawn grass taller (grass.city.height 1.5 = ~30 cm) and 3x denser near (grass.city.dense 3), tuft base 0.005 under ground. tsc PASS, not seen in game.
- Step 2f (2026-11-21): smooth 5-tri grass blades near LOD (grass.look.smoothBlades), per-tuft colour palettes (GrassManager), flowers as tall as grass + 6 coloured kinds (daisy slot = marigold, clover slot = cosmos), city lawn chance x grass.city.dense 1.8 (the 2e extra-tuft idea was reverted), jungle grass chance 0.2. tsc PASS, not seen in game.

## Buildings facing the road + new start + parking (2026-11-21)
USER: rotate city_hall / dc_office / office-tower to face the 8-lane road; city_hall a bit west; game start = near the City Mall entrance looking at it; parked fleet at X -308 Z -67 nose to the road.
- `src/buildings/Placements.ts`: office-tower (-240, 25) yaw -2.2211 (faces J1-S arm); dc_office (-211, -50) -> (-151, 75) yaw -2.2633 (a 96 x 76 block facing the road no longer fits at the old spot); city_hall (-55, -151) -> (-65, -171) yaw 2.501 (10 m west, 20 m south, faces J1 E arm). Front = +Z, yaw = atan2(dx, dz) to the road.
- `src/core/Engine.ts`: start = mallToWorld(east door lx + 25, 0) facing the east door (ASSUMED: screenshot 4 HUD was hidden, so exact coordinate not known). Parked fleet: FLEET_POS (-308, -67), FLEET_YAW 0.9193 (nose to J1-S), `fleetSlot()`; ONE row (lat -20..14.5 m, all nose to the road): 6 small vehicles, bus, tank; heli at lat 30 (a bit apart). Nothing stands behind the row any more because 18+ m back is inside the mall glass wall (screenshot). Old lot-based slots removed. The old parking lots in ParkingSite (F4) are still drawn at the old place (not touched).
- Checks: `tsc --noEmit` PASS; `building-on-road-check` 0 flagged; `start-test` updated (start 15-45 m from east door). NOT seen in a running game.
- NEXT: look at it in the game; if the start point differs from screenshot 4, send its X/Y/Z.

## Old parking lots removed + new fleet parking place (2026-11-21)
USER (screenshot, X marks + circle): remove the old lots beside F4 (mall lot, side drive, EVLAB lot with the H pad) and make a parking place for the fleet.
- `ParkingSite.ts`: `OLD_LOTS = false` -> `PARKING_LOTS = []` (no drawing, no tree/grass keep-out there) and `buildParkingGeometry()` returns empty. MALL_LOT / EVLAB_LOT / SIDE_LOT constants stay (Jobs.ts depot markers still use them). New `FLEET_PARK` (-308, -67, yaw 0.9193) + `fleetToWorld(lat, back)`.
- `ParkingLots.ts`: `DrapedBuilder` takes a frame function; new asphalt pad (lat -25..39, back -8..8), kerb on the road side, 6 bays (4.5 m), bus + tank boxes, H ring at lat 30. Ground there is flat (~18.4 m, mall pad).
- `Engine.ts` uses `FLEET_PARK`; `Roadside.ts` HEDGE_LOTS = [] (no hedges along the removed lots). Fuel / charge stations and the Main Station lot are NOT touched.
- Checks: tsc PASS; parking-fence-test PASS (threshold 500 -> 100 triangles). NOT seen in a running game. Open: Jobs.ts depot markers at the old lot places.

## Splash image effects removed (2026-11-22)
User: remove only the effects on the splash screenshots. In `src/ui/Splash.ts` (CSS block 'Image effects removed'): no zoom / blur on the slide images, no glow pulse on the frame, vignette, light sweep and dust hidden. Logo intro, grid, glow, tips, loading bar and the cross-fading slides with captions are unchanged. To undo: delete that CSS block. tsc --noEmit PASS, npm run build PASS; game look NOT run.

## Junction RT-E ramp interchange (2026-11-22)
Plan only: see `HANDOFF_JUNCTION_RTE.md` (ring x J1-E at X 2335 Z 1438, steps RE-0 .. RE-11, one per chat). `HANDOFF_ROAD_DESIGN.md` 24.9 points to it. No code changed, nothing run.
RE-0 (site check of RT-E) done: see `HANDOFF_JUNCTION_RTE.md` section 10. New: `scripts/rte-site-check.ts`, `tools/rte-site-plot.py`, `docs/RTE_SITE.txt`, `docs/rte_site.json`, `docs/rte_site.png`. No src change.
RE-1 (type options of RT-E) done: see `HANDOFF_JUNCTION_RTE.md` section 11. New: `tools/rte-types.py`, `docs/RTE_TYPES.txt`, `docs/rte_types.json`, `docs/rte_types.png`. No src change.
- 2026-11-22 STEP 5 (RT-E): tail merge flush into the main pavement + old arm wedge strips removed (Config.roads.junctionRteWedges false); see HANDOFF_JUNCTION_RTE.md section 28.

## CI build fix TurnRound (2026-11-23)
GitHub Actions build failed: `src/traffic/TurnRound.ts(88,11) TS6133 private right() declared but never read`. Removed the unused `right()` method (no other use). `npx tsc --noEmit` PASS, `npm run build` PASS (local). Not pushed/seen on GitHub yet.

## Hatikamrul interchange merged into the main game (2026-11-23)
The Hatikamrul-type interchange work (HANDOFF_HATIKAMRUL.md, HK-0 .. HK-9b) was merged onto the current main game with a 3-way merge (base = the older copy inside hatikumrul.zip). 0 conflicts. Files: new src/roads/ring/{NodeViaductData,HkInterchangeLayer,HkRampData,HkRamps,HkRampMesh,RingProfileData.hk}.ts; changed RoadNetwork.ts, Engine.ts, Config.ts (merged), RingProfile.ts, RingBridgeGeometry.ts (main had not changed these); scripts/hk-*, tools/hk-*, docs/HK_*. Switch: Config.roads.hatikamrul.enabled (default FALSE = game unchanged; TRUE = ring goes over the ring S node, node viaduct + 4 loop ramps).
Checks run here: tsc PASS; npm run build PASS; ring-structures-check 5 PASS (OFF); with the switch ON: hk-ramps-check 10 PASS, hk-node-physics-check 16 PASS, hk-ramp-mesh-check 9 PASS + 1 KNOWN FAIL (M7 terrain pokes through SE ramp, to be fixed in HK-9b2). ring-facade-check fails the same lines as before the merge. NOT run: game look (no screenshot). Not built yet: C-D roads, slips, markings, infield, traffic AI (HK-9b2 .. HK-12).

## Hatikamrul interchange: HK-9b2 + HK-9c-1 (2026-11-23)
Terrain cut along the loop ramps (HkTerrain.ts, RoadNetwork.apply wrapper) and the paving that joins the loops to the ring deck (HkDeckPaving.ts, HkInterchangeLayer.ts, scripts/hk-paving-check.ts). Switch Config.roads.hatikamrul.enabled still default FALSE. tsc PASS, npm run build PASS, HK checks ON: ramps 10, mesh 10, node physics 16, paving 12 PASS, 0 FAIL; ring-structures-check 5 PASS OFF and ON. NOT RUN: game look. Next: HK-9c-2 (C-D roads + slips), see HANDOFF_HATIKAMRUL.md sections 20 - 21.

## Hatikamrul switch ON (2026-11-23)
User could not see the interchange (switch was OFF): Config.roads.hatikamrul.enabled is now TRUE. Ring S node (X -1133, Z 2302) shows the raised ring, node viaduct and 4 loop ramps; C-D roads / slips / traffic are still missing (HK-9c-2 onward), so cars cannot drive from the arm / link onto the loops.

## Hatikamrul interchange: HK-9c-2 sub-step 1 (2026-11-23)
Data only (scripts/hk-cd-roads.ts, docs/HK_CD_ROADS.txt, docs/hk_cd_roads.json), src NOT changed. The 8 pieces (4 C-D + 4 slips) as centrelines with levels; findings: the J1-S arm curves away from the HK straight frame (x +14.7 m at 367 m), the C-D / slips meet the arm structure, the link structure (water from about 520 m) and the ring river arch bridge (x 311 .. 431). 0 FAIL, 10 WARN. NOT RUN: tsc, npm run build, game look. Details: HANDOFF_HATIKAMRUL.md section 22. Switch off: Config.roads.hatikamrul.enabled = false.

## Hatikamrul interchange: HK-9c-2 sub-step 2 (2026-11-23)
The dry stretches of the 8 C-D / slip pieces are now real ramp roads (HK-*), built by RoadNetwork.addHkCdRoads(), called as the LAST road step in TerrainGenerator (the first try inside addJ1Arms moved old R2 / RTE / CRR roads; now all 211 old roads and 56 old bridges are identical with and without the call). Data: src/roads/ring/HkCdRoadData.ts (generated by scripts/hk-cd-road-data.ts). Build check 42 PASS 0 FAIL; found: SLIP-NW lifted over R2-35.2, CD-W-S meets R2-8.2 (cut away, decision in sub-step 3). NOT RUN: tsc, npm run build (no node_modules here), game look. Details: HANDOFF_HATIKAMRUL.md section 23. Switch off: Config.roads.hatikamrul.enabled = false.

## Hatikamrul interchange: HK-9c-2 sub-step 3 (2026-11-23)
Twin bridges for the parts over water / beside the old arm and link structures (CD-E-S 232 m, CD-W-N 224 m), same addHkCdRoads(); old network still identical. Build check 0 FAIL. Open: east slips cannot merge on the ring arch bridge, CD-W-S meets old road R2-8.2 (both still cut away). NOT RUN: tsc, npm run build, game look. Details: HANDOFF_HATIKAMRUL.md section 24.

## Hatikamrul interchange: HK-9c-2 sub-step 3b decisions (2026-11-23)
No src change. R2-8.2 cannot be passed over / under (11 % grade or a 7.6 m trench): decided to cut R2-8.2 back at the west C-D (step 3c, data src/roads/r2/R2NewLineData.ts, re-run b7-r2new-check). East slips: twin bridge beside the ring arch bridge, merge after x 431 (step 3d). Details: HANDOFF_HATIKAMRUL.md section 25.

## Hatikamrul interchange: HK-9c-2 step 3c (2026-11-23)
R2-8.2 (old small road, src/roads/r2/R2NewLineData.ts) is cut back by 4 data points so it ends 12 m west of the west C-D; CD-W-S is now the full 608 m piece (was 352 m). The C-D generator got a Catmull-Rom resample and a small radius relax (<= 0.5 m) so the S-bend passes R >= 92.5 m (94.5 / 95.5 m). Build check 0 FAIL; of the 211 old roads only R2-8.2 changed (b7-r2new-check, ring checks: same counts). NOT RUN: tsc, npm run build, game look. Next: step 3d (east slips). Details: HANDOFF_HATIKAMRUL.md section 26. Switch off: Config.roads.hatikamrul.enabled = false.

## Hatikamrul interchange: HK-9c-2 step 3d (2026-11-23)
User drew a new river course: the river east of the node is moved 220 m east (src/terrain/RiverNetwork.ts moveHkRiver, only when Config.roads.hatikamrul.enabled); the ring river bridge follows by the wet rule (ring structure S1 now stations 552-680). East slips SLIP-NE / SLIP-SE are full dry pieces (no twin bridge needed). Generator: slips take the ring level inside the ring footprint. Build check 0 FAIL; old checks same counts; old roads M8, R6-3, R2-40.1, R2-33 changed slightly (near the new river); lakes identical. NOT RUN: tsc, npm run build, game look (river, valley walls, ring dip at the old bridge place). Details: HANDOFF_HATIKAMRUL.md section 27. Switch off: Config.roads.hatikamrul.enabled = false.


## 300 ft junction (J300): J9-a done 2026-11-25
See HANDOFF_JUNCTION_300FT.md section 26. Switch: Config.roads.junctionJ300.enabled or ?j300=1 (J300Switch.ts). With it ON the old R6-9 is not built and the old R4-9 stops at the R4 arm join. J4-R4 was rebuilt (the uploaded zip lacked it). Next: J9-b terrain carve.

- 2026-11-25: build fix 2 (J300SolidMesh.ts `inRing` takes `readonly number[]`), see HANDOFF_JUNCTION_300FT.md section 39.

- 2026-11-25: FISH-REAL + ROCK-REAL: pond fish now use ReefFish model + patterns (AnimalManager.ts `POND_FISH`), land + seabed rocks use `buildRockGeometry` + `applyRockTexture` (RockAssets.ts). Details + what was not touched: CHANGES_FISH_ROCKS_BN.md. Real `npm run build` passes.

- 2026-11-25 (round 2): ROCK-REAL 2 (new `applyRockTexture`, no cartoon cracks) + PLANT-REAL (seaweed ribbons, staghorn + brain coral with procedural skins, SeabedDecor.ts). See CHANGES_FISH_ROCKS_BN.md "ROUND 2". `npm run build` passes; shaders compile in glslang; not seen in the game yet.

- 2026-11-25 (round 3): FISH-MORE / FISH-COLOR (more schools, ~30 bright species, shallow-water fish) + SEA GRASS meadows, underwater FLOWERS, LILY PADS + LOTUS on fresh water (SeabedDecor.ts kinds 4-7). See CHANGES_FISH_ROCKS_BN.md "ROUND 3". Build passes; not seen in the game yet.

- 29 Nov (City Mall C8b): `src/characters/ControllerStall.ts` + `Player.ts` use `moveWithStallRetry` (Rapier character controller stall: zero movement at exact contact offset). See HANDOFF_CITYMALL_10FLOOR_BN.md Step C8b.

- 29 Nov (JUNCTION merge): Junction_all_changed_until_AI.zip (auto junction `all`, deny list, flare, centre line, U-turn units, 40 auto pads) evcity.zip er upor boshano hoyeche. 12 ta file bodlano + notun src/roads/UTurnUnits.ts, scripts/uturn-design.ts, docs/UTURN_DESIGN.txt, docs/uturn_design.json, CHANGES_JUNCTION_STEP1_BN.md. Boshanor age shob bodlano file er game version = junction chat er base (kono onno change harano hoy nai). Check: `tsc --noEmit` 0 error, `vite build` OK, mesh-check ALL PASS, graph-check ALL PASS, uturn-design ALL PASS (15 unit). Browser e game dekha NOT RUN. Baki kaj: PROMPT_JUNCTION_NEXT_CHAT.md (Step 4c: AI gari U-turn, 5 ZONE R4, ...). Switch: Config.roads.autoJunction.{enabled, all, deny}, Config.roads.uturnUnit.enabled.

- 29 Nov (JUNCTION Step 4c): AI cars (sedan / jeep / pickup, 3-6 % per driver) U-turn nibe R4 unit e: Config.roads.uturnUnit.ai, Route.ts unitAhead / unitTurn, RoadGraph unitsOf / unitShift, UTurnUnits unitTurnPoints, UTurnGap unitVehicleOk. Unit er bhetor shob gari shifted lane e (9.9 m). graph-check ALL PASS (unit routing), mesh-check, uturn-design, tsc, vite build OK. Browser e dekha, Rapier physics e half circle NOT RUN. Porer step: Step 5 ZONE R4 (PROMPT_JUNCTION_NEXT_CHAT.md).

- 29 Nov (JUNCTION, limit shesh): junction er BAKI KAJ er puro list, niyom, check command ar game e dekhar jayga CHANGES_JUNCTION_STEP1_BN.md er shesh section 'BAKI KAJ / NEXT CHAT E JAWAR JONNO' e. Porer step: Step 5 ZONE R4. 8 / 6 lane e U-turn nai (shudhu R4), alada design lagle user er OK nao.

- 29 Nov (JUNCTION Step A+B): U-turn unit e rHollow 7.6 -> 8.0 m (swept path: body corner sedan 0.31 m / pickup 0.20 m clearance, ager 7.6 e 7 / 19 cm kete jeto), siting maxBendDeg 10 -> 15, maxGrade 4 -> 4.5 % (R4 arterial limit 6 %, grade 5 % e pad end level 2 cm FAIL korto). Unit 15 -> 20, tarpor maxHigh 3 -> 4.5 m (design engineer decision) = 23 unit (46 U-turn), roads with none 8 -> 3. Notun scripts/uturn-coverage.ts (DRY per-road report + option table), docs/UTURN_COVERAGE.txt. graph-check: unit route jump ekhon unit window er moddhe (jump 5.39 m), puro route er bahire junction pad jump NOTE hoye dekhay (8.62 m, Step 6). uturn-design / mesh-check / graph-check ALL PASS. Config.roads.uturnUnit.ai.maxOuterR ekhono 7.6 (bodle ni). Aro relax e max +1 unit, coverage ekhane shesh. Baki: Step 5 ZONE R4.

- 29 Nov (JUNCTION Step 5 ZONE R4): roadside vs 23 unit DRY check (scripts/uturn-roadside-check.ts, docs/UTURN_ROADSIDE.txt): median lamp / tree / old median / old footpath / building = 0 conflict, 16 street light conflict THIK KORA (StreetLights.ts unit range skip, 3316 -> 3300). ZONE flag: 9 of 23 unit built-up (unitInZone, docs/uturn_design.json), ZONE rule UT_ZONE (kerb + footpath + verge 2.15 m bahire, DATA ONLY, game ekhono shob R4 OPEN). uturn-design / mesh-check / graph-check ALL PASS. Baki: 21.6b e R4-ZONE build hole utEligible halfWidth 10.0 + roadHalf per stretch; Step 6 deny pad unlock.

- 29 Nov (JUNCTION 8-lane, J-1 Jx-a T14): user chose the 8-lane taps first (ring M8 first, cut / fill allowed). New scripts/ringtap-site.ts (read only), docs/RINGTAP_T14_a.txt + ringtap_T14_a.json: site check + design sheet of T14 (R4-8 on M8, st 2090), ALL PASS; proposal compact trumpet, loop on the R- / STEM side. Run: `node --experimental-transform-types --import ./scripts/reg.mjs scripts/ringtap-site.ts T14 docs`. HANDOFF_ROAD_DESIGN.md 24.7 status updated. tsc / vite build / game look NOT RUN. Next: J-1 Jx-b (geometry data) after the user's OK; U-turn Step 5b and Step 6 stay open.

- 29 Nov (JUNCTION 8-lane, J-1 Jx-b part 1 T14): ground LEFT SLIPS M1 / M2 as pure data: src/roads/junction/RingTapGeometry.ts (not imported by the game), scripts/ringtap-geom-check.ts, docs/RINGTAP_T14_b.txt + ringtap_T14_b.json. ALL PASS (R 50, spirals, decel 129.6 / accel 270.1 m, spacing, no water / building / rail, cut max 10.3 / 11.7 m). Jx-a CORRECTION: the trumpet loop would be on the FAR side of the ring (not R- / STEM). Part 2 (right turns): user said 'you are my engineer', DECISION = DIAMOND with far-side terminal (stem rises and crosses over the ring at +7.8 m, M1 / M2 join the stem on the near side, 2 short far-side ramps + ground terminal); reasons in HANDOFF_ROAD_DESIGN.md 24.7 row J-1b. Trumpet and semi-direct pair NOT used. Run: `node --experimental-transform-types --import ./scripts/reg.mjs scripts/ringtap-geom-check.ts T14 docs`. tsc strict on RingTapGeometry.ts 0 error; script tsc, npm run build, game look NOT RUN.

- 29 Nov (RING U-TURN Step 1, read only): 8-lane ring M8 U-turn site sheet. NEW scripts/ring-uturn-site.ts, docs/RING_UTURN_a.txt, docs/ring_uturn_a.json. Water check RUN first (34 of 1930 stations wet). M8 median half 3 m must widen to 4.15 m at a unit (taper 1:30). Default limits (ASSUMED): 2 units; all relaxed (junction 300 m, grade 4 
- 29 Nov (RING U-TURN Step 1 + 2, read only): 8-lane ring M8 U-turn. NEW scripts/ring-uturn-site.ts (env RING_LIM, RING_SUFFIX), docs/RING_UTURN_a.txt + ring_uturn_a.json (6 sites, limits junction 300 / grade 4 % / cut 8 m / structure 60 m, ASSUMED), docs/RING_UTURN_b.txt (design sheet). Water check RUN first (34 of 1930 stations wet). CORRECTION: M8 inner shoulder is 1.5 m, so the P-car turn fits the existing 6 m median (error 0.15 m). Real problem = speed: aux lanes 148 + 219 m (+ tapers), unit about 830 m, carriageways must move out about 3.3 m; with real aux lanes only 2 .. 4 sites. User OK 2026-11-29: ring median may be opened. Decision A / B / C open (see RING_UTURN_b.txt). tsc of the script, npm run build, game look NOT RUN. No src change.

- 29 Nov (RING U-TURN Step 3, decision A = engineer decision after 'next', user did not pick A / B / C): unit geometry as PURE DATA, NOT in the game: NEW src/roads/junction/RingUTurnGeometry.ts (no game import, no Config switch), scripts/ring-uturn-geom-check.ts, docs/RING_UTURN_c.txt + ring_uturn_c.json (local s / v and world x, z) + ring_uturn_c.png. Water check RUN first (0 of 1098 wet). Unit: turning centres +-22.42 m, aux lane 3.5 m centre 6.4 m, main lanes move out 3.65 m, decel 152 + taper 87.5, accel 228 + taper 175, shift taper 182.5, whole unit 1217 m. Turn speed 11 km/h (R 6.4 m, friction 0.15) - the 20 km/h of RING_UTURN_b.txt was too high, lengths changed little. Only 1 site passes with junction clearance 100 m beyond the unit ends: M8 station 17530 (X 1713.7 Z 1753.9; grade 4.00 %, road +7.1 / -10.0 m to ground, relaxed cut / fill 12 m ASSUMED). Ring pavement edge there 22.10 -> 25.75 m. ALL PASS (script only); tsc of the new file, npm run build, game look NOT RUN. Next: Step 4 = ring pavement shift + median opening in the game (touches the ring, Config.ts switch, default OFF).

# HANDOFF - EVCity (engineering-visual-city 0.9.0)

Anyone (developer or AI) should be able to continue from this file. Read it first, then the newest CHANGES_*.md.

## What it is
Browser open-world game, 100% Bangla UI/voice, to learn civil/mechanical/electrical engineering. 10x10 km map, roads, rail, city, vehicles, airport, port, farm, engineering zones, missions.
Stack: TypeScript, Vite, three.js 0.186, Rapier physics. Entry: `src/main.ts`, main class `src/core/Engine.ts`.

## Commands
- `npm ci` then `npm run typecheck` (`tsc --noEmit`), `npm run build`
- tests: `npx tsx scripts/<name>-test.ts` (97 scripts). Run few at a time: many are heavy (50-200 s).

## Rules for working on it
- Do not break existing systems. Finish with `npx tsc --noEmit` + the tests of the area you touched, write a `CHANGES_*.md`, update this file.
- `Engine.ts`, `bn.ts` etc. use CRLF line endings: keep CRLF when editing.
- Never overwrite `Engine.ts` from an old zip: merge hunks by hand (see merge notes).
- Deliver the FULL project zip (with `.git`) at the end of each finished phase.

## City Mall C5 (27 Nov 2026)
Products on the shelves: 10 per category (800 demo products), real shelf models, one InstancedMesh per shop, one clickable PickInfo per instance, example link via `SHOP_LINK`. Details + what to check in the browser: `HANDOFF_CITYMALL_10FLOOR_BN.md` (Step C5 done log), `CHANGES_CITYMALL_C5_BN.md`. Next: C6 or H1.

## City Mall C8 (27 Nov 2026): lifts in the atrium, lifts + stairs to the rooftop
Lifts now stand in the round atrium (x = +-12, z = 44.2, bridges to every floor), levels 0..10 (10 = rooftop y = 70), stairs have one more flight, roof has holes + a parapet + a floor disc under the dome. Details, what is NOT verified (lift exit on an upper floor fails in the test) and the full TODO list (rooftop restaurant, garden, aquariums...): `HANDOFF_CITYMALL_10FLOOR_BN.md` (Step C8 + BAKI KAJ), `CHANGES_CITYMALL_C8_BN.md`.

## City Mall C7 (27 Nov 2026): floors 2 m taller, every shop object has a link
`MALL_FH` 5 -> 7 (stairs: 21 treads per flight, same slope), fixtures (shelf / rack / counter) open the shop page. Rooftop restaurant + garden + aquariums NOT started (questions in `HANDOFF_CITYMALL_10FLOOR_BN.md`, Step C7). Details: `CHANGES_CITYMALL_C7_BN.md`.

## City Mall C5b (27 Nov 2026): smoothness inside the mall
Fixtures + products are cut into 24 / 48 m cells (frustum culling: ~112k instead of ~318k triangles in view), at most one floor is built per frame. Details, what is NOT verified (real collision cause not found): `HANDOFF_CITYMALL_10FLOOR_BN.md` (Step C5b), `CHANGES_CITYMALL_C5B_BN.md`, `npm run test:mall-cull`.

## Build fix (27 Nov 2026, GitHub Actions `npm run build` failed)
Mall step C2 added `PickInfo.action?: PickAction` (lift button object). `AgroPick` (`src/agro/AgroRooms.ts`) extended `PickInfo` with its own string `action` ('ask'|'lift'|'info'), so tsc gave TS2352/TS2430. Fix: `AgroPick extends Omit<PickInfo, 'action'>`, and the two casts in `AgroManager.ts` / `AgroViewer.ts` go through `unknown`. No behaviour change. `npx tsc --noEmit` and `npx vite build` pass. Lesson: always run `npm run build` (tsc + vite), not only `tsc` on touched files, after changing a shared type like `PickInfo`.

## State now (after merge of vehicles5 + step4 + Missions v1.1)
See `CHANGES_MERGE_VEHICLES5_STEP4_MISSIONS11_BN.md`.
- Vehicles: cockpit, live dials, lights (vehicles step 2-5) done. `src/vehicles/`.
- Fuel/charge: 94 road-side sites (44 fuel stations + 50 charge points, 2026-11-20): both sides of M8 (8 lane ring, ~every 3 km), J1-N/E/S/W (8 lane), the main 6-lane (R6, M6-1) and 4-lane (R4) roads, plus 1-2 sites in each of the 9 residential areas; the old F1-F7 sites are gone (those roads no longer exist) (`src/parking/RoadStationSites.ts`, generated by `scripts/gen-road-stations.ts`), level pads (`StationPads.ts`), lazy build near player (`StationStructures.ts`), colliders (`SignPhysics`). Main station still near the mall (`MAIN_STATION_LOT`).
- Missions: field / meeting / presentation (`src/missions/`), green markers (`MissionMarkers`), Presentation Hall mission (temporary stage scene, no building yet; all 70 topics are written in `src/missions/HallTopics.ts` (16 Islamic topics first: Islamic Life, Sunnati Life, Sahabi Iman, Namazi Life, Ilm, Iman, Dawat, Akhlaq, Halal Rizq, Huquq, Zikr and Dua, Sabr and Shukr, Tawbah, Quran Life, Akhirat, Sadaqah and Zakat; then 54 engineering topics: civil, electrical, mechanical, chemical, textile, food, computer science, biomedical, industrial, ethics; each 6 slides x 6 lines, English ASCII, lines <= 16 words, checked by `scripts/mission-test.ts`). `HALL_SOON` is now empty; to announce more topics, add `{ id, title, icon }` there (shown greyed out), then write them in `HALL_TOPICS` in later steps, one batch at a time, friendly and student friendly).
- EVLab campus REMOVED. Only `src/evlab/EVLabSite.ts` stays (level plot + keep-out) for the new building. EVLab parking lot stays.

## Tree shade (latest)
Trees looked too black in shade. Fixed in `TreeAssets.ts` (shade floor in leaf shader) + `Config.vegetation.leafDark` / `shadeFloor`. See `CHANGES_TREE_SHADE_BN.md`. Check in a running game and tune `shadeFloor`.

## Next planned
- Step 5: move the main fuel station away from the city (pump station in `src/engineering/civil/`, mine bonus and tanker logic are tied to it), then mine fuel processing.
- New EVLab office building (100/150 m, ground-floor conference room, 3D stage and audience) on the EVLab plot; Presentation Hall logic plugs in there.
- EVLab campus parking lot (Step 7): east of the lake beside the east promenade, entry road to F6; see `src/evlab/EVLabParking.ts`, `CHANGES_EVLAB_STEP7_BN.md`, `HANDOFF_EVLAB.md`. (The older `EVLAB_LOT` in `ParkingSite.ts` is the start-fleet lot near the mall, a different thing.)

## Known issues / not verified
- Nothing from step4 / missions v1.1 was seen in a running game (headless tests only): check look, FPS, station placement on slopes, tanker flow, Hall.
- `vehicle-test.ts` broken since Vehicle Energy step 1 (no `document` stub). Older notes list road-test, rail-plan-test, rail-link-test, people-test, mall-test, street-test as failing before.
- Test status after the merge (97 scripts, compared one by one with the project BEFORE the merge): every failing script fails the same way before and after (bike, combat-timing, eng-zones, fill, fill-runtime, infra, library, mall, people, people-rail, placements, port, quality-density, rail-link, rail-plan, suprim, traffic-signal, vehicle, vehicle-use, road, street, tunnel, station-ride, boat, drive, grass-city; many are headless `document` / `.jpg` loader problems). Only visible difference: `people-rail-test` counts 140 more changed ground probes, all within 50 m of the new road-side station pads (expected, the pad is beside the road).
- Not finished in the sandbox (1 CPU, over time limit even before the merge): grass-clump, grass-rock, rail-mesh, road-fit(passes), techpark, textile, thermal, train*, tree-physics, tunnel etc. Run them on a normal PC.
- Test scripts time out when run in parallel; run them one by one.
- Mine gate -> pad path has no road and is steep (~24 deg).

## Road corrections (hand-drawn screenshots)
Read `ROAD_CORRECTION_SYSTEM.md` first. All corrections are data in `src/roads/RoadCorrections.ts` (RC01 = F3/F6 corner at node W, RC02 = F4/F1 hairpin at node N, both done; RC03 = S12/S5 straight through J57 and RC04 = S12 over the railway box, via ROAD_FIXES / RAIL_BOX_COVER, done 2026-11-12, see ROAD_CORRECTION_SYSTEM.md section 4b), applied by `RoadNetwork.applyMainCorrections`; test `scripts/road-correction-test.ts`.

## 360 photo (equirectangular JPEG for Facebook) (2026-11-16) - code + headless tests PASS, NOT seen in a running game
USER: 'now 360 degree handoff poro and 360 er kaj kore daw'. Plan + result: `HANDOFF_360_PHOTO_BN.md` (P1-P6 done in code). New: `src/ui/Photo360Meta.ts` (pure), `src/ui/Photo360.ts` (CubeCamera -> shader -> JPEG + GPano XMP), `scripts/photo360-test.ts` (40 checks PASS), `Engine.ts` (toolbar button + key F8). Open: weather option, browser check (mirroring, brightness, seams, Facebook detection).

## Export panel: terrain raster image + Road Central Line (key 3) download (2026-11-16) - code + headless test PASS, NOT seen in a running game
USER: 'full terrain raster image hisebe download hok, ar 3 chaple road centerline ja show hoy seta download hobe. download option ase, agula add kro'.
- NEW `src/roads/debug/RoadCentreSet.ts` (pure data): `collectCentreSet(terrain)` = EXACTLY the lines key 3 draws (built 8/6 lane roads + CENTRE_ROADS + HOUSING_STREETS, junction marks), `CENTRE_COLOUR`. `RoadCentreLayer.ts` is NOT changed (still builds its own copy of the same three sources: if you add a 4th source there, add it here too).
- CHANGED `src/export/GisLayers.ts`: two new GIS layers `road_centre_view` (polyline, Z, fields SOURCE / ROAD_ID / CLASS / FLAG) and `road_centre_junctions` (point). They show up by themselves in the export panel GIS list.
- NEW `src/export/RasterExport.ts` (pure, runs in node): samples the WHOLE map with `TerrainGenerator.sample()` (20 / 10 / 5 m pixels = 500 / 1000 / 2000 square), writes ONE zip: `terrain_colour.png` (height colours + water by depth + hill shade), `terrain_roadlines.png` (same + key-3 lines, J-xx dots), `terrain_height.tif` (GeoTIFF Float32 metres, placed on the grid), `.pgw` world files, README. Grid like the GIS export: Easting = x + 5000, Northing = 5000 - z; row 0 = north.
- CHANGED `src/export/ExportPanel.ts`: new section 'টেরেন ইমেজ (রাস্টার)' (3 on/off buttons, 3 pixel sizes, download button, progress text). The game freezes a little while sampling (5 m = 4 million samples, slowest).
- NEW `scripts/raster-test.ts` (`npx tsx scripts/raster-test.ts /tmp/out`): new layers valid + zip built. Checked with PIL: PNG 500x500, GeoTIFF reads as float32 with tags, pgw ok. `npx tsc --noEmit` clean.
- NOT done / not seen: the panel in a running browser (button look, freeze time at 5 m), opening the files in QGIS (only PIL was used), key-3 layer itself unchanged. `scripts/export-test.ts` has 3 FAILs (junction_pads 0, road_medians 0, real-3D roads-only M8): SAME 3 on the original zip, not from this change.

## Residential buildings (2026-11-19)
Homes along the C / L / R2 / R4 roads inside the residential (abasik) areas, made by `scripts/residential-place.ts` into `src/buildings/PlacementsResidential.ts`. Full state, rules, areas: `HANDOFF_RESIDENTIAL.md`. Code + headless check PASS, NOT seen in a running game.

## Jungle deadwood + x1.5 (2026-11-20) - code + headless tests PASS, NOT seen in a running game
USER: jangle e sukno porha gach + sukno pata, jangle x1.5 ghono. Full: `CHANGES_DEADWOOD_BN.md`. New TreeKind 21 deadLog, 22 leafLitter (TreeTypes/TreeAssets), `TreePlacement.cellDeadwood`, `dense.thicket.layers` 10, `dense.deadwood` config.

## Road / Rail clash (2026-11-20) - ANALYSIS ONLY, nothing moved yet
USER: 'Road and Rail theke sob dhoroner object relocation koro' (agro / jomi / engineering site road-rail er upor poreche) + 'engineering site gular boundary replace koro SWTP er boundary diye'.
`npx tsx scripts/road-rail-clash-report.ts` prints it. Plant pads ON a road strip (negative = metres inside): stp M8 -22, grid R6-4 -16, mech R6-8 -17, chem R6-2 -16, vehicle R6-3 -16, agro pad R4-5 -13; auto touches rail east-2 (0). Areas (EngineeringZones rectangles) crossed by roads / rail: campus R6-7, mech-works R6-8, vehicle R6-3, automation rail east-2, steel M8, textile R2-74, chemical R6-2, aerospace M8, grid R6-4, tech-park rail north-1, fire-safety R6-12. Plant x/z live ONLY in `InfraSites.ts` (agro: `AgroSite.ts` AGRO_POS); buildings / local roads around them were made with `infraKeepout`, so a move needs a check there.

## Engineering boundary = fencing (2026-11-20)
USER: boundary wall er poriborte fencing. `src/zones/EngineeringBoundary.ts`: thin see-through mesh panel + steel top rail + slim posts (SWTP style), corner posts still group-coloured; colliders / gaps / gates unchanged. Not seen in the game. Road/rail relocation + SWTP boundary question still open (see section above).

## Other docs
`VEHICLE_ENERGY_HANDOFF_BN.md` (energy/station steps), `docs/CHARGING_POINTS.md`, `docs/ROAD_SIGNS_HANDOFF_BN.md`, `CHANGES_*.md`.

## Ring structures, Step 5.3c-1 (S1 cable-stayed) - DONE in code, NOT seen in a running game
- `src/roads/ring/RingBridgeGeometry.ts`: pure mesh data. Shared deck (box girder, parapets, abutments) + `cableStayed()` (one axial mast, tapered, pier to river bed, two cable fans inside the 6 m median). `RING_DESIGNS` picks the design per structure (S1 cable-stayed, S2-S6 plain girder placeholder). Numbers in `CS`.
- `src/roads/ring/RingStructureLayer.ts`: 3D layer, one Mesh per structure, one vertex-colour material, parent = `world.root`. Hooked in `Engine.ts` next to `streetLights` (field, constructor, dispose; CRLF kept).
- Lamps: the existing StreetLights already light the bridge decks (no extra lamps added in S1).
- Check: `npx tsx scripts/ring-bridge-mesh-check.ts` (all pass), `npx tsc --noEmit` clean.
- Rules kept: S3 grade line unchanged; fill over 25 m becomes a viaduct.
- Next: look at S1 in the game (mast position `CS.mastAt`, colours), then 5.3c-2 S2 steel network arch, S3 extradosed, S4 bowstring, S5/S6 box-girder viaducts.

## Ring structures, Step 5.3c-2 (S2 steel network arch) - DONE in code, NOT seen in a running game
- `RingBridgeGeometry.ts`: `networkArch()` + `NA` numbers. Two parabolic steel ribs inside the 6 m median (rise 0.16 x span), 2 x 11 crossing hangers (network), 3 cross struts between the ribs. `RING_DESIGNS[1] = 'network-arch'`. S1 was seen in the game and is good.
- Check: `scripts/ring-bridge-mesh-check.ts` all pass, `tsc` clean.
- Next: S3 extradosed (5.3c-3), S4 truss-bowstring, S5/S6 box-girder viaducts with slender piers.

## Ring structures, Step 5.3c-3 (S3 extradosed) - DONE in code, NOT seen in a running game
- `RingBridgeGeometry.ts`: `extradosed()` + `EX` numbers. One low pylon (7.5 m) in the median at mid-span, standing on the deck (no river pier), 2 planes x 2 sides x 4 shallow cables. `RING_DESIGNS[2] = 'extradosed'`. S2 not yet seen in the game.
- Check: `scripts/ring-bridge-mesh-check.ts` all pass, `tsc` clean.
- Next: S4 truss-bowstring (5.3c-4), S5/S6 box-girder viaducts with slender piers.

## Ring structures, Step 5.3c-4 (S4 truss-bowstring) - DONE in code, NOT seen in a running game
- `RingBridgeGeometry.ts`: `bowstring()` + `BS` numbers. Two steel trusses in the median (top chord rise 0.14 x span, 14 panels, verticals + Warren diagonals, 5 cross struts), deck = bottom chord. `RING_DESIGNS[3] = 'bowstring'`. S2, S3 not yet seen in the game.
- Check: `scripts/ring-bridge-mesh-check.ts` all pass, `tsc` clean.
- Next: S5 and S6 segmental box-girder viaducts with slender piers (5.3c-5; S6 is 800 m long, 100 points, needs a pier count/instancing decision).

## Ring structures, Step 5.3c-5 (S5 + S6 box-girder viaducts) - DONE in code, NOT seen in a running game
- `RingBridgeGeometry.ts`: `viaduct()` + `VI` numbers. Shared deck on slender twin-column piers (one column under each carriageway, tapering) with a cross-beam cap; span 36 m (S5: 1 pier) / 48 m (S6: 15 piers). `RING_DESIGNS[4..5] = 'viaduct'`.
- Column foot = lowest natural ground of 3 road points around the pier minus `VI.embed` (6 m). Ground beside the road is not sampled (pure geometry), so on a steep valley side a column may stand a little high: check in the game and raise `embed` if a column floats.
- No segment joints / haunches drawn (deck depth is the fixed STRUCT.deckDepth that the terrain carve uses).
- All six ring structures now have their own design (S1 cable-stayed, S2 network arch, S3 extradosed, S4 bowstring, S5/S6 viaduct). Seen in the game so far: S1 only.
- Check: `scripts/ring-bridge-mesh-check.ts` all pass, `tsc` clean.

## Ring structures, Step 5.3c-6 (colliders) - DONE in code, NOT seen in a running game
- Problem found in the game: cars drove INTO every ring structure (terrain physics is a heightfield carved under the deck; the deck had no collider, and the render mesh has no top face because the road ribbon draws the asphalt).
- Fix: `RingStructurePhysics.ts` (fixed trimesh body per structure, only near the player, 5 Hz, like SignPhysics; hooked in `Engine.ts` next to `stationPhysics`: field, create, update, dispose). `RingStructureLayer.solids` gives the triangles. `MeshData.collider` = collision-only deck top face (2 cm under the road, NOT drawn, so no z-fight). Deck, parapets, abutments, piers, pylon / arch / truss / cables are all solid.
- Check: `scripts/ring-bridge-physics-check.ts` (Rapier ball dropped on each deck rests on it, ALL PASS), mesh check all pass, `tsc` clean.
- Not tested in the game: high-speed tunnelling through the thin deck trimesh (the top face is one thin surface), ride feel at the abutment joints, thin cables as colliders. If a car still falls through at speed, thicken the collider top (a box slab) instead of the single face.

## Step 5.4 (drive the whole ring) - lake problem FIXED (not seen in a running game)
- Found by `scripts/ring-drive-check.ts` (headless: terrain collider height vs road surface across the pavement, every ring point outside the structures): a lake (x -2414, z 172, R 159, level 18.6) lay beside the LEFT side of the ring at points 526-553 (224 m); the left outer lanes hung over water, no fill (the terrain rule does not fill into water, a structure is made only for a WET CENTRELINE).
- Fix (user decision: move the lake, keep the road out of the water): `src/terrain/Lakes.ts`: a lake candidate is rejected when any ring centreline point (alignment sampled every 20 m, RING_PIS) is closer than `1.3 * R + 60` m (biggest shoreline + pavement half width + margin); the placement loop then draws another position. Only when `Config.roads.ring.enabled`. Ponds (river ends) are not moved.
- Result: lakes now at (1021, 390), (829, -1721) and (2681, 738) (the first one moved from (-2414, 172)); nearest lake to the ring 219 m. The 6 structures are unchanged (same stations). `ring-drive-check` ALL PASS (0 of 15750 samples over 0.25 m), `ring-structures-check` ALL PASS, `tsc` clean.
- Side effect to look at in the game: the old lake place (-2414, 172) is now plain land; the new lake (2681, 738) is a new place (trees, boats or missions that were meant to be at a lake are not tied to coordinates in the code, grep found none). Pond (-920, -2633) is 110 m from the ring (water edge about 33 m from the centreline), it is fine but the closest.
- The outer 25 % of the half width is left out of the drive check on purpose (slope starts at the pavement edge, a 3.9 m cell straddles it).

## Ring structures: joint between road and bridge (car jolts sideways) - FIXED in code, NOT seen in a running game
- Cause: at the first / last deck point the terrain collider (3.9 m cells) lies below the road (ground under the approach slab is carved) and dips just BEFORE the structure; the deck collider started exactly at the end, so a car went into the dip and hit the deck edge.
- Fix: the collision-only deck top (`MeshData.collider`) now runs `COLLIDER_EXT` = 2 road points past both ends, level with the road (-5 mm), faces up. `RingStructurePhysics` builds the trimesh with `TriMeshFlags.FIX_INTERNAL_EDGES` (same as TerrainPhysics) so seams do not push a wheel sideways.
- Check: `scripts/ring-bridge-physics-check.ts` drops a ball mid-span, 8 m before the start, 8 m after the end and 4 m inside both ends of every structure: 30 balls, ALL PASS. `tsc` clean, mesh check ALL PASS. (The check uses the structure mesh only, not the terrain collider.)
- If a car still jerks: tell which end / structure; next tools are a thicker slab (boxes) instead of the single top face, and a finer terrain collider cell size near the ring.

## City Mall relocation (West of J1) - M1 (site) DONE in code, NOT seen in a running game
- The mall plot moved to the user's red area west of J1 (124,843 m2, smooth outline, flat pad floorY 18.42, ash-concrete apron up to 16 m towards the roads (MallManager.buildApron, NOT seen in a running game), 15 m clear of roads / rail, outside the J1 ground zone). MallBuilder / parking / spawn / door crossing still use the OLD mall spot: that is M2 / M3. Full state + next steps: `HANDOFF_CITYMALL_RELOCATION_BN.md` (Part B4). `start-test` fails until M3 (spawn / start lot).

## J1 AI cars inside the star (STEP J1-AI2, 2026-11-15) - code + headless test PASS, NOT seen in a running game
- AI cars never appeared inside the J1 star: arms start 315 m from the centre, normal spawn ring is 110-260 m, physics radius 300 m. Fix: `TrafficManager.trySpawnJ1` places cars in the lane zone (`RouteBuilder.startInJ1`). Details + how to test: `CHANGES_J1_AI_BN.md` (section J1-AI2). Test: `scripts/j1-ai-spawn-check.ts`. `tsc` / `npm run build` not run (no node_modules).

## Traffic signal design STANDARD (STEP SIGNAL-1, 2026-11-15) - code + headless test PASS, not wired into the game yet
- `src/traffic/SignalStandard.ts`: pure maths (no three.js). Yellow = t + v / (2a + 2gG), all-red = (W + L) / v, pedestrian walk + clearance, saturation flow (HCM 1900 per lane or IRC:SP:41 525 per m), PCU of mixed traffic, Webster cycle, green split, capacity, HCM delay, LOS, MUTCD signal head layout. `designSignal(input)` returns the full design + a step-by-step report, `signalReportText(report)` gives plain text (for the download button added later).
- Every source is in `SIGNAL_SOURCES` with a `checked` flag (opened and read = true). NOT opened: HCM (formulas recalled), Webster 1958 original, Austroads. Every default in `SIGNAL_DEFAULTS` is 'standard' (has a source) or 'assumption' (max cycle 120 s, min cycle 30 s, Y limit 0.85). The report prints both. PCU table (IRC Table 3.1) must be checked against the printed page.
- Test: `scripts/signal-standard-test.ts` (hand-calculated numbers + a J1 worked example with ASSUMED demand: cycle 95 s, LOS C). The existing game signals (TrafficSignals.ts, fixed 3.2 / 2.2 / 26 / 16 s) are NOT changed yet.
- NEXT (STEP SIGNAL-2): J1 only. TrafficSignals.makeJ1 takes its yellow / all-red / greens from `designSignal` using the real J1 geometry (W of each movement from the movement paths, crossing distance, pocket storage vs vehicles per cycle). Then the rest of the map one junction type at a time. Download button: later.


## J1 signal masts at the 4 corners (STEP J1-SIG, 2026-11-15) - code + headless test PASS, NOT seen in a running game
- The J1 signal used 8 plain 5.4 m poles at the kerb. Now ONE lighting-stand MAST per corner of the crossing box (the user's 4 red dots, arm frame o = 19.75 + 0.9 m setback, s = 19.75), 4 masts, 12 heads.
- Each mast: stepped base + tapered 8-sided pole (9.4 m), curved tapered mast arm (20.1 m, 7.2 m high at the pole, arches +0.6 m) over the 4 through lanes + 2 pockets of its arm, heads hang from it with black back plates, swan-neck street luminaire at the pole top (warm glow at night, follows `environment.lampOn`).
- Heads: through leg = 2 heads (over lane 2 and lane 4), pocket leg = 1 head (over the pockets). Lowest point of every head >= 5.48 m. Phases / timing / stop line / AI braking are NOT changed (24/9/24/9 s, 8 legs).
- Files: `src/traffic/J1MastSpec.ts` (numbers), `J1SignalMasts.ts` (mesh, 3 draw calls, ~3000 tris), `TrafficSignals.makeJ1` (head positions, `SignalArm.mast/headH/extraHeads`, `SignalPad.masts`), `TrafficLightLayer.ts` (mast legs have no own pole, extra heads share the leg colour), `Engine.ts` (create / update(lamp) / dispose).
- Test: `npx tsx scripts/j1-signal-mast-check.ts` (ALL PASS). `j1-ai-check`, `j1-ai-spawn-check`, `j1-game-check` still PASS. `tsc --noEmit` 0 errors. `traffic-signal-test` fails the same way as BEFORE (0 junctions, headless loader).
- NEXT: look at it in the running game (pole position vs the red dots, arm length 20 m may look long: shorten `tipO` / add a second mast on the island if wanted; pole collider is not made).
- FPS A/B: `?j1masts=0` in the game URL leaves the four masts out. Measured headless: masts build 18 ms, 3 draw calls, ~3000 tris, no per-frame cost beyond one colour set: they are NOT the heavy part. Use F2 / `?perf=1` (FPS, draw calls, triangles) and `?quality=low`, `?shadow=off`, `?merge=0` to find the heavy system. User reported heavy load / PC hang on 2026-11-15, cause NOT found yet (nothing since the merges was seen in a running game).

## J1 signal masts MOVED to the red dots + perf report breakdown (2026-11-15)
- The user's red dots are the 4 MEDIAN ISLAND HEADS (arm frame o = 0, s = 19.75, the refuge gap of the zebra), not the box corners. Masts now stand there (o = 0, s = 19.75 + 0.8, base on the 0.14 m island). The mast arm (18.9 m) runs over the inbound side (+o): pocket head at o 1.5, through heads at o 10.6 and 17.9. `MAST_S_IN`, `MAST_ISLAND_H` in `J1MastSpec.ts`. `scripts/j1-signal-mast-check.ts` ALL PASS, tsc 0 errors.
- Known weak point: the heads hang only ~3 m beyond the stop line (far side of the zebra), a stopped driver looks up steeply at them. If that is a problem in the running game: add near-side heads behind the stop line (extra poles) or lower the arm.
- PerfOverlay: `setProbe(scene, camera)` + `heavyList()`: "Copy report" now ends with the heaviest visible meshes (STEP PERF-1). Perf analysis of the user's 5 screenshots + the next steps: `PROMPT_PERF_FIX_BN.md`.
- CORRECTION (same day): the median island of an arm is at o = -5.15 .. -2.15 (centre -W = -3.65), NOT at o = 0 (that is the right pocket = road, where the mast had stood on the zebra). Mast pole now at o = -W, s = 19.75 + 0.8; arm 22.6 m long. `j1-signal-mast-check` now tests the pole base circle is INSIDE the median island polygon of `buildOpenJ1Plan()`.
- Perf: `PROMPT_PERF_FIX_BN.md` rewritten with the 3 real reports (top consumer: marineFish 1.18 M triangles in 1 mesh, then fill-buildings, trees, CityLibrary); it is the prompt for the next chat.


## PERF FIX (game heavy, PC hangs; GTX 1050, preset low) - plan: PROMPT_PERF_FIX_BN.md, steps 1-8 one by one
Status: **Step 1 DONE (marineFish)**, steps 2-8 not started. Details: `CHANGES_PERF_STEP1_MARINEFISH_BN.md`.
- Step 1 result (headless script, same formula as the F2 HEAVIEST list; NOT yet measured in a browser): marineFish 1,178,496 triangles -> 0 when no water is near, ~4 k in the open sea at low (worst case 39 k with no view culling, hard cap 56 k). Cause: 2232 triangles per fish (ten 12x9 spheres for eyes/fins) and 528 zero-scaled slots always drawn.
- How: `ReefFish.buildReefFishGeometry(detail 0|1|2)` (840 / 208 / 130 triangles), `MarineLife` packs only living, in-view, near fish into 3 instanced meshes every frame (`mesh.count`), `idle()` hides them when no water is near (called from `Underwater.update`), new `Q.marine*` fields in all 3 presets, one more line in the F2 report. Test: `npm run test:marine-fish`.
- NEXT: user takes F2 -> Copy report at the same 3 places and sends it (compare the `marineFish` line and the total), then Step 2 = trees (`vegetation > trees kind0..17`, target <= 400 k triangles at low).
- Not part of this job and unchanged: J1 signal masts (not the cause), `quality-density-test` (old FAIL).

## Mobile version (2026-11-15) - code + headless UI test, NOT seen on a real phone
- Landscape touch UI: steering wheel + GAS / BRAKE pedals + EASY MODE (AUTO cruise), joystick on foot, flight / boat layouts, feature menu. Files: `src/input/TouchControls.ts`, `InputManager.ts`, `VehicleManager.fixedUpdate`, `Engine.ts` (`setTouchMode`), `Minimap.ts`, `VehicleHUD.ts`, `index.html`, `public/manifest.webmanifest`. Details + checks: `CHANGES_MOBILE_TOUCH_BN.md`. Test on a PC with `?touch=1`.

## 360 photo viewer (2026-11-16)
User thought the 360 photo would turn with the mouse; the JPG is flat in a normal viewer. Added a standalone HTML viewer export (`src/ui/Photo360Viewer.ts`, panel row "ফাইল": both / JPG / viewer). Details: `HANDOFF_360_PHOTO_BN.md` (UPDATE section). `npx tsx scripts/photo360-test.ts` 54 PASS; tsc for Photo360.ts and the browser check NOT run.

## Menu auto-hide (STEP AUTOHIDE-1, 2026-11-16) - code done, partial tsc PASS, NOT seen in a running game
- New `src/ui/AutoHide.ts` (`autoHide(el)`, `holdUi(key, on)`, `wakeUi()`). Tagged menus are hidden at the start, fade in on mouse move / touch / press, fade out after 3.5 s without input. They stay while the pointer is over one, or while a panel holds them open.
- Tagged: top-left button row (`Toolbar.ts`: Tour, settings gear, 360 photo, export buttons), info board bottom-left (`HUD.ts` `board`). `SettingsMenu.ts` calls `holdUi('settings', ...)` in open / close.
- NOT tagged: minimap + X Y Z chip, vehicle controls, crosshair, speed gauge, area name banner, weapon chip, vehicle menu (modal).
- STEP AUTOHIDE-3 (user screenshot, 3 red circles): hidden = button row, info board, X Y Z chip (`Minimap.ts` `coords`), Missions button (`MissionManager.ts` `chipBtn`, `holdUi('mission')` while its panel is open). Gold chip is NO LONGER tagged (not circled): it stays visible; to hide it again add `autoHide(this.chip)` in `GoldHUD.ts`. START / tracked-mission chips stay visible. Logic test in headless Chromium: hidden after ~4 s without input (PASS).
- STEP AUTOHIDE-2: `holdUi` also in `TourUI.ts` (`showSites` / `hideSites`), `Photo360.ts` and `export/ExportPanel.ts` (`open` / `close`), keys 'tour', 'photo360', 'export'. Their panels now keep the button row visible while open.
- Checks: `tsc` on AutoHide, Toolbar, GoldHUD alone = 0 errors. Full `tsc` and `npm run build` NOT RUN (no node_modules, no network). Not tested in a browser or on a phone.
- NEXT: look at it in the game (PC + phone).

## Pointer: rail-corridor city road (CRR)
The 4-lane road along the rail viaduct (pier row = median) is in `HANDOFF_CITY_ROAD_DESIGN.md` section 11 (CRR-1, CRR-2, CRR-1b, CRR-2b, CRR-5a, CRR-5b, CRR-2c and CRR-2d (all 5 gap-exit connectors, data regenerated, crr-check no FAIL, see section 11 'CRR-2d FINAL'; flag still OFF) done 2026-11-19 (5b: the roads are in the game behind Config.roads.corridorRoads, default OFF; 14 rail piers stand in the 5 loops; 2c: the exact pier test finds NO passing loop on any line at V50, src unchanged, flag stays OFF, an engineer proposal 'gap exit' waits for the user's OK, see section 11): `scripts/city-rail-road-reach.ts`, `scripts/city-rail-road-loops.ts`, `scripts/crr-export-data.ts`, `scripts/crr-check.ts`, `scripts/crr2c-geo.ts`, `scripts/crr2c-gaps.ts`, `scripts/crr2d-connectors.ts`, `tools/city-rail-road-plot.py`, `tools/crr5b-plot.py`, `tools/crr2c-plot.py`, docs/city_rail_road_reach.*, docs/crr5b_roads.png, docs/crr2c_piers.png). Road work uses that file and `HANDOFF_ROAD_DESIGN.md`, not this one.

## Residential road level (2026-11-19, step RL1) - code + headless checks PASS, NOT seen in a running game
C / L / R2 / R4 roads inside the flat residential zones are now laid on the flat ground (`RoadNetwork.reprofileResidential`, called at the end of the TerrainGenerator constructor; `ResidentialFlat.weightAt`). The trench beside the roads is gone (R2-75: 4.7 m -> 0.0). Buildings regenerated (1671). Details, numbers, open items (RA-N / RA-SW = RL2): `HANDOFF_RESIDENTIAL.md` section 9. New scripts: `scripts/res-level-scan.ts`, `scripts/res-level-check.ts`.
RL2 (2026-11-19): all 9 residential areas (RA-N, RA-SW too): road follows the smoothed ground (raised in hollows), 28 m flat terrace beside the road, buildings regenerated (1883). `HANDOFF_RESIDENTIAL.md` section 10. New file `src/terrain/ResidentialAreas.ts`.
RL3 step 1 (2026-11-19): junctions between two moved residential roads now have one height (branch ramps to the through road inside its grade limit, `RoadNetwork.harmonizeResidentialJunctions`; check `scripts/res-junction-check.ts`). RA-N / RA-SW worst step beside the road 5.3 / 3.2 m -> 1.5 / 1.5 m, buildings 1892. `HANDOFF_RESIDENTIAL.md` section 11. Game NOT looked at.
RL3 step 2 (2026-11-19): west-homes 14 m was R4-29 ending inside the R6-15 bank (13 m high), not the rail: that stub is cut back 56 m (`RoadNetwork.trimResidentialStubs`). 3-4 m hole at R2-76 start = orphan station pads (host road F6 does not exist) - open question. `HANDOFF_RESIDENTIAL.md` section 12. Game NOT looked at.

## Video recorder (2026-11-19)
USER: "game a highquality game video recorder add koro, social media te publish korar jonno, baire theke sound add kora jabe". Done in code: `src/record/VideoRecorder.ts` (panel, toolbar 🎥, key F9, canvas crop + MediaRecorder + audio mix), `AudioTap.ts`, `VideoRecorderMeta.ts`, `Engine.ts` (`videoRecorder.onFrame()` right after `renderer.render`), `main.ts` (`installAudioTap()` after `trackAudioContexts()`), `scripts/video-recorder-test.ts` (PASS). Details: `CHANGES_VIDEO_RECORDER_BN.md`. Open: browser check, full-project tsc.

## Tree colour + banyan (2026-11-21)
Leaves were too light / yellow-green; now mostly deep green with some variety (`LEAF_FAMILIES` in `TreeChunkBuilder.ts`, atlas hue/light in `TreeAssets.ts`, `Config.vegetation.leafDark`). Bot (banyan) crown was a tight tangled dome; now long near-horizontal limbs (`Style.horiz`, `STYLE_BOT`). See `CHANGES_GUM_TREE_BN.md` v7. Game not run in the sandbox: check in the game and tune.
Triangles: ~93 % of a normal tree's near-LOD triangles are branch tubes (3x dal-pala); level-3 twigs now 3-point, level-2 3-sided (-27 % per tree, same shape). See `CHANGES_GUM_TREE_BN.md` v7b. Bot is almost never the cost.
Bot (banyan) is now a SIMPLE tree (`Style.simple`, like the gums): few limbs, big leaf cards, ~2.5k near-LOD triangles (was 13k). See `CHANGES_GUM_TREE_BN.md` v7c. `simple` can be used for any other kind to make it cheap.
Small broadleaf trees (< 10 m) are thinned to 25 % (`Config.vegetation.smallTrees`, `TreePlacement.thinSmall`), position-hash so stable. See `CHANGES_GUM_TREE_BN.md` v7d.

## Real trees Step 1 (2026-11-21)
- broadleaf/oak/vase/slender reshaped (tall bare trunk, few limbs, hanging gum leaves, simple:true); ~4x fewer triangles. See CHANGES_REAL_TREES_BN.md. tsc PASS, not seen in game yet. Next: user feedback, then other kinds if needed.

## Real trees Step 2 (2026-11-21)
- Jungle floor: more dry leaves (x2.7), more flowers, grass back in jungle (Config grass.jungle). Tree shadows only at shadow level high (setTreeShadows in Engine apply); low class starts at shadow low. See CHANGES_REAL_TREES_BN.md. tsc + shadow test PASS, not seen in game.
- Step 2b (2026-11-21): jungle grass shorter (tall 0.85), flowers taller (tallFlower 2.0), lighter JUNGLE_GREEN, lata-pata share 0.65. tsc PASS, not seen in game.
- Step 2c (2026-11-21): brighter sun (DayNight lightI 2.3 / 4.2, hemiI lower), bigger shadows (SHADOW_SPECS low 2048/210, medium 4096/300, high 4096/450), tree shadows at medium+high. tsc + daynight + shadow tests PASS, not seen in game.
- Step 2d (2026-11-21): krishnachura red bloom cards at 60% (PalmAssets bloom 7, TreeAssets far x0.6). tsc PASS.
- Step 2e (2026-11-21): city lawn grass taller (grass.city.height 1.5 = ~30 cm) and 3x denser near (grass.city.dense 3), tuft base 0.005 under ground. tsc PASS, not seen in game.
- Step 2f (2026-11-21): smooth 5-tri grass blades near LOD (grass.look.smoothBlades), per-tuft colour palettes (GrassManager), flowers as tall as grass + 6 coloured kinds (daisy slot = marigold, clover slot = cosmos), city lawn chance x grass.city.dense 1.8 (the 2e extra-tuft idea was reverted), jungle grass chance 0.2. tsc PASS, not seen in game.

## Buildings facing the road + new start + parking (2026-11-21)
USER: rotate city_hall / dc_office / office-tower to face the 8-lane road; city_hall a bit west; game start = near the City Mall entrance looking at it; parked fleet at X -308 Z -67 nose to the road.
- `src/buildings/Placements.ts`: office-tower (-240, 25) yaw -2.2211 (faces J1-S arm); dc_office (-211, -50) -> (-151, 75) yaw -2.2633 (a 96 x 76 block facing the road no longer fits at the old spot); city_hall (-55, -151) -> (-65, -171) yaw 2.501 (10 m west, 20 m south, faces J1 E arm). Front = +Z, yaw = atan2(dx, dz) to the road.
- `src/core/Engine.ts`: start = mallToWorld(east door lx + 25, 0) facing the east door (ASSUMED: screenshot 4 HUD was hidden, so exact coordinate not known). Parked fleet: FLEET_POS (-308, -67), FLEET_YAW 0.9193 (nose to J1-S), `fleetSlot()`; ONE row (lat -20..14.5 m, all nose to the road): 6 small vehicles, bus, tank; heli at lat 30 (a bit apart). Nothing stands behind the row any more because 18+ m back is inside the mall glass wall (screenshot). Old lot-based slots removed. The old parking lots in ParkingSite (F4) are still drawn at the old place (not touched).
- Checks: `tsc --noEmit` PASS; `building-on-road-check` 0 flagged; `start-test` updated (start 15-45 m from east door). NOT seen in a running game.
- NEXT: look at it in the game; if the start point differs from screenshot 4, send its X/Y/Z.

## Old parking lots removed + new fleet parking place (2026-11-21)
USER (screenshot, X marks + circle): remove the old lots beside F4 (mall lot, side drive, EVLAB lot with the H pad) and make a parking place for the fleet.
- `ParkingSite.ts`: `OLD_LOTS = false` -> `PARKING_LOTS = []` (no drawing, no tree/grass keep-out there) and `buildParkingGeometry()` returns empty. MALL_LOT / EVLAB_LOT / SIDE_LOT constants stay (Jobs.ts depot markers still use them). New `FLEET_PARK` (-308, -67, yaw 0.9193) + `fleetToWorld(lat, back)`.
- `ParkingLots.ts`: `DrapedBuilder` takes a frame function; new asphalt pad (lat -25..39, back -8..8), kerb on the road side, 6 bays (4.5 m), bus + tank boxes, H ring at lat 30. Ground there is flat (~18.4 m, mall pad).
- `Engine.ts` uses `FLEET_PARK`; `Roadside.ts` HEDGE_LOTS = [] (no hedges along the removed lots). Fuel / charge stations and the Main Station lot are NOT touched.
- Checks: tsc PASS; parking-fence-test PASS (threshold 500 -> 100 triangles). NOT seen in a running game. Open: Jobs.ts depot markers at the old lot places.

## Splash image effects removed (2026-11-22)
User: remove only the effects on the splash screenshots. In `src/ui/Splash.ts` (CSS block 'Image effects removed'): no zoom / blur on the slide images, no glow pulse on the frame, vignette, light sweep and dust hidden. Logo intro, grid, glow, tips, loading bar and the cross-fading slides with captions are unchanged. To undo: delete that CSS block. tsc --noEmit PASS, npm run build PASS; game look NOT run.

## Junction RT-E ramp interchange (2026-11-22)
Plan only: see `HANDOFF_JUNCTION_RTE.md` (ring x J1-E at X 2335 Z 1438, steps RE-0 .. RE-11, one per chat). `HANDOFF_ROAD_DESIGN.md` 24.9 points to it. No code changed, nothing run.
RE-0 (site check of RT-E) done: see `HANDOFF_JUNCTION_RTE.md` section 10. New: `scripts/rte-site-check.ts`, `tools/rte-site-plot.py`, `docs/RTE_SITE.txt`, `docs/rte_site.json`, `docs/rte_site.png`. No src change.
RE-1 (type options of RT-E) done: see `HANDOFF_JUNCTION_RTE.md` section 11. New: `tools/rte-types.py`, `docs/RTE_TYPES.txt`, `docs/rte_types.json`, `docs/rte_types.png`. No src change.
- 2026-11-22 STEP 5 (RT-E): tail merge flush into the main pavement + old arm wedge strips removed (Config.roads.junctionRteWedges false); see HANDOFF_JUNCTION_RTE.md section 28.

## CI build fix TurnRound (2026-11-23)
GitHub Actions build failed: `src/traffic/TurnRound.ts(88,11) TS6133 private right() declared but never read`. Removed the unused `right()` method (no other use). `npx tsc --noEmit` PASS, `npm run build` PASS (local). Not pushed/seen on GitHub yet.

## Hatikamrul interchange merged into the main game (2026-11-23)
The Hatikamrul-type interchange work (HANDOFF_HATIKAMRUL.md, HK-0 .. HK-9b) was merged onto the current main game with a 3-way merge (base = the older copy inside hatikumrul.zip). 0 conflicts. Files: new src/roads/ring/{NodeViaductData,HkInterchangeLayer,HkRampData,HkRamps,HkRampMesh,RingProfileData.hk}.ts; changed RoadNetwork.ts, Engine.ts, Config.ts (merged), RingProfile.ts, RingBridgeGeometry.ts (main had not changed these); scripts/hk-*, tools/hk-*, docs/HK_*. Switch: Config.roads.hatikamrul.enabled (default FALSE = game unchanged; TRUE = ring goes over the ring S node, node viaduct + 4 loop ramps).
Checks run here: tsc PASS; npm run build PASS; ring-structures-check 5 PASS (OFF); with the switch ON: hk-ramps-check 10 PASS, hk-node-physics-check 16 PASS, hk-ramp-mesh-check 9 PASS + 1 KNOWN FAIL (M7 terrain pokes through SE ramp, to be fixed in HK-9b2). ring-facade-check fails the same lines as before the merge. NOT run: game look (no screenshot). Not built yet: C-D roads, slips, markings, infield, traffic AI (HK-9b2 .. HK-12).

## Hatikamrul interchange: HK-9b2 + HK-9c-1 (2026-11-23)
Terrain cut along the loop ramps (HkTerrain.ts, RoadNetwork.apply wrapper) and the paving that joins the loops to the ring deck (HkDeckPaving.ts, HkInterchangeLayer.ts, scripts/hk-paving-check.ts). Switch Config.roads.hatikamrul.enabled still default FALSE. tsc PASS, npm run build PASS, HK checks ON: ramps 10, mesh 10, node physics 16, paving 12 PASS, 0 FAIL; ring-structures-check 5 PASS OFF and ON. NOT RUN: game look. Next: HK-9c-2 (C-D roads + slips), see HANDOFF_HATIKAMRUL.md sections 20 - 21.

## Hatikamrul switch ON (2026-11-23)
User could not see the interchange (switch was OFF): Config.roads.hatikamrul.enabled is now TRUE. Ring S node (X -1133, Z 2302) shows the raised ring, node viaduct and 4 loop ramps; C-D roads / slips / traffic are still missing (HK-9c-2 onward), so cars cannot drive from the arm / link onto the loops.

## Hatikamrul interchange: HK-9c-2 sub-step 1 (2026-11-23)
Data only (scripts/hk-cd-roads.ts, docs/HK_CD_ROADS.txt, docs/hk_cd_roads.json), src NOT changed. The 8 pieces (4 C-D + 4 slips) as centrelines with levels; findings: the J1-S arm curves away from the HK straight frame (x +14.7 m at 367 m), the C-D / slips meet the arm structure, the link structure (water from about 520 m) and the ring river arch bridge (x 311 .. 431). 0 FAIL, 10 WARN. NOT RUN: tsc, npm run build, game look. Details: HANDOFF_HATIKAMRUL.md section 22. Switch off: Config.roads.hatikamrul.enabled = false.

## Hatikamrul interchange: HK-9c-2 sub-step 2 (2026-11-23)
The dry stretches of the 8 C-D / slip pieces are now real ramp roads (HK-*), built by RoadNetwork.addHkCdRoads(), called as the LAST road step in TerrainGenerator (the first try inside addJ1Arms moved old R2 / RTE / CRR roads; now all 211 old roads and 56 old bridges are identical with and without the call). Data: src/roads/ring/HkCdRoadData.ts (generated by scripts/hk-cd-road-data.ts). Build check 42 PASS 0 FAIL; found: SLIP-NW lifted over R2-35.2, CD-W-S meets R2-8.2 (cut away, decision in sub-step 3). NOT RUN: tsc, npm run build (no node_modules here), game look. Details: HANDOFF_HATIKAMRUL.md section 23. Switch off: Config.roads.hatikamrul.enabled = false.

## Hatikamrul interchange: HK-9c-2 sub-step 3 (2026-11-23)
Twin bridges for the parts over water / beside the old arm and link structures (CD-E-S 232 m, CD-W-N 224 m), same addHkCdRoads(); old network still identical. Build check 0 FAIL. Open: east slips cannot merge on the ring arch bridge, CD-W-S meets old road R2-8.2 (both still cut away). NOT RUN: tsc, npm run build, game look. Details: HANDOFF_HATIKAMRUL.md section 24.

## Hatikamrul interchange: HK-9c-2 sub-step 3b decisions (2026-11-23)
No src change. R2-8.2 cannot be passed over / under (11 % grade or a 7.6 m trench): decided to cut R2-8.2 back at the west C-D (step 3c, data src/roads/r2/R2NewLineData.ts, re-run b7-r2new-check). East slips: twin bridge beside the ring arch bridge, merge after x 431 (step 3d). Details: HANDOFF_HATIKAMRUL.md section 25.

## Hatikamrul interchange: HK-9c-2 step 3c (2026-11-23)
R2-8.2 (old small road, src/roads/r2/R2NewLineData.ts) is cut back by 4 data points so it ends 12 m west of the west C-D; CD-W-S is now the full 608 m piece (was 352 m). The C-D generator got a Catmull-Rom resample and a small radius relax (<= 0.5 m) so the S-bend passes R >= 92.5 m (94.5 / 95.5 m). Build check 0 FAIL; of the 211 old roads only R2-8.2 changed (b7-r2new-check, ring checks: same counts). NOT RUN: tsc, npm run build, game look. Next: step 3d (east slips). Details: HANDOFF_HATIKAMRUL.md section 26. Switch off: Config.roads.hatikamrul.enabled = false.

## Hatikamrul interchange: HK-9c-2 step 3d (2026-11-23)
User drew a new river course: the river east of the node is moved 220 m east (src/terrain/RiverNetwork.ts moveHkRiver, only when Config.roads.hatikamrul.enabled); the ring river bridge follows by the wet rule (ring structure S1 now stations 552-680). East slips SLIP-NE / SLIP-SE are full dry pieces (no twin bridge needed). Generator: slips take the ring level inside the ring footprint. Build check 0 FAIL; old checks same counts; old roads M8, R6-3, R2-40.1, R2-33 changed slightly (near the new river); lakes identical. NOT RUN: tsc, npm run build, game look (river, valley walls, ring dip at the old bridge place). Details: HANDOFF_HATIKAMRUL.md section 27. Switch off: Config.roads.hatikamrul.enabled = false.


## 300 ft junction (J300): J9-a done 2026-11-25
See HANDOFF_JUNCTION_300FT.md section 26. Switch: Config.roads.junctionJ300.enabled or ?j300=1 (J300Switch.ts). With it ON the old R6-9 is not built and the old R4-9 stops at the R4 arm join. J4-R4 was rebuilt (the uploaded zip lacked it). Next: J9-b terrain carve.

- 2026-11-25: build fix 2 (J300SolidMesh.ts `inRing` takes `readonly number[]`), see HANDOFF_JUNCTION_300FT.md section 39.

- 2026-11-25: FISH-REAL + ROCK-REAL: pond fish now use ReefFish model + patterns (AnimalManager.ts `POND_FISH`), land + seabed rocks use `buildRockGeometry` + `applyRockTexture` (RockAssets.ts). Details + what was not touched: CHANGES_FISH_ROCKS_BN.md. Real `npm run build` passes.

- 2026-11-25 (round 2): ROCK-REAL 2 (new `applyRockTexture`, no cartoon cracks) + PLANT-REAL (seaweed ribbons, staghorn + brain coral with procedural skins, SeabedDecor.ts). See CHANGES_FISH_ROCKS_BN.md "ROUND 2". `npm run build` passes; shaders compile in glslang; not seen in the game yet.

- 2026-11-25 (round 3): FISH-MORE / FISH-COLOR (more schools, ~30 bright species, shallow-water fish) + SEA GRASS meadows, underwater FLOWERS, LILY PADS + LOTUS on fresh water (SeabedDecor.ts kinds 4-7). See CHANGES_FISH_ROCKS_BN.md "ROUND 3". Build passes; not seen in the game yet.

- 29 Nov (City Mall C8b): `src/characters/ControllerStall.ts` + `Player.ts` use `moveWithStallRetry` (Rapier character controller stall: zero movement at exact contact offset). See HANDOFF_CITYMALL_10FLOOR_BN.md Step C8b.

- 29 Nov (JUNCTION merge): Junction_all_changed_until_AI.zip (auto junction `all`, deny list, flare, centre line, U-turn units, 40 auto pads) evcity.zip er upor boshano hoyeche. 12 ta file bodlano + notun src/roads/UTurnUnits.ts, scripts/uturn-design.ts, docs/UTURN_DESIGN.txt, docs/uturn_design.json, CHANGES_JUNCTION_STEP1_BN.md. Boshanor age shob bodlano file er game version = junction chat er base (kono onno change harano hoy nai). Check: `tsc --noEmit` 0 error, `vite build` OK, mesh-check ALL PASS, graph-check ALL PASS, uturn-design ALL PASS (15 unit). Browser e game dekha NOT RUN. Baki kaj: PROMPT_JUNCTION_NEXT_CHAT.md (Step 4c: AI gari U-turn, 5 ZONE R4, ...). Switch: Config.roads.autoJunction.{enabled, all, deny}, Config.roads.uturnUnit.enabled.

- 29 Nov (JUNCTION Step 4c): AI cars (sedan / jeep / pickup, 3-6 % per driver) U-turn nibe R4 unit e: Config.roads.uturnUnit.ai, Route.ts unitAhead / unitTurn, RoadGraph unitsOf / unitShift, UTurnUnits unitTurnPoints, UTurnGap unitVehicleOk. Unit er bhetor shob gari shifted lane e (9.9 m). graph-check ALL PASS (unit routing), mesh-check, uturn-design, tsc, vite build OK. Browser e dekha, Rapier physics e half circle NOT RUN. Porer step: Step 5 ZONE R4 (PROMPT_JUNCTION_NEXT_CHAT.md).

- 29 Nov (JUNCTION, limit shesh): junction er BAKI KAJ er puro list, niyom, check command ar game e dekhar jayga CHANGES_JUNCTION_STEP1_BN.md er shesh section 'BAKI KAJ / NEXT CHAT E JAWAR JONNO' e. Porer step: Step 5 ZONE R4. 8 / 6 lane e U-turn nai (shudhu R4), alada design lagle user er OK nao.

- 29 Nov (JUNCTION Step A+B): U-turn unit e rHollow 7.6 -> 8.0 m (swept path: body corner sedan 0.31 m / pickup 0.20 m clearance, ager 7.6 e 7 / 19 cm kete jeto), siting maxBendDeg 10 -> 15, maxGrade 4 -> 4.5 % (R4 arterial limit 6 %, grade 5 % e pad end level 2 cm FAIL korto). Unit 15 -> 20, tarpor maxHigh 3 -> 4.5 m (design engineer decision) = 23 unit (46 U-turn), roads with none 8 -> 3. Notun scripts/uturn-coverage.ts (DRY per-road report + option table), docs/UTURN_COVERAGE.txt. graph-check: unit route jump ekhon unit window er moddhe (jump 5.39 m), puro route er bahire junction pad jump NOTE hoye dekhay (8.62 m, Step 6). uturn-design / mesh-check / graph-check ALL PASS. Config.roads.uturnUnit.ai.maxOuterR ekhono 7.6 (bodle ni). Aro relax e max +1 unit, coverage ekhane shesh. Baki: Step 5 ZONE R4.

- 29 Nov (JUNCTION Step 5 ZONE R4): roadside vs 23 unit DRY check (scripts/uturn-roadside-check.ts, docs/UTURN_ROADSIDE.txt): median lamp / tree / old median / old footpath / building = 0 conflict, 16 street light conflict THIK KORA (StreetLights.ts unit range skip, 3316 -> 3300). ZONE flag: 9 of 23 unit built-up (unitInZone, docs/uturn_design.json), ZONE rule UT_ZONE (kerb + footpath + verge 2.15 m bahire, DATA ONLY, game ekhono shob R4 OPEN). uturn-design / mesh-check / graph-check ALL PASS. Baki: 21.6b e R4-ZONE build hole utEligible halfWidth 10.0 + roadHalf per stretch; Step 6 deny pad unlock.

- 29 Nov (JUNCTION 8-lane, J-1 Jx-a T14): user chose the 8-lane taps first (ring M8 first, cut / fill allowed). New scripts/ringtap-site.ts (read only), docs/RINGTAP_T14_a.txt + ringtap_T14_a.json: site check + design sheet of T14 (R4-8 on M8, st 2090), ALL PASS; proposal compact trumpet, loop on the R- / STEM side. Run: `node --experimental-transform-types --import ./scripts/reg.mjs scripts/ringtap-site.ts T14 docs`. HANDOFF_ROAD_DESIGN.md 24.7 status updated. tsc / vite build / game look NOT RUN. Next: J-1 Jx-b (geometry data) after the user's OK; U-turn Step 5b and Step 6 stay open.

- 29 Nov (JUNCTION 8-lane, J-1 Jx-b part 1 T14): ground LEFT SLIPS M1 / M2 as pure data: src/roads/junction/RingTapGeometry.ts (not imported by the game), scripts/ringtap-geom-check.ts, docs/RINGTAP_T14_b.txt + ringtap_T14_b.json. ALL PASS (R 50, spirals, decel 129.6 / accel 270.1 m, spacing, no water / building / rail, cut max 10.3 / 11.7 m). Jx-a CORRECTION: the trumpet loop would be on the FAR side of the ring (not R- / STEM). Part 2 (right turns): user said 'you are my engineer', DECISION = DIAMOND with far-side terminal (stem rises and crosses over the ring at +7.8 m, M1 / M2 join the stem on the near side, 2 short far-side ramps + ground terminal); reasons in HANDOFF_ROAD_DESIGN.md 24.7 row J-1b. Trumpet and semi-direct pair NOT used. Run: `node --experimental-transform-types --import ./scripts/reg.mjs scripts/ringtap-geom-check.ts T14 docs`. tsc strict on RingTapGeometry.ts 0 error; script tsc, npm run build, game look NOT RUN.

- 29 Nov (RING U-TURN Step 1, read only): 8-lane ring M8 U-turn site sheet. NEW scripts/ring-uturn-site.ts, docs/RING_UTURN_a.txt, docs/ring_uturn_a.json. Water check RUN first (34 of 1930 stations wet). M8 median half 3 m must widen to 4.15 m at a unit (taper 1:30). Default limits (ASSUMED): 2 units; all relaxed (junction 300 m, grade 4 
- 29 Nov (RING U-TURN Step 1 + 2, read only): 8-lane ring M8 U-turn. NEW scripts/ring-uturn-site.ts (env RING_LIM, RING_SUFFIX), docs/RING_UTURN_a.txt + ring_uturn_a.json (6 sites, limits junction 300 / grade 4 % / cut 8 m / structure 60 m, ASSUMED), docs/RING_UTURN_b.txt (design sheet). Water check RUN first (34 of 1930 stations wet). CORRECTION: M8 inner shoulder is 1.5 m, so the P-car turn fits the existing 6 m median (error 0.15 m). Real problem = speed: aux lanes 148 + 219 m (+ tapers), unit about 830 m, carriageways must move out about 3.3 m; with real aux lanes only 2 .. 4 sites. User OK 2026-11-29: ring median may be opened. Decision A / B / C open (see RING_UTURN_b.txt). tsc of the script, npm run build, game look NOT RUN. No src change.

- 29 Nov (RING U-TURN Step 3, decision A = engineer decision after 'next', user did not pick A / B / C): unit geometry as PURE DATA, NOT in the game: NEW src/roads/junction/RingUTurnGeometry.ts (no game import, no Config switch), scripts/ring-uturn-geom-check.ts, docs/RING_UTURN_c.txt + ring_uturn_c.json (local s / v and world x, z) + ring_uturn_c.png. Water check RUN first (0 of 1098 wet). Unit: turning centres +-22.42 m, aux lane 3.5 m centre 6.4 m, main lanes move out 3.65 m, decel 152 + taper 87.5, accel 228 + taper 175, shift taper 182.5, whole unit 1217 m. Turn speed 11 km/h (R 6.4 m, friction 0.15) - the 20 km/h of RING_UTURN_b.txt was too high, lengths changed little. Only 1 site passes with junction clearance 100 m beyond the unit ends: M8 station 17530 (X 1713.7 Z 1753.9; grade 4.00 %, road +7.1 / -10.0 m to ground, relaxed cut / fill 12 m ASSUMED). Ring pavement edge there 22.10 -> 25.75 m. ALL PASS (script only); tsc of the new file, npm run build, game look NOT RUN. Next: Step 4 = ring pavement shift + median opening in the game (touches the ring, Config.ts switch, default OFF).

- 29 Nov (RING U-TURN Step 4, engineer decision after the user said 'you are my engineer, you decision nai': LANE-DROP variant, SUPERSEDES the Step 3 'carriageways move out 3.65 m' variant / docs RING_UTURN_c.*): why: the Step 3 unit (1217 m) turns 27 deg on the ring and the R4 pad system (src/roads/UTurnUnits.ts unitPad, JunctionAutoTerrain level) assumes a STRAIGHT leg frame (<= 10 deg), and the ring mesh would have to move. Lane 1 of M8 (centre 6.325 m) is where the turn lane must be (6.4 m), so LANE 1 BECOMES THE TURN LANE inside the unit, through traffic keeps lanes 2-4, the ring pavement does NOT move. REWRITTEN src/roads/junction/RingUTurnGeometry.ts (pure data, NOT imported by the game), scripts/ring-uturn-geom-check.ts, NEW docs/RING_UTURN_d.txt + ring_uturn_d.json (local + world polygons of 3 sites) + ring_uturn_d.png. Unit: turning centres +-22.42 m, decel pocket 152 m + approach 91 m (1:25), accel pocket 228 m + merge taper 182.5 m (1:50), median opening 11.0 m on the centreline, whole unit 867 m. Sites (limits junction clear 100 m beyond the unit, grade 4 %, road to ground +-12 m ASSUMED): M8 station 4800 (X -2580.7 Z -287.5), 10410 (X 806.0 Z -3802.4), 17350 (X 1875.0 Z 1674.1). Water check RUN first: 0 wet samples at all 3. ALL PASS (script only); tsc of the new file, npm run build, game look NOT RUN. Next: Step 5 = game wiring (ring markings in the unit, median opening, island), Config switch default OFF; the ring median is NOT in MedianPlan (the M8 halfWidth 22.1 is not a DIVIDED_SECTIONS row) and the ring lanes are painted by the road shader (section/ShaderSection.ts): read these first.

- 29 Nov (RING U-TURN Step 5, game wiring, default OFF): the 3 lane-drop units of Step 4 are drawn as ONE flat decal mesh. NEW src/roads/junction/RingUTurnMesh.ts (pure maths, strict tsc RUN: PASS), NEW src/roads/junction/RingUTurnLayer.ts (three.js, same pattern as J300Layer, tsc NOT RUN: three types are not in this sandbox), NEW scripts/ring-uturn-mesh-check.ts + docs/RING_UTURN_e.txt (ALL PASS, headless: water check first 0 wet, 1776 triangles, all face up, area = openings + lines, decals exactly 0.03 m over heightAt, heightAt vs ring ys at most 0.105 m). EDITED src/core/Config.ts (+2 lines: roads.ringUTurn { enabled: false, stations: [4800, 10410, 17350] }) and src/core/Engine.ts (+4 lines: import, field, construct after j300Layer, dispose). RoadNetwork.ts and the ring itself are NOT changed. Switch: Config.roads.ringUTurn.enabled = true OR open the game with ?ringuturn=1. Draws per unit: 2 asphalt patches over the flush median (the openings, 11 m on the centreline, centres +-22.4 m from the site point), solid white line on the lane 1 | lane 2 boundary over the decel pocket 152 m and the accel pocket 228 m, dashed line over the 91 m approach, diagonal white line over the 182.5 m merge taper. NOT done: AI cars U-turning, arrows / signs / lamps, removal of the shader's yellow median edge line inside the unit, collision. NOT RUN: npm run build, the game look. If the decals flicker in a far LOD (ribbons follow ys, decals follow heightAt) raise RU_LIFT in RingUTurnMesh.ts from 0.03 to about 0.12.

- 29 Nov (RING U-TURN Step 6, AI cars turn round in the ring units, default OFF with the ring switch): NEW src/roads/junction/RingUTurnAI.ts (pure: half-circle points in world, AI numbers, speed ramp), NEW src/roads/junction/RingUTurnSwitch.ts (Config flag or ?ringuturn=1, no three.js). EDITED src/traffic/RoadGraph.ts (GraphUnit.ring; the 3 ring units are added to unitsOf(ring) only while the switch is on; unitShift skips ring units) and src/traffic/Route.ts (unitAhead / unitTurn / lane drift / speed ramp read u.ring when set; a unit without ring behaves exactly as before) and src/core/Config.ts (roads.ringUTurn.ai: decideDist 400, minDist 360, decel 1.8, turnSpeed 3.0, chance 3 .. 6 %, ASSUMED). Behaviour: a car or pickup in the KERB lane (lane 0; fast-lane cars never turn) decides 400 m before the turn start (about 500 m for the car, the route is built 100+ m ahead), drifts into the inner lane (lane 1 of the section) with a SMOOTH S-curve over 70 % of the distance (the linear R4 drift makes a kink that the curvature rule turns into a dip to 11 m/s at 36 m/s), brakes at 1.8 m/s2 to 3.0 m/s, drives the half circle R 6.4 m (the AIDriver gap check ur = 6.4 stays), leaves in the inner lane of the other carriageway and drifts back to the kerb lane (R4 linear drift). Headless check scripts/ring-uturn-ai-check.ts -> docs/RING_UTURN_f.txt: ALL PASS (real RoadGraph + RouteBuilder, 12 routes: 1 start + 24 circle points, ramp 360 m at 1.80 m/s2, inner lane before / other carriageway after, heading dot -0.996; water check first 0 wet). REGRESSION: 460 routes / 69651 points of the original zip and of this code with the switch OFF have the same sha1 (28464bf2...). NOT RUN: the real AIDriver / game physics, cars behind a slowing car (lane 1 is also the fast lane of through cars, the AI has no lane-drop rule, they just brake behind it), npm run build; tsc of the edited traffic files shows no error inside them (all remaining errors are in other files that need the missing 'three').


- 30 Nov (SEA SOUTH S1): dokkhin sagor 20 km x 10 km (x -10000..10000, z 5000..15000) + 13 dwip group (Island 4, Island 2, Island 7, Island 5, Island 1, Nijhum, Island 3, atoll ...). NEW src/terrain/SeaIslands.ts, scripts/sea-south-check.ts (ALL PASS), docs/sea_south_plan.png; EDIT Config.world.southSea, TerrainGenerator, WorldGrid, HorizonSea, Player, Boat, Helicopter, WorldManager, Engine. Old 10 km square identical. NOT done: minimap, vegetation on islands, water / fog check in the game, dwip detail. Full list: HANDOFF_SEA_SOUTH_BN.md. Game e dekha hoyni.

- 30 Nov (SEA SOUTH S2): minimap e dokkhin sagor chhobi (Minimap.ts, workers/minimap.worker.ts rect request, scripts/sea-minimap-check.ts ALL PASS); full map zoom out 24 km. Water / camera / fog e code change nei. Game e dekha hoyni. Details: HANDOFF_SEA_SOUTH_BN.md section 7.

- 30 Nov (RING U-TURN Step A = S7 + S8 look, default OFF with the ring switch): RingUTurnMesh.ts only (+ scripts/ring-uturn-mesh-check.ts, docs/RING_UTURN_e.txt). Water check RUN first (0 of 5292 wet). New decals per unit: (5) asphalt cover over the shader's yellow lane-1 edge line (v = +-4.4) across both median openings and over each merge taper, (6) YELLOW diagonal edge line in the merge taper (was white), (7) white hatch bars in the closed wedge of each merge taper (pitch 6 m, only where the wedge is >= 0.9 m wide), (8) white hatch bars on the 1.5 m inner shoulder beside each median nose (12 bars, pitch 2.5 m, leaning away from the opening). Yellow line and hatch lie RU_LIFT2 0.012 m above the cover (no z-fight). No terrain cut / fill needed: decals follow the height field (max height field vs ring y 0.112 m); ring pavement, rail, J1 arms NOT touched. Check: ring-uturn-mesh-check ALL PASS (script only, 2796 triangles); tsc strict on RingUTurnMesh.ts RUN; layer / Engine, npm run build, game look NOT RUN. Open: cover colour is the opening asphalt, not the shader's worn asphalt (faint strip possible); hatch beside the nose is narrow (shoulder only 1.5 m, ring pavement does not widen like the city R4 unit). Next: S9 sign + lamp, S10 AI polish (see PROMPT_RING_UTURN_NEXT.txt).

- 30 Nov (RING U-TURN Step S9 = signs + median clearing, default OFF with the ring switch): NEW src/roads/junction/RingUTurnSigns.ts (pure: 18 side boards = 3 sites x 2 approaches x 3 kinds: 'U-TURN 1 km' 1000 m, 'U-TURN 500 m' 500 m, 'U-TURN RIGHT LANE ONLY' 243.7 m before the turning centre = start of the lane-use change zone; Bangla + English; post axis 1.2 m outside the pavement edge 22.1 m, face looks against the approaching traffic; ASSUMED numbers), EDIT RingUTurnLayer.ts (+buildSigns: canvas texture per kind, 3 InstancedMesh for the boards + 1 for the posts = 4 draw calls, no shadow, built once, disposed), EDIT RingUTurnSwitch.ts (+ringUTurnMedianBlocked) and Roadside.ts (2 lines: no median tree / hedge on M8 within RU_NOSE + sightZoneLen = 90.4 m of a unit middle, ONLY while the switch is ON). NEW scripts/ring-uturn-sign-check.ts -> docs/RING_UTURN_g.txt. FOUND: the ring has medianHalf 3 so Roadside planted median trees / hedges on it, and the ring units are not in MedianPlan, so a tree could stand in an opening (now cleared). Ring has NO median lamps (planMedianLamps only runs on DIVIDED_SECTIONS) and the ring lamps stand outside the pavement edge: no lamp change needed. Water check RUN first (0 of 18 wet). Check: ring-uturn-sign-check ALL PASS (script only); regression: planCityTrees with the switch OFF = same sha1 as the original Roadside.ts (dd03ed2146c7), ON removes 4 trees; ring-uturn-mesh-check ALL PASS; tsc strict on the 3 pure files RUN. NOT RUN: hedges regression, the three.js layer (canvas / instancing), game look, sign collision (posts have none), overlap of posts with Hatikamrul / J1 structures and guardrail / ditch, npm run build. Load (PERFORMANCE_RULES): low, 4 draw calls + about 36 triangles of boards / posts, 3 canvas textures (512 x 256 or 512 x 384), switch OFF = nothing built; NOT measured in a browser. Next: S10 AI polish.

## Gun sounds from the sound lab (2026-12-12, Roktim OK after the artifact preview)
- `src/combat/GunAudio.ts`: each of the 10 weapons now plays 3 takes from `public/assets/guns/<weaponId>_1..3.wav` (mono, 32 kHz, 16 bit, ~3.1 MB for all, loaded lazily by `prepare()` when a gun is taken in hand). The old code synth (`VOICES`, `synthShotSamples`) stays as the fallback until the files are decoded or if a fetch fails.
- The WAVs are generated, not recorded: noise shaped by smooth band envelopes fitted to reference shots (clean pistol / 1911 / sniper clips) and to auto-fire burst spectra (AK-47, M16, Auto 9, micro SMG), plus a sharp blast layer for the attack. No video audio was copied. Shotgun has no reference clip (designed from the heavy-pistol shape).
- Distance, volume, brass tink and hit sounds are unchanged.
- Not run: `npm run typecheck` / build of the whole project (GunAudio.ts alone passes `tsc --strict --noUnusedLocals`); not yet heard in the running game.

## Fishing rod in the hands (14 Dec 2026)
- `src/hunting/RodModel.ts` (new): blank that bends towards the fish (damped spring), reel + crank that turn (in = winding, backwards = line running out), line along the rod. `src/people/HumanRod.ts` (new): both hands by two-bone IK (right = grip, left = crank).
- Player (`Fishing.ts`): throw back / cast / nibble / fight (tip jerks, rod pumping) / landing; drag clicks; gun and lathi hidden while fishing. Bridge fishermen (`FishingZone.ts`): same rod, new 4-8 s fight stage before the fish flies to the bucket; rods only within 90 m.
- Checks: `npm run build` OK, `npm run test:fishing` OK, `npx tsx scripts/rod-pose-test.ts` (right hand gap 0, left max 5.5 cm; tip bends). NOT seen in the running game.

## 0 key: search every place, X Y Z (14 Dec 2026)
- `src/ui/gotoIndex.ts` (new): all named places (zones, engineering areas, airports / port / army parts, rail stations, fuel / charge, fish places, mall) as search-only entries of the 0 box. The search box also takes "X Y" or "X Y Z".
- Screen convention (0 box, map camera readout, debug panel): X = east, Y = south (= game world z), Z = height (= game world y). Code variables are unchanged.
- "Fish processing hub" has no site of its own: the entry points at the Fishing Harbour fish hall + ice plant (X 1148, Y 2890).
- Checks: `npm run build`, `tsc`, `npx tsx scripts/goto-index-test.ts` OK. NOT seen in the running game.

## River South RS-1 (21 Dec 2026)
DONE. Bistarito: `HANDOFF_RIVER_SOUTH_BN.md` section 6. Porer step RS-2a (M8 uchu bridge), user er "ok" er por.

## River South RS-2a (21 Dec 2026)
DONE: M8 uchu lomba bridge. Bistarito: `HANDOFF_RIVER_SOUTH_BN.md` section 7. Porer step RS-2b (R4-20 bridge, R6-3 matha chhata), user er "ok" er por.

## R2-28 loop remove (21 Dec 2026, user screenshot er X)
`r6/RiverTrim.ts` `riverSplit`: R6-RVW1 er nodi-pasher R2-28 loop (228,643)..(323,445) bad; R2-28 ekhon dui tukra. Switch: `Config.roads.riverRoads.enabled`. Screenshot er baki 3 lal dag: ki korte hobe user er kache jiggesh kora hoyeche. Game e dekha NOT verified. Porer step gulo: `PROMPT_NEXT_STEPS_BN.md`.
