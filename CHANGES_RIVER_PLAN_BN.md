# CHANGES: RIVER PLAN (20 Dec 2026)

Notun file: `src/terrain/RiverPlan.ts`, `scripts/river-plan-test.ts`.
Bodlano file: `src/core/Config.ts` (river.plan), `src/terrain/RiverNetwork.ts` (applyPlan, fixed segment, edge-nearest, wide cross-section), `src/terrain/TerrainGenerator.ts` (applyPlan + 3 lake), `src/terrain/BigWater.ts` (fixed river lock), `src/terrain/RiverReconnect.ts` (plan on hole bondho), `scripts/bigwater-test.ts`, `HANDOFF_RIVER.md` (section 9).

- Main nodi: jhorna -> sea, 9.3 km, 100 m (pool) -> 400 m (3 km e), mouth e 500 m. Smooth path, pani level kokhono uthe na.
- Left loop (dokkhin-poschim, 3.2 km, 220 m wide), E2 east nodi, E3 north nodi, lake L1 / L2 / L3.
- Baki nodi (north / west) smooth.
- Switch: `Config.terrain.river.plan.enabled = false`.
- Test: tsc OK, river-plan-test ALL OK, bigwater-test.
