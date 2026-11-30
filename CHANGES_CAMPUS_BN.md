# CHANGES: Engineering Institute (eng-campus)

Date 2026-11-28. Steps C0, C1, C1b, C2, C3, C4, C5 (details and numbers: HANDOFF_CAMPUS_BN.md).

## What is new in the game
The blank engineering area `eng-campus` (NW satellite town) now holds the Engineering Institute on a 280 x 180 m pad at (-1930, -3190):
- main gate, administration, central quad (lawn, paths, flag, monument), lecture hall block, central library;
- mechanical workshop (6 lathes, 3 milling machines, overhead crane that moves), materials & structures lab (testing machine, cube machine, beam rig, sieve shaker, curing tank), electrical lab (16 solar panels, transformer, wind turbine that turns);
- two 4-floor hostels, mess hall, sports ground (red track, pitch, goals, 4 floodlights, bleachers, 5 runners);
- an 8 m access drive from the gate south to R6-7 (a site drive, not part of the road network);
- a 19-stop guided tour with English voice lines (Tour button -> Engineering Institute).

## Files
New: `src/engineering/education/` (index.ts, campus/{index,layout,tourScript}.ts, campus/parts/{site,lecture,library,workshop,labs,hostel,sports,drive}.ts), `src/i18n/voice/campus.en.ts`, `scripts/campus-site-check.ts`, `scripts/campus-test.ts`, `HANDOFF_CAMPUS_BN.md`, this file.
Changed: `src/engineering/index.ts` (register), `src/engineering/InfraSites.ts` (placement 'campus', new optional `keep` rectangles), `src/city/EngineeringZones.ts` (gate; east edge -1750 -> -1775), `scripts/eng-zones-test.ts`, `scripts/site-optimize-test.ts` (campus added), `package.json` (test:campus).

## Behaviour changes outside the campus
- eng-campus is 25 m narrower (east edge -1775): the mission "meeting-campus" centre moved 12.5 m west (still on the pad).
- `InfraSite.contains()` also honours the new optional `keep` rectangles (only the campus uses it): trees, rocks, grass and animals stay off the drive.

## Checks (run) and not run
Run: tsc (only the 3 old src/agro errors), campus-test, site-optimize-test, infra-lazy-test, eng-zones-test (3 old FAILs: eng-automation water + rail, eng-tech-park rail), engineering-tour-test and infra-test (no campus FAIL).
NOT RUN: npm run build, the game itself (looks, collisions, tour cameras, animation speed, narration timing). No picture was made.

## C5 (2026-11-29): what a real campus also has + button
Added to the campus: departments (Civil, CSE), auditorium, central mosque, medical centre (ambulance), student centre, bank + ATM, Shaheed Minar, pond, bus stop and a shuttle bus on the spine road; 7 more tour stops with voice lines (26 stops). Press `0`, then the new button "Engineering Institute" to go to the campus gate. New files: `campus/parts/academic.ts`, `campus/parts/community.ts`. Changed: campus layout / index / tourScript, `campus.en.ts`, `scripts/campus-test.ts`, `src/ui/GotoPanel.ts` (optional quick-place buttons), `src/core/Engine.ts` (2 small edits, see ENGINE_PATCH_C5.txt).

## C5b (2026-11-29): Real Site Visit buttons
The 0-key go-to box has a "Real Site Visit" group: one button per engineering site (17), landing on dry ground just outside its pad, plus the campus button in its own group. New: `src/engineering/InfraArrival.ts`, `scripts/infra-arrival-test.ts`; changed: `src/ui/GotoPanel.ts`; Engine.ts needs the 3 edits of ENGINE_PATCH_C5.txt (updated).

## C5c (2026-11-29): tour menu after the jump
After a Real Site Visit (or campus) button the Tour menu opens with that site at the top. Changed: `src/tour/TourManager.ts` (openMenu), `src/ui/GotoPanel.ts` (after hook); Engine.ts: use the third version of ENGINE_PATCH_C5.txt.

## FIX1 (2026-11-29): mosque and medical centre side by side
Both moved from the back-left of the campus to the east side of the quad, between the library and the sports ground (mosque 20 x 20, medical centre 14 x 12, 4 m apart). Labels, tour stops, test and plan image updated.

## FIX2 (2026-11-29): the campus lake
A big lake (about 47 x 21 m) with a stone wall, promenade, benches, lamps, an island with a pavilion and swimming ducks, beside the electrical lab (the free place where the mosque and the medical centre stood). New: `campus/parts/lake.ts`; campus layout / index / tourScript / voice line / test updated.
