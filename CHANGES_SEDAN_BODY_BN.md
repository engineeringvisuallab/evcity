# CHANGES: Sedan Step 1 - bonnet + boot ek layer, crown (EVCity_Sedan_Body_v1.0)

Bodlano file: src/vehicles/VehicleModel.ts (shudhu eta). CRLF line ending ager moto.

## Ki bodlalo
- `Section` e notun optional `crown`; `sectionAt` ar `smoothSections` e crown interpolate.
- `ring(sec, K, crowned)`: crowned hole top e 3 ta beshi point diye halka arch (majh `crown` metre uchu).
- `loft()`: kono section e `crown > 0` thakle tobei crowned ring. Onno gari (Jeep, Hypercar, Pickup ...) e crown nai, tai shape same.
- `SEDAN_LOWER`: bonnet majh 3 cm, boot majh 2.4 cm crown.
- `sedan()`: purono bonnet panel loft + boot panel loft + boot lid lip box muchhe fela. Bonnet / boot ekhon shell er ek layer skin.

## Shotti kotha
- Age bonnet / boot damage e khule pore jeto, ekhon pore na (shell er part).
- Game e dekha hoy ni, vehicle test (`npx tsx scripts/vehicle-test.ts`) chalano hoy ni. Viewer e dekha hoyeche, `tsc` VehicleModel / Spec / Cockpit e ok.
