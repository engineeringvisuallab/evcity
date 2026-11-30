# River R2b (30 Nov 2026): main nodi pad er niche theke ber kora
- Notun: `src/terrain/RiverReconnect.ts`, `scripts/river-reconnect-test.ts`. Changed: `src/core/Config.ts` (`terrain.river.reconnect`), `src/terrain/TerrainGenerator.ts` (late layer, BigWater er thik age).
- Switch: `Config.terrain.river.reconnect.enabled = false` dile ager world hubohu.
- Karon: main nodi (11 km) er 4 jayga (2.37 km) airport / farm pad ar R2-64 embankment er niche chapa chilo, nodi bhanga dekhato.
- Phol (headless `npx tsx scripts/river-reconnect-test.ts` ALL OK): road centre point 0 of 21 411 change, building 0 of 487; main nodi te dry point ~118 -> 6 (6 ta R2-64 road embankment er jonno, road er jomi ami chhui nai). `bigwater-test`, `bigwater-lift-test` ALL OK, `tsc --noEmit` ok.
- NOT verified: game e dekha, road-bridges-check, ring checks. Details + porer step: `HANDOFF_RIVER.md`.

# River R3 (30 Nov 2026): north pahar er bhitore lake
- Changed: `src/terrain/BigWater.ts` (`NORTH_LAKE_POLY`, `applyHill` ekhon polygon + config nei), `src/core/Config.ts` (`terrain.bigWater.northLake`: level 170, depth 14, wall 70). Notun: `scripts/north-lake-poly.ts`, `scripts/north-lake-test.ts`.
- Pahar (-1000, -3540) 348 m, lake 0.14 km2, rim pahar er bhitore (dam na), road / building / pad er ground bodlay nai. Switch: `northLake.enabled = false`.
- Test: `north-lake-test` ALL OK, `bigwater-test` ALL OK, `river-reconnect-test` ALL OK, tsc ok. NOT verified: game e dekha.
