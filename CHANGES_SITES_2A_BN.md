# Engineering sites 2A + nature sound (2026-12-08)

## Notun shared kit
- `src/engineering/core/kit.ts`: createSite (parts, pad, label, voiced tour, solids, anim, dispose ek call e), frustum, beam, stairs (riser 0.17 / tread 0.28, 14 riser por landing, handrail), accessDrive (gate theke road porjonto curve ribbon), gate, padFence, truck, followLoop, person, treeRow, signBoard.
- `src/protokit/`: Bogura structures kit (20 bridge, 10 interchange, 5 flyover, 5 expressway, 15 station, 5 train) copy kora, shudhu `three` lage.
- `core/solids.ts`: `userData.dynamic` thakle collider hoy na (cholonto truck / crane er jonno).

## Notun site (InfraSites + EngineeringZones gate + index.ts register + tests list)
| id | area | pad (world centre) | gate -> road |
|---|---|---|---|
| transport | eng-transport | 300x200 @ (2680, 1880) | S gate x 2800 -> R4-22 er north end |
| structures | eng-structures | 300x200 @ (1465, -775) | S gate x 1425 -> R2-17 |
| steel | eng-steel | 260x180 @ (945, -3555) | W gate z -3492 -> C-8 er shesh |

- **Transport**: toll plaza + weigh-in-motion, traffic management centre (video wall, CCTV, VMS gantry), signal junction (light cycle cholche), roundabout, gari ghure, pavement test track + layer cut-away + accelerated pavement tester (chaka age-pichhe), asphalt plant (drum ghore), Bogura kit er 3 ta interchange model (cloverleaf, diamond, stack).
- **Structures**: test channel er upor 3 ta asol bridge (Warren truss 80 m, bowstring arch 60 m, butterfly arch 100 m), protita te deck porjonto siri; load test truck + gauge; G+7 RC frame nirmanadhin (formwork, rebar, mistri), tower crane ghore; structural lab (reaction wall, actuator, shake table e 5 tola model dole); precast girder yard + gantry crane; steel fabrication shed; survey.
- **Steel & Cement**: blast furnace + 3 stove + dust catcher + conveyor, torpedo car; BOF converter kat hoye ladle e dhale; continuous caster (lal billet); rolling mill (gorom bar choley), TMT rebar yard; cement preheater tower + rotary kiln (ghore) + clinker silo + mill + silo; materials lab, ceramic kiln, slag yard.
- Protita site e 10 ta English tour stop (`src/i18n/voice/<id>.en.ts`).

## Nature sound
- `src/audio/AmbientNature.ts` (Bogura theke): sob somoy halka batash, pata, dure pakhi (doyel, bulbul, koel, ghughu, chorui, kak), sondhya-raate jhijhi poka, panir kache byang. Bhitore / gari te kom, brishti te pakhi chup. `Engine.ts` e update + dispose.

## Check
tsc PASS, vite build PASS, site-optimize-test ALL OK, infra-lazy-test ALL OK, waste-test ALL OK, eng-zones-test shudhu 3 purono FAIL. Viewer e 3 site er chhobi dekhechi (docs/*_site.png). Game e chaliye dekha: NOT RUN.
