# SHIPS merge: SH3a + SH3b + SH4a -> main game

Main game e 3ta zip merge kora holo, game er onno kono file nosto hoyni.

Engine.ts: shudhu 6 line add (import ShipManager, field, create spawnBoats er pore, fixedUpdate er shurute, update, dispose). Speedboat (N), South Sea bound ager moto thakche.
Player.ts: shudhu carryBy() method add. South Sea insidePlayable ager moto.
Notun: src/ships/ (ShipPath, ShipTraffic, ShipRoutes, ShipManager, ShipPhysics, ShipTypes, ContainerShipModel, index), scripts/ship-route-test.ts, scripts/ship-walk-test.ts.
Changed (SH4a version): HullGeometry, ShipSpec, ShipModel, ShipInterior (SH3b), ShipPreview, PortPlan, PortFormation, PortLayout.
Test: npx tsx scripts/ship-route-test.ts pass (ferry + container). ship-walk-test ar tsc ekhane run kora jayni (node_modules nai), tomar PC te: npm run typecheck ar npx tsx scripts/ship-walk-test.ts
