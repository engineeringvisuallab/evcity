# Gari water e porle real behaviour (CAR_WATER v1.0)

Agey: normal gari (sedan, jeep, bus...) water e porle lake-bed e chole jeto, kono buoyancy/drag chilo na. Shudhu Suprim er water physics chilo.

Ekhon (shob non-amphibious vehicle):
- Buoyancy (Archimedes): body water sorai, gari kichukkhon bhashe (door sill porjonto pani).
- Water drag (v^2): pani te gari druto thame, samne/pashe duidike.
- Flooding: pani 0.45 m er upore uthle dorja diye dhoke, ~40 sec e gari dube jay.
- Engine drown: pani ~0.6 m hole engine bondho (throttle kaj kore na), toast dekhay. Pani theke uthle ar bhitor shukale abar start.
- Vhasha obosthay gari ulte pore na (righting torque + water damping).

Changed files:
- src/vehicles/Vehicle.ts (carWaterStep + stall)
- src/vehicles/VehicleManager.ts (toast non-amphibious driver er jonno)

Tuning: Vehicle.ts e carWaterStep er bhitor (0.45 sill, 0.6 intake, /40 flood time, 0.12/0.45 air fraction).
