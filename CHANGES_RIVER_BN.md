# River R2b (30 Nov 2026): main nodi pad er niche theke ber kora
- Notun: `src/terrain/RiverReconnect.ts`, `scripts/river-reconnect-test.ts`. Changed: `src/core/Config.ts` (`terrain.river.reconnect`), `src/terrain/TerrainGenerator.ts` (late layer, BigWater er thik age).
- Switch: `Config.terrain.river.reconnect.enabled = false` dile ager world hubohu.
- Karon: main nodi (11 km) er 4 jayga (2.37 km) airport / farm pad ar R2-64 embankment er niche chapa chilo, nodi bhanga dekhato.
- Phol (headless `npx tsx scripts/river-reconnect-test.ts` ALL OK): road centre point 0 of 21 411 change, building 0 of 487; main nodi te dry point ~118 -> 6 (6 ta R2-64 road embankment er jonno, road er jomi ami chhui nai). `bigwater-test`, `bigwater-lift-test` ALL OK, `tsc --noEmit` ok.
- NOT verified: game e dekha, road-bridges-check, ring checks. Details + porer step: `HANDOFF_RIVER.md`.
