# Big Water (30 Nov 2026): choura nodi + middle hill lake
- Notun: `src/terrain/BigWater.ts`, `scripts/bigwater-test.ts`. Changed: `src/core/Config.ts` (`terrain.bigWater`), `src/terrain/TerrainGenerator.ts` (hook, sample() er SHESH e), `HANDOFF.md`.
- Switch: `Config.terrain.bigWater.enabled = false` dile ager world hubohu.
- Nodi: jekhane free jayga ache (road, rail, pad, building, farm, engineering area, power line, residential zone theke >= 25 m dure) sekhane nodi choura hoy; bridge/road er kache ager motoi soru, tarpor dhire dhire choura (`taper`). Sea mouth ar waterfall segment bodlay na.
- Hill lake: middle hill (x -400, z -1400) er bhitore road loop er free jayga (~0.6 km2), water level 54 m, depth 14 m, chardike pathor er deyal (70 m). Outline = `HILL_LAKE_POLY`.
- Phol (headless test, `npx tsx scripts/bigwater-test.ts` ALL OK): extra nodi pani ~0.51 km2 + lake 0.60 km2 (ager fresh water ~1.3 km2 -> ~2.4 km2). Road centre point (21411) ar building centre (487) e ground ek cm-o bodlay nai.
- NOT verified: game e dekha hoyni (look, bank, FPS, minimap, gach/ghash pani te porche kina). `npm ci` / `tsc --noEmit` sandbox e chalano jayni (network nei): nijer PC te `npm run build` chalaio. Vegetation / minimap / GIS export notun pani ke ager river er moto dhore (terrain.sample() theke), alada kaj lage na.
- Limit: nodi beshi choura hoy na karon river er onek ongsho road/bridge/building er gaa ghshe. Aro pani chaile road loop soranor onumoti lagbe (alada step).
