# CHANGES: hill tunnel, K = fish, slow-motion height (2026-12-12)

## 1. Hill tunnel: gari dhuke na (fix)
Karon: `Vehicle.ts`-e duita "safety net" chilo: gari jodi hill-er surface (`terrain.heightAt`) theke 2 m-er beshi niche jay, tahole hill-er UPORE teleport hoy.
Tunnel-er bhitore gari to hill-er onek niche thakei, tai dhukar sathe sathe upore uthe jachchilo.
- `src/vehicles/Vehicle.ts`: `VehicleDeps.inTunnel` jog holo; duita safety net-i ekhon tunnel-er bhitore bondho.
- `src/core/Engine.ts`: `inTunnel` ke `world.tunnelHoles.contains` er sathe joda holo (player-er jonno ager moto).
- Camera-o ekoi bhabe hill-er upore uthe jachchilo ("never under the ground"): `src/camera/VehicleCamera.ts` ar `src/camera/OrbitCamera.ts`-e `inTunnel` jog holo, tunnel-er bhitore camera tube-er bhitoreই thake.

## 2. Tunnel-er bhitore gach / ghash hobe na
- `src/roads/Roadside.ts`: `Walker.onBridge()` ekhon tunnel-o dhore (street tree, median tree, hedge, guardrail, verge shrub tunnel-er bhitore ar boshe na).
- NOTUN `src/roads/sealink/TunnelVeg.ts`: tunnel-er mukh / khola cut / patla cover (ground <= tunnel roof + 4 m) er 10 m-er moddhe gach ar ghash bondho. Pahar ontoto motha hole (cover beshi) jongol thake.
- `src/vegetation/TreePlacement.ts` (`nearRoad`) ar `src/vegetation/GrassPlacement.ts` (`blocked`) e ei check jog holo.

## 3. K = shudhu fish catch
K duita kaj korto: fish (ছিপ) ar Agro institute-e teleport. Ekhon K = shudhu fish.
- Agro institute teleport ekhon `[` (BracketLeft) key.
- `src/core/Engine.ts`, `src/ui/SettingsMenu.ts` (help list), `src/input/TouchControls.ts` (touch: 🌾 `[`, notun 🎣 K).

## 4. Slow-motion shot: aktu upore hole
- `src/camera/AirCinematic.ts`: `MIN_HEIGHT` 3 m -> 6 m. Runway ramp-e fast gari ~7 m uthe, tai ramp-e ekhono hobe; chhoto lafe ar hobe na.
  Aro upore chaile `MIN_HEIGHT` barao (ex: 7).

## Check
`npx tsc --noEmit` pass. Game chalie dekhte hobe (ami browser-e chalate pari ni).
