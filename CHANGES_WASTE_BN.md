# Waste Management Complex: W4 + W5 (2026-12-08)

## W4: Sanitary landfill + access drive
- Notun `waste/parts/landfill.ts`: x 32..114, z -92..-44 e landfill cell (pad er upore banano, game er ground kata hoy na).
  - Clay bund 3 m (1:2 slope), bhitore kalo HDPE liner. West e 10 m gap, haul road theke ramp.
  - West mukh e base liner er layer kete dekhano: clay 0.6 m, HDPE 2 mm, geotextile, 0.3 m gravel, perforated leachate pipe (herring-bone).
  - West: working face (compactor upor-niche chole, dozer, daily cover mati).
  - East: bondho ongsho (2 lift, grass cover), 6 ta gas well, header pipe -> enclosed gas flare (151, -52), flame kape.
  - Leachate: sump + pump -> lined pond (x 124..148) 2 ta aerator -> MBR + RO container -> clean tank. 4 ta groundwater monitoring well.
- Notun `waste/parts/drive.ts`: R6-13 road ta gate er 55 m dokkhine thame chhilo (192, -2575). Ekhon gate theke curve kore 26 m -> 32 m chowra hoye road er shesh cross-section e mile jay. `InfraSites.ts` e `keep` rect.
## W5: Voiced tour + test
- `src/i18n/voice/waste.en.ts`: 24 ta English line (6 ta notun landfill / drive stop). `waste/index.ts` ekhon ekhan theke text ney.
- `scripts/waste-test.ts` (`npm run test:waste`).
## Dev tool
- `site-viewer.html` + `src/preview/SiteViewer.ts`: `/site-viewer.html?id=waste&az=160&el=35&d=400` diye je kono site ekla dekha jay.
- `scripts/dev/probe.ts`: kono point er kache road ar mati uchchota.
## Check
tsc PASS, npx vite build PASS, waste-test ALL OK, campus-test ALL OK, site-optimize-test ALL OK, infra-lazy-test ALL OK, eng-zones-test shudhu 3 ta purono FAIL. Viewer e chhobi dekhechi. Game e drive kore dekha: NOT RUN.
