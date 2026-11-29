# Natural gas field (GAS-1 .. GAS-7) - all changes
Place: engineering area `eng-gasfield` (x -3650..-3150, z 2200..2650), kept where it was. Site 'gas' in InfraSites, centre (-3462, 2425), pad 300 x 330 m, floor 24.32 m (= South-West Farm level), minimap mark 'N'.

## Changed files
- `src/engineering/InfraSites.ts` - new placement 'gas' (lift -3.573 so the floor matches the farm level).
- `src/city/EngineeringZones.ts` - south gate of 'eng-gasfield' (world x -3462, width 30).
- `src/engineering/index.ts` - registers gasFieldDef.
- `src/farm/FarmFields.ts` - regenerated (`npm run gen:farm`): 5 crop fields inside the gas area are gone (16 -> 11 in the South-West Farm), one crop changed by the neighbour rule.
- `scripts/eng-zones-test.ts` - 'gas' is built inside its own area (test exclusion).
- `package.json` - `test:gas`.
## New files
- `src/engineering/resource/index.ts`, `src/engineering/resource/gas-field/{index,wells,processing,storage,office,access,activity}.ts`
- `scripts/gas-site-test.ts`, `HANDOFF_GASFIELD.md`, this file.

## What is built (local frame: x east, z south, floor 0, entrance south)
1. GAS-1 pad and site plan: gravel pad, main road (x -5..5), cross road (z 68..78), 4 zone slabs, labels.
2. GAS-2 well field: 6 wells with Christmas trees, flow lines + gathering header, drilling rig (derrick, moving travelling block, mud tanks, doghouse, generator).
3. GAS-3 processing: pipe rack over the road (7.18 m clear), inlet separator, TEG tower + reboiler, 2 compressors under a canopy, air cooler (spinning fans).
4. GAS-4 storage: 2 condensate tanks in a dike, metering station (2 runs), pig launcher, buried export pipeline (marker posts to x 300), knock-out drum, 35 m flare with a flickering flame.
5. GAS-5 gate and office: gatehouse + boom barrier, admin office (2 floors), control room (mast, dish), fire tank + pump house + fire main with 8 hydrants, car park with 6 vehicles, windsock, assembly point, 13 street lights.
6. GAS-6 access and life: 10 m access drive draped on the ground from the main road to z 316 (collector R2-8.1 edge at z 322), gate posts and open leaf, tanker loading bay with arm, tanker + pickup on timelines (left-hand traffic), 7 walking workers + a guard.
7. GAS-7 final checks: the game's own optimizer (core/optimize.ts) merges the 1017 meshes into 283 and keeps the 48 moving ones (vehicles, workers, fans, flame, windsock) alive; minimap and Tour menu take the site from InfraSites / the registry (no extra code); Bangla area name 'eng-gasfield' was already in i18n/bn.ts. No code change was needed for GAS-7.
- Tour: 24 stops in all.

## Tests (all run on the final tree)
- `npm run test:gas` ALL PASS (1048 meshes before merge, 64 solids): pad inside area, floor = farm level, no crop field on the pad, zones / rack / dike / flare distances, fire hydrants, access drive grade and gate, vehicle and worker routes clear of every solid, left-hand lanes.
- infra-lazy-test ALL OK; engineering-tour-test PASS; infra-test: gas floorY=24.32, no gas FAIL; eng-zones-test: no gas FAIL.
- Same failures as BEFORE the work (not ours): eng-zones-test (campus, automation, tech-park), infra-test 'a road touches the pad area' (7 sites), farm-test (overlaps 114 -> 102, 'no field with activity 7'), tsc errors in src/agro.
- NOT checked in a running game. Look at: the cut slope on the east edge of the pad, derrick / tank / flare sizes, the access drive on the slope, vehicle and worker motion, frame rate near the site.
- Moving vehicles and people have no collision. The access drive is a visual strip, not a road of the road network.
