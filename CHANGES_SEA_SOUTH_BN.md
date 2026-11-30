# CHANGES_SEA_SOUTH_BN.md - step S1 (30 Nov 2026)

Dokkhin sagor 20 km x 10 km (x -10000..10000, z 5000..15000) + 13 ta real-shape dwip, TERRAIN + SEEMA. Details: HANDOFF_SEA_SOUTH_BN.md, picture docs/sea_south_plan.png.

1. Config.world.southSea (enabled true). false dile shob ager moto.
2. TerrainGenerator: islands (SeaIslands.ts) + deeper sea floor (z > 5200). Old 10 km square unchanged (check: max diff 0).
3. WorldGrid: chunk range = old square + south sea; insidePlayable / playableOvershoot / PLAY_BOX.
4. HorizonSea: hole = old square + south sea rectangle.
5. Player / Boat / Helicopter invisible wall, free camera clamp, 0-key goto = new playable area.
6. Island 7 600 m uttore soranor karon: chhoto islet kinar theke 500 m er kom chhilo (check FAIL fixed).

Check: tsc PASS; scripts/sea-south-check.ts ALL PASS. Game / browser e dekha hoyni.

## Step S2 (30 Nov 2026) - minimap + sagor check
1. Minimap: dokkhin sagor er alada chhobi (1760 x 800 px, 12.5 m / px, x -11000..11000, z 6000..16000). Worker (workers/minimap.worker.ts) generator rekhe dwitiyo request (`rect`) chalay, tai road network abar toiri hoy na.
2. Full map (U): zoom out 24 km porjonto, pan sagor porjonto, playable seema = ek ta bohubhuj dash line (purono square + sagor).
3. Camera / water / fog: kono code bodlano lage ni. Load radius 3.6 km ar fog (0.00046) ager moto; HorizonSea hole S1 e thik kora. Sagor chunk gulo ager sea chunk er moto (WaterChunkBuilder e world size dhorar kisu nei).
Check: tsc PASS; scripts/sea-minimap-check.ts ALL PASS (4 PASS: size, open sea blue, land not blue, land share 23 %). NOT RUN: browser, minimap game e dekha, water chunk mesh, FPS.

## Correction S1b (30 Nov 2026) - sagor 10 km x 10 km (east-west 10 km e thakbe)
User bolechilo: east-west 10 km i thakbe, shudhu dokkhine 10 km barbe. Ager step e vul kore sagor 20 km chorra kora hoyechilo.
1. Config.world.southSea: x -5000..5000 (ager -10000..10000), z 5000..15000 ager moto. Pura game = 10 km east-west x 20 km north-south (x -5000..5000, z -5000..15000).
2. SeaIslands.ts: dwip gulo 20 km er jonno aka chilo. Ekhon LAYOUT (scale 0.6, notun position) diye 10 km sagore boshano; Island 13 er 3 ta char notun jayga e. Shape / kind / peak ager moto.
3. scripts/sea-south-check.ts, sea-minimap-check.ts: 10 km x 10 km er hishabe update.
4. WorldGrid / HorizonSea / Minimap / Player / Boat / Helicopter: code bodlano lage ni (shob Config theke pay). Minimap dokkhin chhobi ekhon 960 x 800 px.
Check: sea-south-check ALL PASS, sea-minimap-check ALL PASS (960 x 800), tsc: amar file e error 0 (node_modules nai, tai poora tsc / npm run build NOT RUN). Game / browser e dekha hoyni. docs/sea_south_plan.png ager 20 km er chhobi, update hoyni.
