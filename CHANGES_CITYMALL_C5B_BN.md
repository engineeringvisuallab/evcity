# CHANGES - City Mall C5b (27 Nov 2026): mall-er bhetore atke atke fix

Bistarito: `HANDOFF_CITYMALL_10FLOOR_BN.md` -> "Step C5b".

- `src/mall/MallBuilder.ts`: fixture (24 m) + product (48 m) cell-wise InstancedMesh, frustum culling (in view ~112k triangle, age ~318k)
- `src/mall/MallManager.ts`: ek frame-e max 1 floor build, nearest first
- `scripts/mall-cull-check.ts` (NOTUN), `scripts/mall-test.ts`, `package.json` (`test:mall-cull`)
- `HANDOFF.md`, `HANDOFF_CITYMALL_10FLOOR_BN.md`, `CHANGES_CITYMALL_C5B_BN.md`

Test: tsc + vite build clean, `test:mall-shops` ALL OK, `test:mall-cull` PASS, `test:mall` 8 ta FAIL age-o chhilo (hubohu ek). Browser NOT RUN.
