# Potato CAR v1.0 (notun gari: Potato CAR Sovereign Monolith)
Kaj: notun `src/vehicles/PotatoShape.ts`, `VehicleModel.ts` (`potato()`, wheel er ektu), `VehicleSpec.ts` (`POTATO`), `Cockpit.ts` (`potato`), viewer (`Potato Car` button).
Source: user er `potatoCarModel.ts` (showroom model).

## Ki kora hoyeche
- Body, panoramic canopy, flying buttress, dorsal spine, front louver intake + splitter + split-blade headlamp + nose crest, rear light ribbon + fin + boat-tail wing + diffuser + exhaust + plate, sill blade, door shut line, handle, camera pod = **ager model er moto hubohu** (`PotatoShape.ts` = purono shape code, bodlano hoy ni).
- Original frame (x = nose, y = upor) theke game frame (nose = +Z, ground = chassis-local gy) e **bake** kora: prottek mesh alada, root er shorashori child, tai damage e alada alada khule pore (stage: body/canopy 0, intake/splitter/crest 1, lamp/ribbon/diffuser/plate 2, wing/mirror/handle/buttress 3, floor/console 4).
- `VehicleId` e `'potato'`; `POTATO` spec (5.56 m, wheel 0.405 / 0.31, **front axle +1.78, rear -1.72** = model er moto, custom `wheels`), EV Hypar er drivetrain (awd, 3 gear), mass 2400, 4 seat (driver bam e na, daan e: right-hand drive, x -0.33), `SPECS` er **shesh e** (vehicle-test er index thik thake), `SPEED_BOOST.potato = 2`, AI traffic weight 0.02.
- Cockpit: game er cockpit (dash, live speedometer, steering wheel, 4 seat cream, windscreen, wiper). Showroom er lounge seat / yoke ana hoy ni.
- Wheel: game er nijer wheel (suspension, steering, ghora kaj kore), dark alloy, 12 turbine blade. Showroom wheel (rotor, caliper, crest cap) ana hoy ni.

## Ana hoy ni (ichchhe kore)
puddle light, handle pop-out, active wing animation, 3 ta mode (lighting / glass / stance), shob procedural texture (carbon, plate, crest). Wing + handle rest position e.
Driver door khola: `driverDoor = null` (viewer e Door khol button nai). Dorkar hole alada step.

## Dekha hoyeche
Viewer e (ghure, samne, pash, pichone, upor). tsc (three types shoho) ok, shudhu VehicleUse er module-nai error (ager moto). Jeep ar onno gari same (shudhu `potato` condition add).
**Game e dekha hoy ni, vehicle test chalano hoy ni.**
Triangle ~36k (body ~20k + canopy ~16k), sedan er moto.

## Game e boshanor jonno
4 ta file full game er same path e: `src/vehicles/PotatoShape.ts` (notun), `VehicleModel.ts`, `VehicleSpec.ts`, `Cockpit.ts`.
**Shotti kotha:** `VehicleId` e notun id jog hoyeche, tai full game e jekhane `Record<VehicleId, ...>` ache (HUD nam, damage table, spawn / garage menu, vehicle-test) shekhane `potato` jog korte hobe, nahole `tsc` error dibe. Ei pack e oi file nai, tai ami dekhte pari ni. Error list pathale ami thik kore debo.
