# Save fix: Gold + shikar jhuli + mach dhorar sorjam (2026-12-15)

## Ki thik holo
- **Gold** ager moto save hocchilo na (`GoldConfig.persist` false chilo). Ekhon true: Gold save file-e jay, Continue dile fire ashe.
- **Shikar jhuli (H)**: jinish gulo, koto jorimana, koyta shikar - save hoy.
- **Mach dhorar sorjam**: cip/rod (kena rod shoho), chop (bait) er shonkhya, ice box, basket-er mach (porano hoyar shomoy shoho), record book - save hoy.
- Save hoy: ager moto 20 sec por por + tab bondho/hide korle. New Game-e shob notun (Gold 10000, khali jhuli).

## Ki ekhono save hoy na (bole dao, pore korbo)
- Wanted star, health, gari-r fuel/battery, mach mission-er streak, plant income-er timer.

## File (EVCity folder-e same jaygay replace koro)
- src/economy/Gold.ts
- src/save/SaveStore.ts
- src/hunting/HuntBag.ts
- src/hunting/FishBasket.ts
- src/core/Engine.ts

Tarpor game bondho kore `npm run dev` abar chalao, browser-e Ctrl+F5 dao.
Note: ager save-e Gold chilo na, tai Continue korle Gold 10000 theke shuru hobe. Ekhon theke khelle save hobe.
