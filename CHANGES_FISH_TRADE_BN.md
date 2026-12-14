# Mach bohon mission + jele-der bazar (2026-12-13)

## Player mission (tanker er moto, chole thake)
- Gari: pickup (400 kg), truck (1500 kg), jeep 150, auto 120, sedan 80, rickshaw 60 kg.
- Mach er ghat e (sea ba nodi) gari thamaw: 9 second e mach VORBE (panel e bar).
- Arrow dekhay kon bajare (fish market) jete hobe. Bajare thamaw: 6 second e KHALI hobe.
- Pabe: bikri dam (species, bazar rate, ekhoni kotota mach bikri hoyeche ta dhore) + BONUS (bikrir 30% x (1 + 0.1 x tana trip)).
- Tatka mach beshi dam: ice charara mach minute e 3.2% nosto hoy (min 45%). Tai tara-tari jao.
- Ek trip sesh hole next ghat dekhay: mission cholte-i thake. Gari nosto hole mach nosto.
- Harbour er mach harbour er bajare bikri hoy na (onno bajare nite hobe).
- Balance: full pickup trip ~12,500 + bonus ~4,100 (GoldConfig er moto tune korte FishTrade.ts e WHOLESALE).

## Ghat (5 ta)
Fishing Harbour, Fishing Bridge (sea) | Dokkhin nodi, Puran bazar nodi, Gramer nodi (river).

## AI (real manush + gari)
- Prottek ghat e 3 jon jele (rod, float, mach dhore baltite rakhe), je ghat e player ashe tokhon dekha jay.
- Prottek ghat er ekta fish van: ghat e crate vorbe -> road dhore bazar e jay (RouteGuide) -> bikri -> ferot ashe. Chole nijer moto.
- Van ta sudhu dekhar (physics nai, collision nai).

## Kon file
New: src/economy/FishTrade.ts, scripts/fish-trade-test.ts
Changed: src/core/Engine.ts, package.json
Test: npm run test:fish ALL PASS, tsc ok. Game e chalie dekhi ni.
