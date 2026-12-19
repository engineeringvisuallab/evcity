# CHANGES - PERF STEP 2: fill-buildings + plot yards (2026-12-19)

Kichu bad dewa hoyni, same building / wall / gach. Shudhu dur er ba pichoner jinis ar aka hoy na.
Browser e MAPA HOYNI (headless test ar tsc only): F2 diye age/pore milaben.

## Ki bodlalo
1. `src/core/Quality.ts`: notun 3 field, tin preset e:
   | field | low | medium | high |
   |---|---|---|---|
   | fillDetailDist (full building model, m) | 300 | 400 | 520 (age er moto) |
   | fillProxyDist (box, m) | 1000 | 1300 | 1700 (age er moto) |
   | plotYardDist (plot wall/gate/gach, m; 0 = limit nai) | 700 | 1100 | 0 |
2. `src/buildings/FillBuildings.ts`: dist ager constant er bodole `Q.fillDetailDist / fillProxyDist` theke.
3. `src/buildings/PlotYards.ts`: ager 5 ta city-joro mesh (~252k triangle, sob jayga e sob somoy aka, frustumCulled=false) ekhon 400 m cell e bhaga. Camera er pichoner cell ar `Q.plotYardDist` er baire cell aka hoy na. `update()` 20 frame e ekbar.
4. `src/core/Engine.ts`: 2 line (PlotYards e playerWorld, `plotYards.update()`).

## Load er upor prabhab: KOM (kombe)
- Low: fill-building er full model kom (300 m), plot yard 700 m er baire nai.
- Draw call: cell er kaaron kichu barte pare (cell e bhaga), kintu pichoner/dur cell gulo bad jay, tai net kombe.
- Shadow: kono change nai. New light nai. Per-frame allocation nai.

## Check
`tsc --noEmit` clean, `npm run build` OK, test:missions OK. test:fill-runtime / fill / quality / placements / proto-building e ager moto-i FAIL ache (original zip e-o same count), amar change e noyto.

## Step 2b: GTX 1050 auto = Medium (2026-12-19)
`src/core/Quality.ts` detectTier: GTX 1050 / 1050 Ti / 960 / 950 / 750 / 760 ager moto "high" class peto (4K shadow, 8 MP, antialias). Ekhon auto e "medium" paay. Manual quality choice (Tab / ?quality=) ager moto-i kaj kore.
Colliders: dekha holo, sob already streaming (terrain 300 m, building activeRadius, gach 50 m). Tai notun kichu bodlano hoyni.

## Step 3: gach density jungle chara kombano + grass (2026-12-19)
- Grass: `src/world/WorldManager.ts` e `GRASS_ON = false` AGE THEKEI ache (grass update hoy na). Notun kichu bodlano hoyni.
- Gach: notun `Q.treeOutsideMul` (low 0.4 / medium 0.6 / high 0.85). Jungle (ghono bon, dz=1) er density ager moto; jungle er dhar (edge) e dhire dhire. Sudhu ordinary forest/open-land gach (`forestTree`) ar village gach (homestead / bank) kome. Same deterministic set, shudhu pathla (gach ager jayga-i thake).
- Files: Quality.ts, ChunkLoader.ts, workers/messages.ts, workers/chunk.worker.ts, vegetation/TreePlacement.ts.
- Mapa (headless): khola jaygar chunk (4,4) e 165 -> 98 gach (outsideMul 0.4, treeMul 0.5). Shohor er kachhe street / park / plot gach designed, tai oi gulo ei multiplier e kombe na.
