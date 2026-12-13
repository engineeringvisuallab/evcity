# Crime missions (2026-12-13)
Dui ta notun mission, English text, green marker (police station er kache).

## Mission 1: Catch the Criminal  (reward 5000 Gold)
- Green marker: police station er west gate (-432, 960). Marker e gele English briefing window ashe (Enter = Accept, Esc = Not now).
- Apradhi city er kono ekta jaygay lukiye thake (8 ta jaygar moddhe random). Minimap e shudhu AREA dekhay (thik jaygа na, ~120 m er moddhe).
- Somoy 8 minute. Left side e chip: somoy + Hits x/10.
- Gulite protibar hit e se doure. 10 ta hit e se AHOTO hoy (more na), mati te shuye pore.
- Tar kache (3.4 m) gele "Press E - Handcuff" button ashe: E chaple ba button e click korle police (2 jon) ashe.
- Button na chapleo: 7 m er moddhe 4 second thakle police nijei ashe.
- Police pouchhale take niye jay, 5000 Gold, "MISSION COMPLETE" window.
- Somoy shesh = apradhi palay, mission fail, abar kora jay.

## Mission 2: Recover the VIP Car  (reward 4000 Gold)
- Green marker: police station er purbo dike (-362, 948).
- VIP gari (kalo hypercar) pahari ekta jaygay (3 ta pahari er moddhe random). Minimap pin + upor theke dekha jay emon sobuj beam.
- Gari te utho (F), chalie police station e niye jao, sobuj circle (yard) e thamao (gati < 2 m/s). 4000 Gold.
- Gari bhange gele (wrecked) mission fail.
- Gari rakha shesh hole 8 second por police nie jay.

## Kon file
src/missions/CrimeMissions.ts (new), src/people/Person.ts (keep, onHit, goto task), src/people/PeopleManager.ts (mission hooks: spawnMissionCriminal, spawnPoliceRunner, woundPerson, canStand, goto), src/core/Engine.ts, package.json (test:crime), scripts/crime-mission-test.ts
(Engine.ts / package.json er moddhe ager fishing + hunting change o ache.)

## Test
npm run build OK, npm run test:crime OK (46 check), test:fishing OK, test:rollover OK, mission-test OK.
