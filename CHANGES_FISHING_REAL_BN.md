# Fishing real + ulte jawa gari fix (2026-12-12)

## 1. Gari ulte gele terrain e dhukbe na
- Karon: chassis collider chhilo ekta chapta box, kintu gari er cabin/roof 0.4-1.8 m uchu. Ulte gele roof ground e dhuke jeto.
- Fix: `src/vehicles/RoofCollider.ts` (notun). Model er upor-er ongsho theke ekta roof box collider banay, same body te (density 0, driving/mass bodlay na). Ulte gele gari ekhon roof er upor rest kore.
- `Vehicle.ts`: roofCollider add. `VehicleManager.ts`: byCollider roof box o chinte pare (bullet).
- Test: `npm run test:rollover` (sob gari ulte felle roof ground e boshe, dhuke na).

## 2. Fishing (K key)
- K DHORE rakho = chhorar jor meter (0->1->0), chhare dile ful porbe (bamboo 5-13 m, spinning 8-24, sea rod 12-36 m).
- Pani onujayi mach: pukur / nodi / lake / sea (FishSpecies.ts, 20 proti Bangladeshi mach: rui, katla, ilish, boal, shol, koi, magur, bhetki, surmai ...).
- Shomoy, brishti, tope mach bodlay (rat e boal, bhore ilish, brishtite koi/magur; lure e shol/surmai, kencho e koi/magur).
- Nibble -> bite: ঠিক shomoy K = strike. Beshi taratari tanle mach bhoy pay.
- REAL FIGHT (FishFight.ts): mach ছুটে (run) ar থামে (rest). Thamle K chepe gutao, chhutle K chhado. Tension beshi hole sutа chhinre (mach+top gelo), sutа dhila thakle mach chhute jay. Bhari mach + halka chhip = impossible (bamboo diye 12 kg boal hobe na). Mach pani theke lafay, splash/ripple, sound.
- Top (kencho/atar/chingri/lure) khoroch hoy, G = top bodlao. Chhip: bamboo / spinning (2500) / sea rod (9000).
- Jhuri (24 ta), mach bashi hole pochhe (dam kome), borof er box (900) kinle 4 gun dheri pochhe. Record book.

## 3. Bazar e paikari ke mach bikri (H key)
- 4 ta mach er arot: Fishing Harbour (1155,2925), Dokkhin Bazar (-120,960), Puran Bazar (255,410), Village hat (2910,-900). Oi jaygay gele toast ashe, H chapo.
- Prottek arot e 3 jon kreta (paikari/aratdar) - protyeker alada dam, alada pochhonder mach (boro/chhoto/samudrik/nodir).
- Dam = mach er dam x kg x tajatwo x kreta x arot x ajker bajar dor (5 min por por bodlay) x bajar bhorti thakle kome. "dor abar" = 3 bar dor kosha.
- Dokan: top, chhip, borof er box kena. Record tab e shera mach.
- Sob Gold Economy diye (balance chip, pop-up).

## Kon file
src/vehicles/RoofCollider.ts (new), Vehicle.ts, VehicleManager.ts
src/hunting/Fishing.ts (rewrite), FishSpecies.ts, FishBasket.ts, FishMarket.ts, FishFight.ts, FishingUI.ts (new)
src/core/Engine.ts (K hold, G, H panel, hours/rain deps), package.json (test:rollover, test:fishing)
scripts/rollover-roof-test.ts, fishing-test.ts, fishing-sim-test.ts

## Test
npm run build OK, npm run test:fishing OK, npm run test:rollover OK, scripts/mission-test.ts OK.
(npm run test:tower ei zip e nai. test:vehicles / test:animals purano failure ache, amar change er ager theke-i.)
