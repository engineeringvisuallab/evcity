// POWER LINES, STEP P4a: the substations of the city (PLAN ONLY: no mesh, no cable yet; they come in P4b+). DATA, no three.js.
// Real-world chain: grid substation (132 kV) -> 1 main city substation (132/33 kV) -> 3 distribution substations (33/11 kV) -> 11 kV pole lines beside the roads -> transformers.
// The land inside the city is full (plots, roads, rail, rivers) and the north / north-west is steep, so the substations stand on the free flat land at the FRINGE of the city (about 1.0-1.3 km from the centre).
// Pad 70 x 50 m. `face` = the world direction (degrees, atan2(z, x)) the gate / entrance looks to (towards the nearest road). Chosen and checked by scripts/power-city-check.ts (npm run test:power-city).
export type CitySubId = 'city-main' | 'city-se' | 'city-e' | 'city-sw';
export interface CitySub { id: CitySubId; nameBn: string; kind: 'main' | 'dist'; kvIn: 132 | 33; kvOut: 33 | 11; x: number; z: number; y: number; faceDeg: number; padW: number; padD: number }
export const CITY_SUBS: readonly CitySub[] = [
  { id: 'city-main', nameBn: 'Shohor Main Substation (132/33 kV)', kind: 'main', kvIn: 132, kvOut: 33, x: 432, z: 1231, y: 31.1, faceDeg: 165, padW: 70, padD: 50 },
  { id: 'city-se', nameBn: 'Shohor Distribution Substation SE (33/11 kV)', kind: 'dist', kvIn: 33, kvOut: 11, x: 789, z: 654, y: 30.3, faceDeg: 15, padW: 70, padD: 50 },
  { id: 'city-e', nameBn: 'Shohor Distribution Substation E (33/11 kV)', kind: 'dist', kvIn: 33, kvOut: 11, x: 1160, z: 60, y: 31.9, faceDeg: 345, padW: 70, padD: 50 },
  { id: 'city-sw', nameBn: 'Shohor Distribution Substation SW (33/11 kV)', kind: 'dist', kvIn: 33, kvOut: 11, x: -869, z: 831, y: 14.8, faceDeg: 330, padW: 70, padD: 50 },
];
