# CHANGES: Sedan Step 2 - body ek skin, Jeep er moto (EVCity_Sedan_Skin_v1.0)

Bodlano file: src/vehicles/VehicleModel.ts (Step 1 er crown shoho, ei file e dutoi ache). CRLF ager moto.

## Ki bodlalo
- Notun `sedanSkin(low)`: nose+bonnet, tail+boot = U-ring loft (niche khola, crown), 4 wheel arch shotti kata, majher side wall = ek sheet, driver door opening e shudhu sill, floor, nose/boot niche flat pan, wheelhouse kalo sheet.
- `sedan()`: purono `hollowLoft(...)` call soriye `this.sedanSkin(sedanLow)`. Dark ardho-gol sticker arch muchhe fela.
- Door (shapedDoor), glass, roof, pillar, lamp, bumper, grille kichu bodlay ni.

## Shotti kotha
- Total triangle prai same (34288 -> 34010). Body skin nijei 2382 triangle, halka. Bhari ongsho (ekta 11856 triangle er mesh) onno jaygay, ekhono chinhi ni.
- Game e dekha hoy ni, vehicle test chalano hoy ni. Viewer e dekha hoyeche, tsc ok (VehicleUse er module-nai error baade).
