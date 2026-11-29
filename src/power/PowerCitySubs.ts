// POWER LINES, STEP P4a: the substations of the city (PLAN ONLY: no mesh, no cable yet; they come in P4b+). DATA, no three.js.
// Real-world chain: grid substation (132 kV) -> 1 main city substation (132/33 kV) -> 3 distribution substations (33/11 kV) -> 11 kV pole lines beside the roads -> transformers.
// The land inside the city is full (plots, roads, rail, rivers) and the north / north-west is steep, so the substations stand on the free flat land at the FRINGE of the city (about 1.0-1.3 km from the centre).
// Pad 70 x 50 m. `face` = the world direction (degrees, atan2(z, x)) the gate / entrance looks to (towards the nearest road). Chosen and checked by scripts/power-city-check.ts (npm run test:power-city).
/** The pad frame is the SAME as an engineering site (InfraSite): local x = (cos yaw, -sin yaw), local z = (sin yaw, cos yaw) in world (x, z); the gate / entrance looks along local +z, the pad is padW (local x) by padD (local z).
 *  yaw = 90 deg - faceDeg, so that local +z points to the world direction `faceDeg` (atan2(z, x)). One truth for the router, the no-go area, the checks and (later) the mesh. */
export const citySubYaw = (s: { faceDeg: number }): number => Math.PI / 2 - (s.faceDeg * Math.PI) / 180;
/** world (x, z) -> pad local (x across the gate, z along the gate) */
export function citySubLocal(s: { x: number; z: number; faceDeg: number }, wx: number, wz: number): { x: number; z: number } {
  const y = citySubYaw(s), c = Math.cos(y), sn = Math.sin(y), dx = wx - s.x, dz = wz - s.z;
  return { x: dx * c - dz * sn, z: dx * sn + dz * c };
}
export type CitySubId = 'city-main' | 'city-se' | 'city-e' | 'city-sw';
export interface CitySub { id: CitySubId; nameBn: string; kind: 'main' | 'dist'; kvIn: 132 | 33; kvOut: 33 | 11; x: number; z: number; y: number; faceDeg: number; padW: number; padD: number }
export const CITY_SUBS: readonly CitySub[] = [
  { id: 'city-main', nameBn: 'Shohor Main Substation (132/33 kV)', kind: 'main', kvIn: 132, kvOut: 33, x: 432, z: 1241, y: 31.2, faceDeg: 165, padW: 70, padD: 50 },
  { id: 'city-se', nameBn: 'Shohor Distribution Substation SE (33/11 kV)', kind: 'dist', kvIn: 33, kvOut: 11, x: 799, z: 644, y: 30.3, faceDeg: 75, padW: 70, padD: 50 },
  { id: 'city-e', nameBn: 'Shohor Distribution Substation E (33/11 kV)', kind: 'dist', kvIn: 33, kvOut: 11, x: 1160, z: 40, y: 31.9, faceDeg: 30, padW: 70, padD: 50 },
  { id: 'city-sw', nameBn: 'Shohor Distribution Substation SW (33/11 kV)', kind: 'dist', kvIn: 33, kvOut: 11, x: -869, z: 821, y: 14.8, faceDeg: 330, padW: 70, padD: 50 },
];
