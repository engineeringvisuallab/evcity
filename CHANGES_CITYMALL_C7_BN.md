# CHANGES - City Mall C7 (27 Nov 2026): floor +2 m, sob object-e link

Bistarito: `HANDOFF_CITYMALL_10FLOOR_BN.md` -> "Step C7".

- `src/mall/MallSite.ts`: `MALL_FH = 7`
- `src/mall/MallCores.ts`: stair 21 step / run 6.3 / holeEnd 6.5 (ager dhal)
- `src/mall/MallBuilder.ts`: fixture cell-e `userData.pick` (shop link)
- `src/mall/MallManager.ts`, `MallViewer.ts`, `MallLiftControl.ts`, `MallLift.ts`: hard-coded 5 -> FH
- `scripts/mall-test.ts`: FH formula
- `HANDOFF.md`, `HANDOFF_CITYMALL_10FLOOR_BN.md`, `CHANGES_CITYMALL_C7_BN.md`

Test: tsc + vite build clean; test:mall 8 FAIL (age-o chhilo, hubohu ek); mall-shops / bands / cull PASS. Browser NOT RUN.
