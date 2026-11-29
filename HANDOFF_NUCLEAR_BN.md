# HANDOFF - Nuclear power plant (eng-nuclear)

Area: `eng-nuclear` (x 2950..3550, z 2200..2700, hillside, about 14 m relief under the pad).
Layout zones: protected area x -125..125, z -92..44 (reactor island west of x 0, turbine hall east, cooling tower NE); spine road x 0 must stay free (test checks it).
Plant: PWR ~1000 MW, `src/engineering/nuclear/`. Pad 300 x 210 m at (3280, 2510), blend 55 m, gate on the south edge (world x 3280).
Wiring: `InfraSites.ts` (placement id `nuclear`, mark N), `EngineeringZones.ts` (gate), `engineering/index.ts` (register), voice `src/i18n/voice/nuclear.en.ts`.
Test: `node --import ./scripts/img-stub.mjs --import tsx scripts/nuclear-test.ts`

## Steps
- N-1 DONE: placement + pad + gate + sign + 2 tour stops (intro, gate)
- N-2 DONE: spine + cross + back roads, admin building, car park (parked cars), inner protected-area fence (solid) with a 12 m gap, security checkpoint (booths, raised boom, arch, radiation signs), 4 tour stops
- N-3 DONE: reactor containment at (-60,-35) local, r 22 (wall + dome cut open towards +x), primary shield, vessel + 4 nozzles, fuel core, control rods animation (16 s cycle, core glow follows rods), polar crane, hatch, access road; 7 tour stops. Files: reactor.ts, ctx.ts
- N-4 DONE: 4 primary loops (primary.ts): hot leg, see-through steam generator with U-tubes, cold leg, coolant pump with spinning flywheel, cold-leg nozzles, pressurizer (heater glow, surge + spray line), flow dots (orange hot / blue cold); polar() + LOOP in layout.ts; 11 tour stops. Main steam nozzle on each SG top (y 22.3) is where N-5 connects the steam pipes
- N-5 DONE (secondary.ts): 4 main steam lines -> header over the spine (pipe bridge, legs at x +-6.5) -> turbine hall (x 14..80, z -50..-20, open S) with HP + 2 LP turbines on one spinning rotor, 2 moisture separator reheaters, generator, condenser, feedwater train (pumps, heater, deaerator), feedwater ring inside containment back to the 4 SGs, step-up transformer, apron road z -14; steam dots white, feedwater dots teal; 17 tour stops. N-6 hooks: condenser cooling-water boxes at x 31 and x 60, z -35
- N-6 DONE (cooling.ts): hyperbolic cooling tower at (100,-57) r 15 h 55 (lathe shell, legs, fill, spray arms, falling water dots, basin with solid wall), steam plume (16 puffs, group 'fx', drifts +x), warm pipe (orange, condenser east box -> riser), cold pipe (basin -> condenser west box), cold water pumps, make-up intake canal + pump house on the east side; 20 tour stops. Basin edge is 1.5 m from the back road
- N-7 DONE (safety.ts, 3 parts): 'fuel' = spent fuel building (-60,8) open S, pool with racks + Cherenkov glow, moving fuel crane (group 'crane'), transfer tube to containment, dry cask pad at (-105,8), service road z 24 (x -70..70); 'edg' = 2 emergency diesel buildings at (26,34) and (58,34), 40 s test run (lamp orange, engine shakes, exhaust puffs); 'zones' = orange dashed ring round containment, 3 radiation signs, contamination monitor portal, zone legend board at (16,51); 26 tour stops
- N-8 DONE (control.ts, state.ts): control building at (-20,6) open to the east, video wall (power, rod position, 14-column temperature trend, turbine speed, status lamps), 3 operator desks + supervisor desk, SCRAM button, ceiling alarm; SCRAM DEMO every 90 s from t = 60 s (state.ts: scramLevel/rodPos/power are pure functions of the plant clock; reactor rods, core glow and the control room screens all use them); 4 more tour stops (control room, panels, scram, summary) = 30 stops; labels checked

## Known / not seen
- Headless tests only, NOT seen in a running game: check the cut and fill on the hillside (about 7 m each way), grass/tree clearing, minimap mark N.
- `eng-zones-test` still has 4 FAILs that are NOT from nuclear (eng-campus, eng-automation x2, eng-tech-park); the nuclear row is clean.
- `tsc --noEmit`: only the 3 old agro errors.

## ALL STEPS DONE (N-1..N-8)
Parts (11): gate, siteworks, security, reactor, primary, secondary, cooling, fuel, edg, zones, control. Tour: 30 stops, narration English only (same as every other plant: src/i18n/voice/*.en.ts; no Bangla voice exists in the game).
Tests: `scripts/nuclear-test.ts` (ALL OK), `scripts/infra-test.ts` nuclear block (no road, no water in the pad), `scripts/site-optimize-test.ts` ALL OK, `infra-lazy-test` / `infra-runtime-test` pass.
Not from nuclear: `eng-zones-test` 4 FAILs (campus, automation x2, tech-park), `infra-test` "a road touches the pad area" for the older plants, `engineering-tour-test` TypeError (Toolbar needs a DOM); `tsc --noEmit` 3 old agro errors.

## Look in the running game (never seen, only headless tests)
1. Pahari cut and fill under the 300 x 210 m pad (about 14 m relief, skirt 55 m): grass / tree clearing, minimap mark N.
2. Gate and fence: the south gate at world x 3280, the car can drive spine gate -> back road, inner fence solid.
3. Containment wedge faces +x; rods + core glow; scram demo at 60 s, 150 s, 240 s ...
4. Pipes: steam lines (y 29-31 inside, y 24 over the spine), feedwater (y 9.5 over the spine, ring r 17.7 y 14 inside) not clipping SG drums or the crane ring.
5. Tower basin edge is 1.5 m from the back road; plume drifts +x.
6. Diesel test run every 40 s, fuel crane, dry casks, signs readable.
7. Tour camera shots (30 stops): especially the interior ones (vessel, rods, steam generator, panels, scram).

## v1.1 fix
- `narrationLang: 'en'` was missing in nuclear/index.ts: the game would have read the English tour with the Bangla voice (default is 'bn'). Fixed; test added.

## v1.2 additions
- Missions (src/missions/MissionData.ts): `nuclear-field` (Power from a Reactor: efficiency, rejected heat, cooling water flow, control rods, why the primary water does not boil; pass 80 %) and `nuclear-safety` (Radiation Safety Meeting: time-distance-shielding, decay, inverse square, containment, diesel; pass 60 %). Place = road in front of the control room (plant x -3, z +12, radius 25). Answers are computed from the numbers in `data`. `scripts/mission-test.ts`: all ok.
- `scripts/nuclear-clash.ts`: lists solid objects that push into each other (AABB, hollow shells ignored). Result: 33 left, all intended (pipe through the cooling-tower fill, shaft in the generator, pipe bends, pumps on slabs). Use `--all` to also list pipes.
