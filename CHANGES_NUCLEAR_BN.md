# CHANGES - Nuclear power plant (eng-nuclear), steps N-1..N-8 + missions, v1.3 (main game-er jonno merge-kora)

Notun engineering site: PWR nuclear power plant (~1000 MW) `eng-nuclear` area-te (x 2950..3550, z 2200..2700), pad (3280, 2510) 300 x 210 m.

## Notun file
- src/engineering/nuclear/: index.ts, layout.ts, ctx.ts, state.ts, parts.ts (gate, siteworks, security), reactor.ts, primary.ts, secondary.ts, cooling.ts, safety.ts (fuel, edg, zones), control.ts, tourScript.ts
- src/i18n/voice/nuclear.en.ts (30 tour stop-er English narration)
- scripts/nuclear-test.ts, scripts/nuclear-clash.ts
- HANDOFF_NUCLEAR_BN.md

## Bodlano file
- src/engineering/InfraSites.ts: placement `nuclear` (mark N, pad cut/fill, blend 55 m)
- src/city/EngineeringZones.ts: `eng-nuclear` south gate (x 3280)
- src/engineering/index.ts: nuclearDef register
- src/missions/MissionData.ts: 2 ta mission (nuclear-field, nuclear-safety)
- scripts/eng-zones-test.ts: nuclear pad-ke obstacle hishabe baad deya

## Ki ki ache
11 part, 30 tour stop, 27 flow animation, SCRAM demo (90 sec porpor, rod + core + control room screen ek clock-e), steam plume, fuel crane, diesel test run, radiation zone.

## Test
- `node --import ./scripts/img-stub.mjs --import tsx scripts/nuclear-test.ts` -> ALL OK
- `scripts/mission-test.ts` -> missions: all ok
- `scripts/nuclear-clash.ts` -> 33 ta, shob ichchhakrito
- `tsc --noEmit` -> sudhu 3 ta purono agro error
- Nuclear-er na (purono): eng-zones-test 4 FAIL, engineering-tour-test (Toolbar DOM)

## Game-e dekhte hobe (headless-e dekha jay na)
pahari cut-fill, pipe clipping, tower ar back road-er 1.5 m gap, tour camera, sign-er lekha. Details: HANDOFF_NUCLEAR_BN.md.

## Main game-e merge (evcity.zip, version 0.9.0)
Ei zip sudhu changed/notun file. 22 ta file: 17 ta NOTUN (kichu overwrite hoy na), 5 ta main-er file overwrite hoy:
- src/city/EngineeringZones.ts (1 line: eng-nuclear gate)
- src/engineering/InfraSites.ts (type-e 'nuclear' + 1 placement line)
- src/engineering/index.ts (1 import + 1 register)
- src/missions/MissionData.ts (1 import + nuclear constants + 2 mission)
- scripts/eng-zones-test.ts (1 condition: nuclear pad-ke obstacle baad deya)

Ei 5 ta file main game-e ar amar kaj-er shuru-r (277evcity_1) version-e hubohu ek chhilo, tai overwrite-e main-er kono bodol harabe na.
JODI tumi main-e ei 5 ta file porey bodlao: zip theke overwrite korona. Tar bodole `CHANGES_NUCLEAR_PATCH.diff` dekho (shob mile 9 ta choto bodol) ar hate bosao ba `patch -p1 < CHANGES_NUCLEAR_PATCH.diff`.

Main-er alada jinish (mall, agro, roads, power) amar kono file chhuye ni.

## Main game-e verify (main-er copy-te ei zip paste kore)
- tsc --noEmit: 0 error (main-er age-o 0 chhilo)
- nuclear-test ALL OK, mission-test ALL OK, site-optimize-test ALL OK, infra-runtime, infra-lazy, world-zones-test ALL OK
- infra-test nuclear: pad-e road nai, pani nai
- power-route-check: PASS (kono tower nuclear pad-e nai, 208 tower-er moddhe 0 ta no-go area-te)
- eng-zones-test: main-e age-o ja 4 ta FAIL, ekhon-o tai 4 ta, nuclear row clean
- planting-test: main-e age-o 5 ta FAIL (median lamp), ekhon-o tai
- main-e 'exit=1' hoy: power-route-check ar power-pole-check docs/ file lekhar jonno, nuclear-er na
