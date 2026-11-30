# CHANGES - speedboat: sundor, druto, shohoj, N diye call (29 Nov 2026)

## Ki hoyeche
1. **Speed:** 85 kW engine (turbo 145 kW). Top speed ~110 km/h, turbo ~120 km/h. 0 theke 50 km/h ~2 sec. (Ager speed ~60 km/h chilo.)
2. **Chalano shohoj:**
   - speed beshi hole rudder kom ghure ar dhire ghure, tai spin-out hoy na.
   - steering assist: A/D chaple boat ekta nirdishto radius-e ghure (100 km/h e ~4 sec e 90 digree).
   - keel-er side force COM-er pichone, tai boat shoja jay, ghure jay na.
   - roll/pitch damping: dheu-er por boat dolbe na.
   - throttle druto response kore. S chaple (speed thakle) strong brake. Space = anchor brake.
3. **Notun sundor model:** V-bottom hull, uchu bow, nil bottom + lal boot stripe + shada topside, teak cockpit, 2 bucket seat + pichone bench, dash + screen, windshield, chrome bow rail, sun pad, swim step, boro outboard + propeller. Speed-e bow-wave foam.
4. **N chaple speedboat:**
   - **Panite shantar kati-te N chaple** sathe sathe speedboat pashe eshe jay ar player driver-er seat-e boshe jay (menu ashe na).
   - Dangay N chaple menu-te "Speedboat" ache; chaple 120 m er moddhe kache panite boat boshe, tarpor F chaple utha jay.
   - Maximum 2 ta called boat thake, purono khali gulo muchhe jay.

## File
`src/boats/BoatSpec.ts`, `Boat.ts`, `BoatModel.ts`, `BoatWake.ts`, `BoatManager.ts`, `src/core/Engine.ts`, `src/i18n/bn.ts`, `scripts/boat-test.ts`, `HANDOFF.md`.

## Test
`npx tsx scripts/boat-test.ts` = ALL OK. `npx tsc --noEmit` pass. Model ta shudhu software preview-te dekha, game-e dekhe nite hobe.

## Game-e check
1. Panite nem (shantar), N chap: boat eshe driver seat-e boshabe. W/A/D/Shift chalao.
2. F chaple boat theke name (dangay hole dangay, panite hole panite).
3. Dangay N chap, "Speedboat" chap: kache pani thakle toast dekhabe, boat-er kache giye F.
4. Boat-er model ta bhalo kore dekho (rong, seat, windshield, outboard).
