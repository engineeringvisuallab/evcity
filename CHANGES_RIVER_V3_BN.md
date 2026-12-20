# CHANGES: RIVER PLAN v3 (20 Dec 2026) - user er lal / sobuj marking onujayi

Bodlano: `src/terrain/RiverPlan.ts` (designV3, lakes v3, main mouth extension, source bump), `src/terrain/Lakes.ts` (removeNear), `src/terrain/TerrainGenerator.ts` (old lake delete + notun lake),
`src/terrain/RiverNetwork.ts` (sea mouth e channel shudhu kate, bar / shoal toiri kore na), `src/core/Config.ts` (`terrain.river.plan.v3` ...),
`scripts/river-plan-test.ts`, `scripts/bigwater-test.ts` (v3 threshold). Notun: `scripts/river-map-dump.ts`, `scripts/river-cut-scan.ts`, `docs/river_plan_v3.png`.

## 1 + X = muche dewa
- NW old stream: (-2800,-3900), (-3000,-3200), (-1200,-2800)->(-900,-2650) (tader pond sho: (-2200,-3865), (-1160,-2840), (-920,-2633)). Pond-to-pond diagonal stream-o gelo (same group).
- Lake L1 L2 L3 (ager step) ar old lake (830,-1720), (1020,390), (2680,740).
- E2 east river (old), left loop (puro).
- NE er duto choto stream + pond ((3640,-2862), (3320,-2876)) notun lake e dhuke gelo.

## 4 = notun boro river (width [start, end] m, `Config.terrain.river.plan`)
- West river (-3750,-2150) -> (-2450,-760) -> (-1330,50) -> (-600,610) -> main (-450,1650): 120 -> 170.
- North river top lake (-700,-4300) -> (-280,-3500) -> (440,-3180) -> (1170,-2450) -> main (1550,-1300): 140 -> 220.
- East river 1: east lake (3750,-1050) -> main (1900,-1000): 130 -> 200. East river 2: (3900,300) -> (2450,-100) -> main (1750,-200): 110 -> 170.
- E3: (600,-4500) -> north river (440,-3180): 90 -> 130.
- Main source (2450..2850, -3150..-2700) ektu wide (~230 m). Main river sea te: mouth (-582,2868) theke (-690,3420) porjonto 400 m.
- Prottek notun river er shesh ws = je river e join kore tar ws (jump nai). Purono stream gulo ja notun river er niche porto, mucha gelo; jara downstream haralo, nearest notun river e join (5 ta).

## 3 / 2 = lake
- T (-700,-4300) R300, NE (3650,-2900) R300, E (3750,-1050) R280, bend lake: 4 ta circle (-1650,-4380) (-1790,-4150) (-1840,-3920) (-1800,-3700), ek-i pani level.

## Switch
`Config.terrain.river.plan.v3 = false` -> ager v1 plan (left loop, E2, L1..L3). `plan.enabled = false` -> sob ager nodi.

## Test
tsc OK, `river-plan-test` ALL OK, `bigwater-test` ALL OK. NOT verified: game e dekha (gorge look, FPS, minimap, ghat / boat path, road / bridge er sathe clash).
