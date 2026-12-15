# HANDOFF: EVCity gari er shape (shudhu shape) — 2026-12-15

## Lokkho
Game er shob gari (17 ta) er body shape real korte hobe. **Shudhu shape**, physics / onno system chhuya na.
Rule: gari er body hobe **ek layer triangle skin** (ek ta continuous surface), box / slab / double wall stack kore na.
Jekhane dorkar (door, tailgate, glass, lamp, bumper, grille slot, interior) shekhane alada part thakbe.

## Kothay kaj
- Shob model: `src/vehicles/VehicleModel.ts` (~3000 line). Ek ek gari = ek ta `private xxx()` method.
- Spec (size, wheel position): `src/vehicles/VehicleSpec.ts`.
- Tanker / Ambulance / Firetruck = `pickup()` er upor boshano (spec.id check, ~line 2600+).
- Viewer (3D ghure ghure dekha): `tools/vehicle-viewer/` (README niche).

## Jeep: ki hoyeche (EVCity_Jeep_v1.4, v1.5)
- Notun `jeepSkin()`: tub + bonnet + nose face = ek skin; 4 fender = curved sheet; door opening wall e kata.
- Final coordinate: front axle z=+1.2, rear axle z=-1.6, rear end z=-2.37, nose z=1.9, wheel radius 0.47.
- Purono stacked part muchhe fela hoyeche (hollowLoft, floor loft, fender slab, quarter panel, bonnet bulge, grille panel box).
- v1.5: window sill rubber strip shudhu fixed jaygay (age 2.4 m lomba bhashto, door khulle).
- Dekha hoyeche viewer e (ghure, side, rear, tailgate open, door open). `npx tsc --noEmit` ok.
- **Game e chalie dekha hoy ni. Vehicle test (`npx tsx scripts/vehicle-test.ts`) chalano hoy ni.**

## Jeep: baki kaj (ei chat er list)
1. B-pillar / C-pillar / rear corner post: ekhon shada soja slab (`box 0.07x0.72x0.1`). Roof ar beltline er shathe jora, round tube moto kora.
2. Door gulo (front 2 + rear 2): ekhono thick box-moto (outer skin loft + inner trim loft + glass loft). Ek layer skin kora (`shapedDoorSide`, `rearDoor`).
3. Bonnet e crown (majhkhane ektu uchu) nai, flat. `closed()` ring e crown param dewa jay.
4. Game e chalie dekha, shape tumi (user) judge korbe. Dorkar hole vehicle test chalano.
5. Baki chhoto jinish: amber marker fender er nose e bhasha lage kina, rear box er bhetor (tailgate khule) dekha, sill chamfer.

## Baki gari (ek ek chat e ek ta, user OK dile porer ta)
Priority (amar prostab): Sedan -> Pickup (tanker/ambulance/firetruck shoho) -> Truck -> Bus -> Auto -> Rickshaw -> Hypercar -> EV Hypar -> EV Bike -> Suprim -> Tank -> Tractor -> Combine.
Prottek gari er jonno: ager box / slab / alada layer gulo gune dekho, ek layer skin banao, door/glass/lamp alada rakho, viewer e check koro.
Note: Tractor ar Combine faka na (body, cabin, roof, seat ache) kintu simple box. Truck, Auto, Rickshaw box-box.

## Rules (user er)
- Reply **Banglish**, chhoto.
- Ek chat e ek gari, ek micro-step. Kaj shesh hole changed-files zip dao (shudhu je file badle), **zip er nam version shoho** (jemon EVCity_Jeep_v1.6.zip, EVCity_Sedan_v1.0.zip).
- Full zip dorkar nai (user bole: shudhu changed files).
- Prottek step er pore **STOP, user er OK er jonno opekkha**.
- `VehicleModel.ts` CRLF line ending, edit er shomoy CRLF rakho.
- Game (browser) chalano jay na: viewer + `npx tsc --noEmit` diye check, ar "game e dekha hoy ni" shotti kore bolo.
- Dhore nio na: user er kotha shuno, ja chai ta-i koro, extra feature joro na.

## Viewer
`tools/vehicle-viewer/`: `entry.ts` (VehicleModel import kore), `shell.html`, `build.py`.
Build (repo root theke): `npm i --no-save esbuild` (ekbar), `python3 tools/vehicle-viewer/build.py` -> `EVCity_Vehicle_Viewer.html`.
Browser e khulle: gari er button, Ghure/Samne/Pash/Pichone/Upor, Door khol, Tailgate khol, Wireframe.
Headless check: playwright chromium `--use-gl=swiftshader --enable-unsafe-swiftshader`, screenshot.

## Jeep = real Mahindra Thar Roxx (2026-12-15 theke, ek chat e ek step)
Target: wheelbase 2.85 (front axle +1.2, rear -1.65), lomba 4.43 (spare shoho), chora 1.87 (flare shoho), uchcho 1.92, track 1.58.
- Step 1 (Size) DONE: tyre 0.394 / 0.255 (255/65 R18), snorkel/winch/skid plate bad, physics same (susp rest 0.576, finalDrive 4.594).
- **Step 2 (Body) DONE (EVCity_Jeep_Body_v1.0.zip)**: `jeepSkin()` notun: tub + bonnet + nose + wheel arch = ek skin (U-ring loft, arch kata). Body wall 1.73, kalo flare 4 ta (single curved sheet) diye 1.87. Constants `JEEP_W/FLARE/HT/ROCK/SILL/ARCH_GAP` VehicleModel.ts er upore. `jeepArch()` = arch + rear door cut circle (door ar skin same circle).
  - Spec: wheel x +-0.79 (real track), rear axle z -1.65, trackHalf 0.79, wheelbaseHalf 1.425. Physics er ei duto bodlano (track, rear axle). `half` (collider) bodlano hoy ni.
  - Rear tail z = -2.07 (stretchRear(-1.7, -0.3) dewa hoyeche), tail e gate-er jonno hole, spare tailgate e (face z ~ -2.26), front bumper z 2.08.
  - Door / pillar / roof / glass er x 0.8 -> 0.865 body wall er shathe milano. Cockpit.ts jeep dash/glass/liner width ar liner z0 -2.0.
  - rearDoor(): lower back corner flare-er circle follow kore.
  - Underbody: rear axle -1.25 (pre-stretch) = final -1.65; undercoat/ribs/sill box/tie rod tyre er bhetor dhuke na, exhaust tail er bhetor.
  - Viewer: wheel ekhon static loaded height e (age full-droop e jhulto).
  - Dekha: viewer e (pash, samne, pichon, 3/4, door+tailgate khola). **Game e dekha hoy ni, vehicle test chalano hoy ni.** tsc: three + @types/three diye VehicleModel/Spec/Cockpit e error nai (VehicleUse er error shudhu game module na thakar jonno).
  - **Photo chhara korechi** (user Thar photo dey ni): shape Thar Roxx er jana maap (4.43 x 1.87 x 1.92, WB 2.85, track 1.58) theke. Photo dile milano baki.
  - Ekhono baki (porer step): uchcho ekhon ~1.85 (real 1.92) = greenhouse Step 3 e roof/pillar tule thik hobe. Lomba bumper-to-bumper ~4.45 (rear bumper 7 e choto hobe).
- **Step 3 (Greenhouse) DONE (EVCity_Jeep_Greenhouse_v1.0.zip)**: roof panel +0.037 -> viewer e uchcho **1.922 m** (real 1.92; viewer er ager "~1.85" ta constant theke andaj chilo, asol ~1.885 chilo). Pillar: A tube r 0.056, B (kalo, 0.06x0.06, **stretchRear er PORE** banano, nahole 0.5 m slab hoye jay), C (kalo, 0.06x0.09), rear corner 0.14. Fix v1.1: door khola obostha e bhashto "shoulder groove" kalo line (door opening er upor) shoriye shudhu rear quarter e rakha. Door window frame tube r 0.034, window frame top +0.02 (1.74), door glass (`JEEP_CABIN` ht +0.02). Windscreen header/frame uchu (top 1.862, z 0.388), glass 1.65x0.74 (choto, mota frame). Rear quarter window chhoto (0.25 lomba, age 0.385). Rear window top rail mota. `Cockpit.ts` jeep: glass hTop 1.845 zTop 0.37, liner h 1.765 z1 0.38 (roof er shathe milano).
  - Dekha: viewer e (pash, 3/4, door + tailgate khola). tsc ok (shudhu VehicleUse er module-nai error, ager moto). **Game e dekha hoy ni, vehicle test chalano hoy ni.**
  - Photo chhara: maap theke. Window shape (A pillar rake, side window sill height) real photo dile milano baki.
- **Step 4 (Front) DONE (EVCity_Jeep_Front_v1.0.zip)**: `jeep()` e shudhu: grille = kalo panel (0.56x0.4) + 5 body-colour fin = **6 kalo slot**; headlamp x +-0.43, kalo housing + dark projector lens + bright LED ring (torus 0.1/0.02, `lamp` material); front bumper chora 1.84 (age 1.66) + shilver skid plate 0.82 neeche; tow hook amber -> steel. Dekha: viewer e (samne, 3/4). tsc ok. **Game e dekha hoy ni.** Photo chhara.
  - Ekhono baki (front): fog lamp ekhono shada gol bol, bumper e amber marker/wheel arch er shathe milano, grille e chrome/kalo detail.
- **Step 5 (Door + side step) DONE (EVCity_Jeep_Doors_v1.0.zip)**: 4 ta door ekhon **ek layer skin** (`jeepDoorSkin()`): bahire face (halka crown + ekta shoulder crease h~0.95), rounded edge roll, flange, ar flat inner panel = ek continuous surface (outer slab + inner slab + glass slab stack nai). Thickness 0.07. Corner round. Shut-line gap 4 mm.
  - Front 2 door: notun `jeepFrontDoors()` (jeep() er bhitor theke soriye jeepSkin() er pore call kora hoy, final coordinate). Rear 2: `rearDoor()` ekoi skin, lower back corner rear flare circle (`cutH`) follow kore. Glass = ek ta sheet (`jeepDoorGlass()`, thickness nai). Window frame tube, mirror, handle (outside + inside release), armrest/pocket/pull strap inner panel er upor.
  - Side step: `jeepSideSteps()` (stretchRear er pore, tai stretch hoy na): ek lomba black tread, duto flare er majhe (z ~ -1.02 .. +0.57), x 0.885, top h 0.46, anti-slip rib 13 ta, stub plate rocker e, tube bracket frame rail e. Purono `box` step muchhe fela.
  - `JEEP_SHELL` / `JEEP_CABIN` table (sudhu purono door er jonno chhilo) muchhe fela.
  - Dekha: viewer e (pash, 3/4, door khola, upor theke). `tsc` (three types shoho) ok, shudhu VehicleUse er module-nai error. **Game e dekha hoy ni, vehicle test chalano hoy ni.** Photo chhara (maap theke).
- **Step 6 (Tailgate + hexagon spare cover) DONE (EVCity_Jeep_Tailgate_v1.0.zip)**: spare tyre ekhon road wheel er moto 255/65 R18 (r 0.394, w 0.255). Tyre er pichone `hexCover()`: hexagon (point bam-dane), body-colour frame R 0.28, dark inner panel R 0.222, 6 ta bolt kone-e, EVCity badge (0.3). Gate er group er bhitor, tai gate er songe ghure. Purono gol teal-ring cover + hub cylinder muchhe fela. Gate panel/hinge/handle ager moto (ekhono chhoto polish baki: panel ke skin korte pari). Viewer e dekha; game e dekha hoy ni.
- **Step 7 (Tail lamp + rear bumper) DONE (EVCity_Jeep_Rear_v1.0.zip)**: `tailLamp()` (pre-stretch coordinate): dark bezel, upore amber indicator, majhkhane red lens + **C-shape LED signature** (majhkhar dike khola), niche shada reverse lamp. Rear bumper depth 0.2 -> 0.17, rear face final z -2.25 (front bumper face +2.18, total **4.43 m**), upore rubber step pad. Plate, reflector, D-ring bumper er songe soriye (z -2.156 / -2.16 / -2.165 pre-stretch). Viewer e dekha; game e dekha hoy ni. Note: spare cover gate er pichone bumper er cheye ektu beshi (z ~ -2.30) bবেরিয়ে, ota alada.
- Step 8 underbody (coil spring).
- Choto baki: bonnet crown (majhkhane uchu, ekhon flat), B/C pillar round tube, rear corner post slim, seat belt soriye dewa, fog lamp (ekhono shada gol bol), amber marker fender e thikmoto boshe ki na, game e chalie dekha + vehicle test.
- (Pending, user er uttor dey ni: seat belt shoriye dewa ar rear corner post slim/round tube kora.)
- (Step 3 er baki: B/C pillar ekhono soja box, round tube na; door ekhono thick box-moto; bonnet crown nai.)
- OLD: Step 3 greenhouse (mota pillar, choto window, C-pillar, roof 1.92) -> 4 front (6-panel grille, ring headlamp, wide duirong bumper) -> 5 door + side step -> 6 tailgate + hexagon spare cover -> 7 tail lamp + rear bumper -> 8 underbody (coil spring).
