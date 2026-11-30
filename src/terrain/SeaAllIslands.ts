import type { IslandDef } from './SeaIslands';

/**
 * SEA ALL ISLANDS (HANDOFF_SEA_ALL_BN.md, step S5-3): islands of the NEW sea (x -10000..10000, z -10000..20000, outside the old square + old south sea).
 * Same IslandDef shape as the south sea islands (SeaIslands.ts), but written in FINAL coordinates (no layout scaling) and numbered on from there: Island 14 ... 25.
 * Every island keeps its whole influence (shore + shelf + wobble) at least 750 m away from the old core (old square + old south sea; the 700 m blend zone stays untouched)
 * and away from every other island: scripts/sea-all-islands-test.ts checks that.
 *
 *   Island 14  big hilly island (north)             Island 20  long lens island with a lagoon (west)
 *   Island 15  barrier island chain + lagoon (NE)   Island 21  big hilly island (south)
 *   Island 16  rock stack, five sea stacks (east)   Island 22  mangrove island with creeks (south-west corner)
 *   Island 17  shallow reef ring + 3 coral islets   Island 23  sand spit (south)
 *   Island 18  flat island with a creek (south-east) Island 24  sand chars (south)
 *   Island 19  barrier island chain + lagoon (west) Island 25  small hilly island (north-west)
 */
type Disc = readonly [number, number, number, number];

/** A ring of overlapping shallow discs (a reef ring): the sea floor is raised to `floor` along the circle. */
function reefRing(cx: number, cz: number, R: number, n: number, r: number, floor: number): Disc[] {
  const out: Disc[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push([Math.round(cx + R * Math.cos(a)), Math.round(cz + R * Math.sin(a)), r, floor]);
  }
  return out;
}

export const SEA_ALL_ISLAND_DEFS: ReadonlyArray<IslandDef> = [
  {
    // Island 14: the BIG island of the north: a long ridge of green hills, bays and headlands
    id: 'island14', nameBn: 'দ্বীপ ১৪', nameEn: 'Island 14', kind: 'hilly',
    paths: [[[-4300, -7900, 520], [-3300, -7750, 800], [-2100, -7950, 900], [-900, -7700, 720], [0, -7950, 380]]],
    wobble: 240, peak: 120, beachW: 110, beachH: 1.3, coreW: 650, shelf: 700,
  },
  {
    // Island 15: barrier island chain (north-east): five thin sand bars with wide inlets (about 400-650 m) between them, a shallow lagoon behind
    id: 'island15', nameBn: 'দ্বীপ ১৫', nameEn: 'Island 15', kind: 'dune',
    paths: [
      [[2300, -7700, 110], [3100, -7900, 140]],
      [[4000, -8100, 120], [4800, -8250, 160]],
      [[5700, -8290, 110], [6400, -8220, 150]],
      [[7300, -8050, 90], [7800, -7800, 130]],
      [[8350, -7600, 80], [8700, -7300, 110]],
    ],
    wobble: 55, peak: 6, beachW: 70, beachH: 1.0, coreW: 110, shelf: 520,
    shallows: [[3300, -7300, 900, -1.2], [5700, -7300, 1000, -1.5], [7700, -6900, 800, -1.2]],
  },
  {
    // Island 16: rock stack: five steep sea stacks with cliffs standing in the open sea
    id: 'island16', nameBn: 'দ্বীপ ১৬', nameEn: 'Island 16', kind: 'rock',
    paths: [[[8200, 2500, 90]], [[8420, 2780, 65]], [[8040, 2980, 110]], [[8480, 3240, 55]], [[8260, 2260, 48]]],
    wobble: 25, peak: 42, beachW: 12, beachH: 1.4, coreW: 55, shelf: 260,
  },
  {
    // Island 17: shallow reef: a ring of reef flats (1.4 m under water, boats run aground) round a lagoon, three small coral islets on the ring
    id: 'island17', nameBn: 'দ্বীপ ১৭', nameEn: 'Island 17', kind: 'coral',
    paths: [[[9034, 7576, 70]], [[7047, 7750, 95]], [[7809, 6117, 60]]],
    wobble: 40, peak: 2.4, beachW: 35, beachH: 0.9, coreW: 90, shelf: 400,
    shallows: [...reefRing(8000, 7200, 1100, 16, 340, -1.4), [8000, 7200, 950, -4]],
  },
  {
    // Island 18: a flat green island with a creek (south-east)
    id: 'island18', nameBn: 'দ্বীপ ১৮', nameEn: 'Island 18', kind: 'flat',
    paths: [[[7300, 12000, 420], [8000, 12500, 520], [8600, 13200, 380]]],
    wobble: 120, peak: 10, beachW: 80, beachH: 1.2, coreW: 320, shelf: 520,
    creeks: [[[7500, 12000], [7900, 12400], [8000, 12800]]], creekW: 45,
  },
  {
    // Island 19: barrier island chain (west): five sand bars along a north-south line, lagoon on the east side
    id: 'island19', nameBn: 'দ্বীপ ১৯', nameEn: 'Island 19', kind: 'dune',
    paths: [
      [[-8700, 5300, 110], [-8780, 6200, 140]],
      [[-8900, 7100, 120], [-8950, 7900, 160]],
      [[-9000, 8800, 110], [-8950, 9600, 150]],
      [[-8900, 10400, 90], [-8700, 11000, 130]],
      [[-8550, 11700, 80], [-8350, 12400, 110]],
    ],
    wobble: 55, peak: 6, beachW: 70, beachH: 1.0, coreW: 110, shelf: 520,
    shallows: [[-7950, 6100, 900, -1.2], [-7950, 8800, 1000, -1.5], [-7650, 11600, 800, -1.2]],
  },
  {
    // Island 20: a long lens-shaped island of the west with a lagoon (a lake) inside
    id: 'island20', nameBn: 'দ্বীপ ২০', nameEn: 'Island 20', kind: 'flat',
    paths: [[[-8500, -100, 420], [-8100, 800, 560], [-7800, 1900, 520], [-7900, 2900, 380]]],
    wobble: 130, peak: 9, beachW: 80, beachH: 1.2, coreW: 300, shelf: 520,
    lakes: [[-8000, 1500, 160, -1.6]],
  },
  {
    // Island 21: the BIG island of the south: hills, bays and a long beach
    id: 'island21', nameBn: 'দ্বীপ ২১', nameEn: 'Island 21', kind: 'hilly',
    paths: [[[1800, 17700, 520], [2900, 17500, 800], [4100, 17800, 850], [5300, 17600, 640], [6200, 17900, 350]]],
    wobble: 240, peak: 95, beachW: 110, beachH: 1.3, coreW: 600, shelf: 700,
  },
  {
    // Island 22: a low island of mangrove forest with creeks and a mud flat (south-west corner)
    id: 'island22', nameBn: 'দ্বীপ ২২', nameEn: 'Island 22', kind: 'mangrove',
    paths: [[[-7400, 17400, 600], [-6600, 17700, 700]]],
    wobble: 170, peak: 4.5, beachW: 70, beachH: 0.9, coreW: 330, shelf: 560,
    creeks: [[[-7700, 17200], [-7200, 17500], [-6900, 17800]], [[-6100, 17400], [-6500, 17700]]], creekW: 40,
    shallows: [[-6900, 18500, 450, -0.5]],
  },
  {
    // Island 23: a low spit of sand and scrub (south)
    id: 'island23', nameBn: 'দ্বীপ ২৩', nameEn: 'Island 23', kind: 'dune',
    paths: [[[-3900, 17300, 160], [-3500, 17750, 200], [-3000, 18350, 130]]],
    wobble: 50, peak: 4.5, beachW: 55, beachH: 1.0, coreW: 130, shelf: 400,
  },
  {
    // Island 24: sand chars (sand banks) in the open sea
    id: 'island24', nameBn: 'দ্বীপ ২৪', nameEn: 'Island 24', kind: 'dune',
    paths: [[[-1700, 18600, 120]], [[-1500, 18800, 85]], [[500, 18900, 130], [620, 19050, 80]], [[-800, 16700, 110]]],
    wobble: 40, peak: 2.6, beachW: 40, beachH: 0.9, coreW: 90, shelf: 360,
  },
  {
    // Island 25: a small hilly island (north-west)
    id: 'island25', nameBn: 'দ্বীপ ২৫', nameEn: 'Island 25', kind: 'hilly',
    paths: [[[-8200, -7400, 300], [-7600, -7200, 420], [-6900, -7500, 330]]],
    wobble: 130, peak: 48, beachW: 90, beachH: 1.2, coreW: 380, shelf: 560,
  },
];
