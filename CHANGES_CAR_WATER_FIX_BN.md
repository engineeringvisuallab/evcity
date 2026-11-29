# Car water fix (CAR_WATER v1.1): gari pani-te name uporey uthe dure giye pore

Bug: normal gari water-e namle onek speed-e upore uthto ar dure giye porto.
Karon (code porey): v1.0-e buoyancy weight-er 3 gun porjonto hoto (net 2 g upore, gari gobhir thakle), ar drag explicit FORCE chilo (sign(v) diye): high speed-e zero-er opor diye overshoot / chatter kore, energy komar bodole bare.

Fix:
- src/vehicles/CarWater.ts (notun, pure numbers): drag ekhon velocity-change, shudhu speed KOMAY (18 m/s2 limit, kokhono speed-er beshi na, zero par hoy na); buoyancy max 1.8 x weight (net 0.8 g); last guard: pani-te gari horizontal speed barate pare na (+0.4 m/s per step porjonto) ar 2.5 m/s-er beshi fast uthte pare na.
- src/vehicles/Vehicle.ts: carWaterStep ei 3 ta function use kore (waterHs field add).
- scripts/car-water-test.ts: 10..70 m/s, 0.8 / 3 / 30 m pani: kokhono speed bare na, launch hoy na (ALL OK).

NOT checked: real Rapier-e (Rapier ei machine-e nei). Game-e dekhte hobe: sedan / jeep 80-120 km/h-e lake / sea-te dhukiye dao: dhire thamte hobe, bhasbe, uthbe na. Jodi ekhono uthe: Vehicle.ts-e CAR_WATER.maxRise (CarWater.ts) komao ar bolo.
Tuning: CarWater.ts-er CAR_WATER object.
