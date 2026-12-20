# River x2 (20 Dec 2026): jekhane jayga ache sekhane nodi 2.25 gun choura
- Changed: `src/terrain/BigWater.ts` (plan step 3: `want()` + x2 layer), `src/core/Config.ts` (`terrain.bigWater.river.x2`). Notun: `scripts/river-x2-scan.ts`, `scripts/river-x2-ratio.ts`, `scripts/river-road-scan.ts`, `HANDOFF_RIVER.md` section 9.
- Switch: `Config.terrain.bigWater.river.x2.enabled = false` dile ager width.
- Phol: extra nodi pani 0.52 -> 0.86 km2. Road / building / bridge / rail / pad theke 25 m kache pani ashe na, tai kono road / building bodlay nai (`bigwater-test` ALL OK: road 0 of 22587, building 0 of 487; `river-reconnect-test` ALL OK; `tsc --noEmit` ok; 3 ta ghat dry bank + wet water).
- NOT verified: game e dekha.
