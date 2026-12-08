# Engineering sites 2C (2026-12-08)

| id | area | pad (world centre) | gate -> road |
|---|---|---|---|
| quarry | eng-mining | 220x180 @ (-3230, -480), pahar kete (lift -38, floor ~28 m) | E gate z -550 (area gate + Mine Load Terminal er line e) |
| shipyard | eng-shipyard | 280x180 @ (530, 2975), floor somudrer 4 m upore, 9.5 m dug (dry dock) | N gate x 600 -> R6-2/3/4 junction |

- **Quarry**: pahar er dhal kete pad, tai west e asol quarry face; 3 ta 10 m bench + 12.5% haul ramp, top bench e drill rig + blast hole pattern + flag, excavator (boom ghore) -> 3 ta dump truck -> jaw crusher (flywheel ghore) -> conveyor -> vibrating screen -> 40/20/10 mm stockpile, wheel loader, water cannon (dust), settling pond + pump, explosive magazine (mati r bund), weighbridge, workshop, office.
- **Shipyard**: 170 x 40 x 9 m graving dock (pad e pit) e 120 m bulk carrier keel block er upor, scaffold, welder spark, caisson gate, dock e namar siri; goliath crane (50 m) dock er upor chole + block tole; block assembly hall + panel line + SPMT block niye dock e jay; steel stockyard + magnet crane; blast & paint shop; slipway beach diye panite, coaster hull cradle e; pile er upor outfitting jetty + pashe bhasa ship (dole) + jetty crane.
- Ship hull: `src/ships/HullGeometry.ts` (shudhu three) use kora.

## Check
tsc PASS, vite build PASS, site-optimize-test ALL OK (24 site), infra-lazy-test ALL OK, engineering-tour-test ALL OK, infra-test e quarry/shipyard er kono FAIL nei, eng-zones-test shudhu 3 purono FAIL. Game e dekha: NOT RUN (quarry face ta terrain grading skirt diye hoy, game e dekhe bolben).
