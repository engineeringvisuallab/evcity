# Engineering sites 2B (2026-12-08)

| id | area | pad (world centre) | gate -> road |
|---|---|---|---|
| aerospace | eng-aerospace | 300x200 @ (1675, -2865) | S gate x 1725 -> R2-12 |
| biomed | eng-biomed | 300x200 @ (-1355, 420) | N gate x -1355 -> J1-W |
| fire | eng-fire-safety | 140x200 @ (-15, -1765) | E gate z -1790 -> R6-12 |
| rural | eng-rural | 260x180 @ (-2845, -1205) | E gate z -1145 -> R6-15 er shesh |

- **Aerospace**: closed-circuit wind tunnel (fan ghore, glass test section e wing + smoke), jet engine test cell (turbofan fan ghore, blast fence), rocket test stand (30 s por por firing + steam cloud), hangar e trainer plane, satellite clean room, flight simulator dome, tracking antenna (ghore).
- **Biomedical**: 6 tola teaching hospital + rooftop helipad + ambulance bay (2 ta ambulance, blue light), MRI (table bhitore jay), CT (ring ghore), medical oxygen plant (LOX tank, vaporiser, PSA), device R&D lab (heart valve pulse), prosthetics & rehab gait track (manush hate), medical waste autoclave.
- **Fire safety**: 4 bay fire station, 6 tola drill tower + bahire siri + hose team, burn building (2 ta jhanala te agun, dhoa), LPG tank fire + water curtain, car fire, collapse rescue (rubble, shoring, tripod, search dog), smoke maze, fire engine ghore.
- **Rural village**: irrigation canal + low-lift pump + pond, box culvert, HBB brick road, paddy plot + power tiller, 8 ta flood-safe low-cost bari (plinth, tin roof, solar), biogas dome + gorur ghor, deep tube well + overhead tank + tap stand, hand tube well, solar mini-grid, 11 kV line + pole transformer, cyclone/flood shelter (column er upor, ramp).
- Kit: `padFence` + `sideGate` ekhon je kono side e gate dite pare.
- Fix: cow head / ambulance light (optimizer merge er pore o kaj kore, shared material bodlay na).

## Check
tsc PASS, site-optimize-test ALL OK (22 site), infra-lazy-test ALL OK, eng-zones-test shudhu 3 purono FAIL.
infra-test: steel, aerospace, fire e "a road touches the pad area" (road 50-100 m dure, grading skirt er kache; purono onek site e o same FAIL ache). Game e dekhe bolben, dorkar hole pad shoriye dibo.
