/**
 * Nuclear power plant (PWR, ~1000 MW) layout, metres. Local frame: x east, y up, z south, origin = site centre.
 * Zones (later steps fill them): protected area (inner fence) z -95..46 in the middle; reactor island west of the spine,
 * turbine hall east of it, cooling tower north-east. Outside the inner fence, near the gate: admin building, car park, checkpoint.
 * Entrance (gate) on the south side. N-1 = gate; N-2 = site works (roads, admin, car park, checkpoint, inner fence).
 */
import type { Rect } from '../core/Site';

export const SITE: Rect = { minX: -145, maxX: 145, minZ: -100, maxZ: 100 };
export const PAD: Rect = { minX: -150, maxX: 150, minZ: -105, maxZ: 105 };

export const L = {
  gate: { x: 0, z: 101 },
  /** main spine road runs along x = 0 from the gate to the back road */
  spine: { x: 0, zFrom: 101, zTo: -78, w: 8 },
  /** cross road between the outer zone and the protected area */
  cross: { z: 56, x0: -120, x1: 120, w: 7 },
  /** back road behind the power block */
  back: { z: -78, x0: -120, x1: 120, w: 7 },
  /** protected area: inner security fence, the spine passes through a gap at the checkpoint */
  fence: { x0: -125, x1: 125, z0: -92, z1: 44, gap: 12 },
  /** reactor containment (N-3): cylinder wall + dome, cut open towards +x so the inside can be seen */
  reactor: { x: -60, z: -35, r: 22, wallH: 30, domeH: 17 },
  /** turbine hall (N-5), open to the south; shaft runs along x */
  hall: { x: 47, z: -35, w: 66, d: 30, h: 22 },
  shaft: { y: 11 },
  /** natural-draught cooling tower (N-6): basin radius 16, shell base radius 15, height 55 */
  tower: { x: 100, z: -57, r: 15, h: 55, legH: 6 },
  /** spent fuel building south of the containment (N-7), open to the south; pool inside; dry casks on a pad to the west */
  fuel: { x: -60, z: 8, w: 40, d: 22, h: 14 },
  pool: { x: -62, z: 3, w: 18, d: 7.6 },
  casks: { x: -105, z: 8 },
  /** two emergency diesel generator buildings (open to the north, road z 24) */
  edg: [{ x: 26, z: 34 }, { x: 58, z: 34 }],
  /** control building between the spine and the fuel building (N-8), open to the east so the control room can be seen from the road */
  control: { x: -20, z: 6, w: 22, d: 16, h: 8 },
  checkpoint: { x: 0, z: 46 },
  admin: { x: -62, z: 78, w: 30, d: 14, h: 7 },
  carPark: { x: 62, z: 80, w: 48, d: 20 },
} as const;

/** Primary loops (N-4): 4 loops around the vessel. Angle convention = the reactor's nozzle holders: point (rho, ang) -> (x = rho cos ang, z = -rho sin ang) from the containment centre. */
export const LOOP = {
  count: 4,
  /** angle of the hot-leg nozzle of loop 0 (the nozzles built in reactor.ts) */
  a0: Math.PI / 4,
  /** steam generator centre */
  sgRho: 13.5,
  sgOff: 0.3,
  /** cold leg / pump position */
  pumpRho: 8.8,
  pumpOff: 0.66,
  hotY: 9.8,
  coldY: 8.3,
} as const;
/** world (plant-local) position from containment-centred polar coordinates */
export function polar(rho: number, ang: number, y: number): [number, number, number] {
  return [L.reactor.x + rho * Math.cos(ang), y, L.reactor.z - rho * Math.sin(ang)];
}
