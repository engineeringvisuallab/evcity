# Step 4: Real rail station (Bogura station kit)

- **Foot overbridge (FOB)** on every passenger/mixed platform pair (17 in total), defined in `src/rail/StationAccess.ts` (`FOB`, `stationFobs`):
  - Each platform has a stair that climbs along the platform: 40 risers, a middle landing, width 1.9 m, with side walls.
  - The deck crosses both tracks at level + 7.6 m, above the 25 kV contact wire.
  - It has glass-panel walls and a roof.
  - Treads, landings, deck and walls are SOLID (RailPhysics colliders); the same box list feeds the mesh (RailMesh).
  - There are no benches, bins or lamps in the FOB bay.
- **Station roofs** in `src/rail/StationArchitecture.ts`, from the Bogura protokit designs:
  - glass barrel vault on white steel ribs: central, airport, sw-newtown;
  - wave roof on tree columns: south-interchange, nw-town;
  - red butterfly (V) roof: port, east-works.
  - They replace the old flat canopy slab. The lighting gantries and boards stay.
- **Booking hall** at ground stations (port, east-works, sw-newtown): red brick, arched windows, porch and clock tower. It is built only where the ground is free (no road, no other line).
- Existing outer stairs (StationAccess), train ride, people and signs are unchanged. The failure counts of rail-mesh, station-ride and people-rail are the same before and after the change.
- Dev preview: `site-viewer.html?id=mod:preview/StationPreview.ts%23station&st=port&a=0&q=-25&gy=-400`
