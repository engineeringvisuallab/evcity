# Mach auto-sell fix (2026-12-20)

Somossa: ghat (landing) bazar er radius er bhitore porle ekoi shathe mach vorto ar bikri hoto (choto choto "মাছ বিক্রি +১৩" pop-up).
Fix: je ghat theke mach load hoyeche, sei ghat er 45m er moddhe bikri hobe na (FishTrade.ts, "atOwnLanding").
Test: tsc ok, npm run test:fish ALL PASS. Game e chalie dekhi ni.
