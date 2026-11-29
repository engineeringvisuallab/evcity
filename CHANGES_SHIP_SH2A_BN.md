# SHIPS SH-2a: ship er bhitor (EVCity_Ships_SH2a_v1.0)

Notun: src/ships/ShipInterior.ts
- Hollow shell: bahirer deyal, floor slab (stair er jonno gorto soho), roof.
- Deck 0 = lobby: reception desk, column, bench, duidike (port/starboard) khola gangway door.
- Cruise er upor er deck: duidike cabin (bahire janala + bed, bhitore bed), 2 m corridor, majhkhane atrium, proti 6 slot e cross passage.
- Ferry (shoru jahaj): khola saloon + bench.
- Stair: ramp + step, zig-zag (aft: deck 0-1, fore: 1-2, aft: 2-3 ...). Upor er deck e gorto, tar dhare rail + barrier.
- Walk: ShipInterior.move(state, nx, nz): collider (game er Collider type) + stair er floor height + deck change.

Change: ShipModel.ts: new ShipModel(spec, { hollow: true }) dile solid box er jayga e interior. model.interior, model.tiers.
Change: ShipPreview.ts: "Bhitore dhuko (walk)" button: W A S D, Shift = dour, drag = dekha, Esc = bahire.

Test (node): cruise 7/7 stair uthe-name, ferry 2/2; shob deck e shob free jayga (cabin shoho) hnata jay (flood-fill 100%). tsc pass.
Number: cruise interior ~54k triangle (8 deck), ferry ~2.3k. Port e ship dur theke dekhle interior off korte hobe, SH-3 te.

Ekhono nai: bhitor theke janala dekha, ceiling light, cabin er shob furniture, lift, engine room, bridge er bhitor. Game e wire nai (SH-3).
