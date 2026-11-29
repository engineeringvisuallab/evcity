/**
 * Offshore oil, gas and wind site - layout, metres. Local frame: x east, y up, z south, origin = the middle of the engineering area
 * 'eng-offshore' (world 1800, 3900), y = 0 is the SEA SURFACE (the site has no ground pad: the sea bed stays as the terrain has it, about -45 m).
 * Area = local x -300..300, z -300..300. The gate (a 90 m wide channel for boats) is on the north edge (z -300) at x 0.
 *
 * The fixed platform (steel jacket, 4 legs) stands in the west half; three wind turbines stand in the east half; the supply vessel lies at the boat landing south of the platform.
 * Platform-local coordinates (px, pz) are measured from the platform centre PL; `at()` turns them into site-local ones.
 */
import type { Rect } from '../core/Site';

export const SITE: Rect = { minX: -295, maxX: 295, minZ: -295, maxZ: 295 };
/** no ground plate on the sea: the pad rectangle is only used for the footprint */
export const PAD: Rect = SITE;

/** platform centre (site-local) */
export const PL = { x: -70, z: 20 } as const;
/** fallback water depth (m) when the build gets no real sea-bed height (preview): measured in the game 41..51 m, 45.2 m at the platform */
export const WATER_DEPTH = 45;

/** deck (top of the main deck slab) height above the sea */
export const DK = 18;
/** jacket: leg centre at the deck (top) and at the sea bed (bottom, batter about 1:10) */
export const JK = { topX: 15, topZ: 12, topY: 16, botX: 21, botZ: 18, legR: 1.2 } as const;
/** deck slab: 40 m (x) by 32 m (z), 1.2 m thick */
export const DECK = { w: 40, d: 32, t: 1.2 } as const;

/** platform-local equipment positions (x, z), see the tour */
export const P = {
  wells: { x: -9.5, z: 0 },
  /** well rows: x in {-12, -8}, z in {-6, 0, 6} */
  wellX: [-12, -8] as const,
  wellZ: [-6, 0, 6] as const,
  derrick: { x: -9.5, z: 0, base: 8, top: 2.4, h: 38, floor: 5 },
  sep1: { x: 6, z: -10, len: 9, r: 1.5 },
  sep2: { x: 5, z: -5.5, len: 5.5, r: 1.0 },
  scrubber: { x: 14, z: -10, r: 1.0, h: 5.5 },
  compressor: { x: 15, z: -3.5, w: 8, d: 4, h: 3 },
  turbines: [{ x: -9, z: 12.2 }, { x: -1, z: 12.2 }],
  lq: { x: 13.5, z: 8.5, w: 13, d: 14, h: 12 },
  helideck: { x: 16, z: 8.5, size: 22, y: DK + 12 + 3.5 },
  crane: { x: -17, z: 13.5 },
  flareKO: { x: -14, z: -12.5 },
  /** both export risers stand outside the north face */
  oilRiser: { x: 6, z: -20.5 },
  gasRiser: { x: 10, z: -20.5 },
  jTube: { x: 23, z: 6 },
  /** stair from the pontoon to the deck south edge */
  stair: { x: 3, w: 2.4, zTop: 16, zBot: 46, yBot: 1.0 },
  pontoon: { x: 6, z: 51, w: 12, d: 10, top: 1.0 },
} as const;

/**
 * supply vessel (centre, site-local), lies along z with the stern (cargo deck) towards the platform, west of the boat-landing pontoon (platform-local (6, 51) = site (-64, 71)).
 * The crane tip (reach about 17 m from the crane at site (-87, 33.5)) swings over its cargo deck (z 40..80).
 */
export const VESSEL = { x: -80, z: 70, len: 60, wid: 14 } as const;

/** wind turbines (site-local) */
export const TURBINES: readonly { x: number; z: number }[] = [
  { x: 150, z: -120 },
  { x: 190, z: 20 },
  { x: 140, z: 160 },
];
export const WT = { hub: 95, tower: { rBase: 2.6, rTop: 1.7 }, blade: 55, monoR: 3.3, platformY: 12, tpTop: 22 } as const;

/** subsea tie-back well (site-local): a satellite well with its own flowline to the platform's oil riser base */
export const SUBSEA_WELL = { x: -150, z: 85 } as const;

/** site-local position from platform-local coordinates */
export const at = (px: number, z: number): [number, number] => [PL.x + px, PL.z + z];
