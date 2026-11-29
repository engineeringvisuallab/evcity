# SHIPS SH-0 + SH-1 (EVCity_Ships_SH1_v1.0)

SH-0: src/ships/ShipSpec.ts: 6 type er data (trawler, ferry, cruise, container, bulk, tanker): length, beam, draft, freeboard, capacity, berth, color.
SH-1: passenger ship model (ferry 78 m, cruise 230 m):
- src/ships/HullGeometry.ts: real lofted hull (rounded stern, pointed bow, sheer, flare), lower/upper/deck alada material.
- src/ships/ShipModel.ts: 3 (ferry) / 8 (cruise) deck, window band, balcony, bridge + wing, funnel, mast, lifeboat, pool deck, bow windlass, port/starboard gangway door (model.doors).
- src/preview/ShipPreview.ts + preview-ships.html: dev viewer. `npm run dev` then /preview-ships.html. Drag = ghorano, wheel = zoom.

Ekhono game e wire kora nai (SH-3 te sea theke ashbe). Deck gulo ekhono solid box; SH-2 te bhitor faka hobe.
Check: tsc pass, hull normal outward check pass, tri count: ferry ~2.6k, cruise ~3.1k.
