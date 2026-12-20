# Pickup e mal bohon + bazar hub (2026-12-19)

## Ki bodlalo
- Mach ar shikar ar thole / jhulite jay na. Shob kichu **pickup (400 kg) ba truck (1500 kg)** er bed e thake.
- **Mach:** pickup kache (14 m er moddhe) na thakle K chaple bole "আগে N চেপে পিকআপ ডাকুন", ar fishing shuru hoy na. Mach uthle pickup e uthe jay (chip e gari-r kg dekhay). Jayga na thakle / gari soreye nile mach chhere dey.
- **Shikar (jontu):** mara jontu jekhane porche sekhanei thake (ager 150 s er jaygay ekhon 10 min). N chepe pickup dako, mrito jontur kache rakho, jontur kache dariye **F** chap: jontu pickup e uthe jay. F ekhon age pickup e uthay, gari te uthe na (input.swallow). Pickup 14 m er moddhe na thakle bole dey. Bhari jontu (hati 4500 kg) kono gari te dhore na.
- **Pakhi:** poro-r shathe shathe pickup e jay (30 m er moddhe thakle); pickup na thakle pakhi hariye jay.
- **Bikri:** shudhu bazar / hub e. Gari ke bazar er bhitore ana lage, tarpor nemе (F) **H** chap -> notun tab "🚚 গাড়ির মাল": dam, dor ante (haggle), ek ek kore ba "সব বিক্রি". Gari bajar er baire thakle bikri hoy na.
- Gari wrecked hole mal noshto. Ice box (dokan e 900 Gold) ekhon gari r malkeo 4 gun dheri te pochate dey.
- Purono save e basket / jhuli te kichu thakle seta "🧺 পুরনো ঝুড়ি" / "🎒 পুরনো ঝুলি" tab e dekhay ar bazar e bikri kora jay (nostho hoy na). Notun kichu oi duite jay na.
- shikar jorimana (1000 Gold) age moto thake.

## Bazar hub
- 4 ta purono bazar (harbour, dokkhin, puran, gramer hat) thake. Notun **38 ta hub** (WorldZones er town / gram / khamar / bon er seed e): pray prottek jaygay ek / dui kilo er moddhe ekta.
- Hub ta nearest sadharon road e (freeway / ramp / bridge / uchu embankment na) boshe (`snapHubs`). 450 m er moddhe road na pele hub ta game theke bad jay (console e warn).
- Hub e tall sign board (nam shoho, 6 m uchu) + 3 ta stall road er pashe. 700 m er moddhe ashle toiri hoy, 900 m dure gele soriye jay (physics / collision nai).
- Minimap e (close ar medium zoom) komola gol "$" chinho. `0` key er search e shob hub er nam ache.
- Gari te mal thakle bam dike chhoto panel: kg, tatka %, nearest hub ar tir (chalate thakle).

## Kon file
New: src/economy/CargoBed.ts, CargoSystem.ts, SellHubs.ts, scripts/cargo-test.ts
Changed: src/hunting/FishMarket.ts, Fishing.ts, FishingUI.ts, src/core/Engine.ts, src/input/InputManager.ts (swallow), src/animals/AnimalManager.ts (carcass 600 s), src/ui/Minimap.ts, gotoIndex.ts, SettingsMenu.ts, package.json

## Test
- `npm run test:cargo`: ALL PASS (bed, wajon, bikri, hub snap, coverage: land e shobcheye dure jaygay hub theke ~1.1 km).
- hunting-test, fishing-test: PASS (age moto).
- tsc: three / vite install nei bole full `npm run build` NOT RUN. Changed file e kono type error nai (shudhu three missing er error ignore kore dekha).
- fishing-sim-test, fish-match-test: NOT RUN (three lage).
- Game e chalie dekha hoy ni: hub er jayga (road er pashe stall thik jaygay boshlo kina), F ar gari te ওঠা, minimap $ chinho, panel er position 3D te dekhte hobe.

## Jani na / dekhte hobe
- Purono "mach bohon mission" (FishTrade: ghat e thamle auto vorbe, bazare thamle auto khali) ager moto cholche, notun bed er shathe jora hoy ni.
- Gari 6 tar beshi N diye dakle puranota soriye jay (VehicleManager er niyom): oi gari r mal noshto.
