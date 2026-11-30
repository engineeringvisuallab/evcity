# SHIPS SH-3b: ferry te uthe bhitore hnata (EVCity_Ships_SH3b_v1.0)

Ekhon game e ferry quay te lagle starboard (quay er dike) gangway ber hoy: quay theke gangway diye uthe, door diye lobby, stair diye deck 1, 2 e hnata jay.
Ferry ar interior ekhon hollow (ShipModel hollow: true). Ferry chalu hole gangway gutiye jay; gangway er upor thakle player ke door er 2.5 m bhitore boshiye deowa hoy.

Notun / changed:
- src/ships/ShipPhysics.ts (notun): ship = ekta kinematic Rapier body: interior solids (floor, wall, furniture), stair er jonno ramp collider (step gulo shudhu chobi), hull deck strip, gangway (shudhu quay te).
- src/ships/ShipManager.ts: fixedUpdate (traffic + body pose + player carry), update(dt, alpha, player) (interpolated chobi; kache gele swell bondho).
- src/ships/ShipInterior.ts: solids list; reception desk choto kore stair er low end khali.
- src/ships/ShipRoutes.ts: ferryGangway().
- src/characters/Player.ts: carryBy(dx, dy, dz, dHeading): platform er upor thakle player ke ship er sathe ghorano/soranor jonno.
- src/core/Engine.ts: ships.fixedUpdate player er age; ships.update(dt, alpha, ...).
- scripts/ship-walk-test.ts: real Rapier test (player er controller setting): quay -> gangway -> lobby -> stair -> deck 1; ship 8 m soreo gele player jayga e thake; ship 28 deg ghure gele o thake.

Dorkari note: Rapier er KCC kinematic platform er upor player ke nijei ek-ta-ekta kore soray (translation puro, rotation ongsho). Tai ShipBody.setPose pose SET kore (velocity thake na), ar carry ami nijei kori: shob jaygay ekei rokom.

Ekhono nai: cruise/container ship e dhuka, gangway er kache prompt, ship er bhitore light, janala theke dekha, passenger NPC.
