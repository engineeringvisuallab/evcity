# HANDOFF - Offshore oil, gas & wind platform (eng-offshore)

Site id `offshore`, mark O, colour #ff7043. Area `eng-offshore` (x 1500..2100, z 3600..4200, open sea, bed about -45 m). Origin (1800, 3900), local y = sea surface.
Code: `src/engineering/offshore/` (layout, ctx, jacket, topsides, process, subsea, wind, vessel, tourScript, index), narration `src/i18n/voice/offshore.en.ts`.

## Contents (6 parts, 24 tour stops, English narration like the other plants)
- jacket: 4 battered legs, X-braces, mudmats, splash zone, anodes, 6 conductors, 2 risers, J-tube. Built on the REAL sea-bed height (ctx.seabed -> groundY).
- topsides: deck 40 x 32 (solid), living quarters, helideck (solid, y 33.5), 2 lifeboats, crane (swings, hook moves), flare boom + flame + smoke, nav lights, 78-tread solid stair, floating pontoon, wading steps.
- process: 6 Christmas trees, derrick (top drive + spinning kelly), 2 separators with level gauge, scrubber, compressor, export pump, 2 gas turbines (plumes), flare KO drum, pipes + flow dots.
- subsea: oil + gas pipelines to the north edge (PLEM, buoys), satellite well with flowline + umbilical, wind cables.
- wind: 3 monopile turbines (hub 95 m, blade 55 m), spinning rotors, yawing nacelles.
- vessel: supply vessel at the pontoon, heaves and rolls.
Player route: swim to the pontoon (wading steps on its east end), walk up the stair to the deck. Helicopter can land on the helideck.

## Changes to existing files (made on the MAIN game zip, which also has the gas field)
- `InfraSites.ts`: id 'offshore', new optional `floorFixed` (open-sea site: floor fixed, terrain never graded; `near()` false, `height()` unchanged).
- `TerrainGenerator.ts`: floor = `site.floorFixed ?? median + lift` (1 line).
- `EngineeringZones.ts`: gate for 'eng-offshore' = 90 m channel on the north edge (boats).
- `engineering/index.ts`: register `offshoreDef`.
- `scripts/eng-zones-test.ts`: offshore not treated as an obstacle.

## Checked (headless, three.js MOCKED: the real `three` is not installed where this was written)
Run `scripts/offshore-test.ts` with the real three: `tsc --noEmit`, `npm run dev`.
Done with the mock: build runs without exceptions, all parts inside the area, jacket bottom on the real sea bed, stair 78 treads max rise 0.218 m, top tread = deck level 18.0, pontoon/wading steps/helideck/deck are solids, 60 s animation has no NaN, tour boxes valid.

## NOT seen in the running game (please look)
1. tsc --noEmit (types never compiled), and that the game starts with the site registered.
2. Can the player climb out of the water by the wading steps and climb the stair (rise 0.22 m)? If not, raise `rise` limit or add a ramp.
3. Camera under water for tour stops foundation / pipelines / subsea (sea bed shots).
4. Boundary fence round the area at sea level and the 90 m north gate.
5. Sizes: turbine tips reach 152 m, derrick top y 61 m; flame / smoke look; supply vessel collider is static (the ship heaves 0.2 m).
6. Voice: English only (narrationLang 'en'), like every other plant. No mp3 files; keys are in offshore.en.ts.
7. Missions added (MissionData.ts): `offshore-field` (unit conversion, wind energy, sea pressure, anodes) and `offshore-safety` (air gap, helicopter time, escape, flare, blowout). Place = platform deck (1730, 3932); arrival uses horizontal distance only, minimap marker only. mission-test: sea-ground rule relaxed for ids starting with 'offshore-'. mission-test: all pass.
8. infra-test.ts: offshore gets its own check (open deep water, no grading): passes.
