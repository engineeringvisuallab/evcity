# CHANGES - gari theke namle bridge / panir upor theke ground-e chole jawa (29 Nov 2026)

## Somossha
Player (ba AI manush) gari theke namle `terrain.heightAt` (matir height) dhora hocchilo. Tai gari bridge-er upor ba panir upor thakle manush ekdom niche ground / sea floor-e chole jeto. AI manush der walk code o protibar `terrain.heightAt` diye y boshato, tai ora o bridge theke niche porto.

## Fix
- `src/vehicles/VehicleManager.ts`: notun `standY(v, x, z)`. Gari-r niche ray cast kore solid floor khuje (bridge deck). Na pele `max(terrain, gari-r floor)` (panir upor hole panir surface, tai swimming). `exit()`, `forceExit()`, `enter()` (AI driver ke tene namano) e use kora hoyeche.
- `src/people/Person.ts`: notun field `deckY`.
- `src/people/PeopleManager.ts`: `adopt()` e deck dhorle `deckY` set hoy (`roadHeightAt`, 1.2 m moddhe, 2.5 m probe). `footY()` ar `passableFor()` deck-e thaka manush ke deck-er upor rakhe. Flee, retake, wander/sidewalk walk e use kora. Deck chhere beriye gele ager moto ground-e boshe.

## Test
`npx tsc --noEmit` pass. Running game-e dekha hoyni (headless only).

## Browser-e check korte hobe
1. M8 ring bridge / island bridge-er upor gari thamiye F chaple bridge-er upor-i namte hobe.
2. Panir upor Suprim thamiye F chaple panir surface-e namte hobe (sea floor-e na).
3. Bridge-er upor AI gari-te F chaple AI driver bridge-er upor-i thakbe / hete jabe.

## Sima (jana)
- Bridge jekhane onno rastar upor diye gese, okhane `roadHeightAt` niche-er rasta dhorte pare.
- Footpath (asphalt-er baire) deck-e hatle deck chhere dewa dhora hoy.
- Road na emon deck (mall roof, station platform) e shudhu namar shomoy-er height thake, hete gele ground-e jay.
