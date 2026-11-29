# CHANGES - City Mall C8 (27 Nov 2026): lift atrium-e + roof porjonto lift / stair

Bistarito + baki kaj-er prompt: `HANDOFF_CITYMALL_10FLOOR_BN.md` -> "Step C8" ar "BAKI KAJ".

Changed (C7-er por): `src/mall/MallCores.ts`, `MallCoreBuilder.ts`, `MallBuilder.ts`, `MallLift.ts`, `MallLiftControl.ts`, `MallManager.ts`, `scripts/mall-test.ts`, `HANDOFF.md`, `HANDOFF_CITYMALL_10FLOOR_BN.md`.

Test: tsc + vite build clean; mall-shops / bands / cull PASS; test:mall 4 FAIL (pad cliff, tree, stair rail = ager; lift exit on floor 5 = NOTUN, unverified). Browser NOT RUN.
