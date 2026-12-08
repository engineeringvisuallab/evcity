# Step 3: Road bridge e Bogura design

- New: `src/roads/ring/BoguraBridgeSkins.ts`. It adds a truss, arch or cable-stayed structure to the plain bridges. The game deck, parapets and collider are unchanged; the members stand outside the parapets or more than 6.8 m above the lanes.
- `RingStructureLayer.ts`: builds a skin for every eligible bridge (`planSkin` → `buildSkin`).
- `RingBridgeGeometry.ts`: `roadViaduct(..., piers)`. A skinned bridge drops the old girder piers and gets new piers at the sub-span joints (no pier stands on a road). Also adds `hasSignatureDesign()`.
- Design rules:
  - At least 250 m and flat: H-pylon cable-stayed (J1-E 416 m).
  - Wide road, 60–140 m: white network tied arch.
  - Narrow road (R2/C): red Pratt through truss or green camelback truss.
  - Steep (over 3.5%): parallel truss.
  - Short (30–60 m): concrete bowstring arch.
- Skipped bridges:
  - curved bridges (more than 5.5 m off the straight line);
  - bridges with another road beside them (HK C-D twin decks);
  - signature designs (ring 0–5, the M6-1 strait, the node viaduct).
- 30 bridges have a new design, about 59k triangles in total.
- Dev viewer: `site-viewer.html?id=mod:preview/BridgePreview.ts%23bridge&k=12&gy=-400`
