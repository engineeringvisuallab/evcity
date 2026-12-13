// Where the engineering plants (SWTP water treatment, STP sewage treatment) stand in the world, plus the level pad each one needs.
// Pure numbers + one height function (no three.js / DOM), so the terrain generator and its worker can use it safely.
//
// Placement rule (see CHANGES_BN.md): the SWTP takes river water UPSTREAM; the STP releases treated water DOWNSTREAM, 800 m further down the
// same river (the river runs south-west to the sea here). Each site is turned so that its river side faces the river.
const smoothstep = (a: number, b: number, x: number): number => {
  const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
  return t * t * (3 - 2 * t);
};

export interface InfraPlacement {
  id: 'swtp' | 'stp' | 'thermal' | 'grid' | 'mech' | 'dam' | 'chem' | 'auto' | 'renew' | 'vehicle' | 'tech' | 'aircraft' | 'textile' | 'pump' | 'mineload' | 'nuclear' | 'geotech' | 'gas' | 'offshore' | 'campus' | 'waste' | 'transport' | 'structures' | 'steel' | 'aerospace' | 'biomed' | 'fire' | 'rural' | 'quarry' | 'shipyard' | 'salt';
  nameBn: string;
  /** site origin (the local (0,0) of the plant) and yaw: local +x maps to world (cos yaw, -sin yaw) */
  x: number;
  z: number;
  yaw: number;
  /** the level pad in local metres (= the ground plate of the plant) */
  rect: { x0: number; x1: number; z0: number; z1: number };
  /** which local side faces the river */
  riverSide: 'W' | 'E' | 'none';
  /** HUD / minimap colour and the one-letter minimap mark */
  color: string;
  mark: string;
  /** how deep (m) the ground under the pad is dug (the plant's tanks and wells are sunk into it) */
  deep: number;
  /** grading skirt width (m) from the pad back to natural ground, and on the river side (short: the river is close) */
  blend: number;
  riverBlend: number;
  /** floor raised this many metres above the natural ground (flood safety for a plant that stands on the flood plain) */
  lift: number;
  /** the floor takes the height of another level pad (the site stands INSIDE it): 'airport' = the old airport's pad */
  floorFrom?: 'airport';
  /**
   * OPEN-SEA SITE: the floor is this fixed height (0 = sea level) and the terrain is NOT graded (no pad, no skirt, no dug-out ground):
   * the sea bed stays as it is and the structure stands on it (jacket legs, monopiles).
   */
  floorFixed?: number;
  /** extra ground (local metres) that stays free of trees, rocks, grass and animals although it is not on the pad (the site's access drive) */
  keep?: { x0: number; x1: number; z0: number; z1: number }[];
}

const d2r = Math.PI / 180;
export const INFRA_PLACEMENTS: InfraPlacement[] = [
  { id: 'swtp', nameBn: 'Water Treatment Plant (SWTP)', x: -180, z: 1260, yaw: 161.2 * d2r, rect: { x0: -168, x1: 158, z0: -113, z1: 113 }, riverSide: 'W', color: '#0ea5e9', mark: 'W', deep: 10, blend: 30, riverBlend: 22, lift: 2.5 },
  { id: 'stp', nameBn: 'Sewage Treatment Plant (STP)', x: -590, z: 2080, yaw: 45 * d2r, rect: { x0: -153, x1: 153, z0: -103, z1: 103 }, riverSide: 'E', color: '#92400e', mark: 'S', deep: 7.5, blend: 30, riverBlend: 10, lift: 0 },
  // Thermal power plant: stands inside the engineering area 'eng-thermal-power' (x 700..1150, z -3150..-2850), no river needed.
  // Pad 348 x 224 m: clear of the pond in the area's south-west corner and of the public road just east of it; entrance on the south side (local +z).
  { id: 'thermal', nameBn: 'Thermal Power Plant', x: 925, z: -3010, yaw: 0, rect: { x0: -165, x1: 183, z0: -112, z1: 112 }, riverSide: 'none', color: '#f59e0b', mark: 'T', deep: 3, blend: 28, riverBlend: 28, lift: 0 },
  // 132/33 kV grid substation: inside the engineering area 'eng-grid' (x 150..600, z 2100..2450). A main road cuts that area at z~2350
  // and another runs along its west side, so the pad stays in the north part; entrance on the north side (local -z).
  { id: 'grid', nameBn: 'Grid Substation', x: 388, z: 2214, yaw: 0, rect: { x0: -180, x1: 180, z0: -92, z1: 80 }, riverSide: 'none', color: '#eab308', mark: 'G', deep: 2, blend: 26, riverBlend: 26, lift: 0 },
  // Mechanical works: inside the engineering area 'eng-mech-works' (x 1450..2050, z 200..650). A public road runs N-S through the east part of the
  // area (x ~1950) and hills rise in the south, so the pad sits in the flat north-west part; the plant's gate faces the road (east side).
  { id: 'mech', nameBn: 'Mechanical Works', x: 1690, z: 332, yaw: 0, rect: { x0: -205, x1: 175, z0: -107, z1: 100 }, riverSide: 'none', color: '#8b5cf6', mark: 'M', deep: 1.5, blend: 26, riverBlend: 26, lift: 0 },
  // Dam & hydropower station: stands inside the engineering area 'eng-dam' (x 3150..3750, z 350..850), on dry ground south of its natural lake.
  // Pad 300 x 210 m (centre 3450, 724). The reservoir (rock-walled) is on the north side (local -z), the river and the entrance (south edge) on the +z side.
  // The ground there is rough, so the grading skirt is long (60 m) to blend the cut and fill back into the hills.
  { id: 'dam', nameBn: 'Dam & Hydropower Station', x: 3450, z: 724, yaw: 0, rect: { x0: -150, x1: 150, z0: -105, z1: 105 }, riverSide: 'none', color: '#38bdf8', mark: 'D', deep: 7, blend: 60, riverBlend: 60, lift: 0 },
  // Chemical process plant: inside the engineering area 'eng-chemical' (x 2100..2700, z 2050..2450). Main roads cut that area in several places, so the pad sits in the
  // free, flat middle-east part (>= 12 m from every main road, ~3 m of relief); the gate faces south towards the nearest road.
  { id: 'chem', nameBn: 'Chemical Process Plant', x: 2539, z: 2242, yaw: 0, rect: { x0: -133, x1: 133, z0: -75, z1: 75 }, riverSide: 'none', color: '#ff9100', mark: 'C', deep: 1.5, blend: 24, riverBlend: 24, lift: 0 },
  // Automation & robotics plant: inside the engineering area 'eng-automation' (x 2200..2800, z 550..1000). Two public roads run N-S through the east part of
  // that area (x ~2670) and hills rise in the north-west and centre-south, so the pad sits in the flat north-centre part; the gate faces the road (east).
  { id: 'auto', nameBn: 'Automation & Robotics Plant', x: 2425, z: 690, yaw: 0, rect: { x0: -195, x1: 185, z0: -95, z1: 80 }, riverSide: 'none', color: '#06b6d4', mark: 'A', deep: 1.5, blend: 26, riverBlend: 26, lift: 0 },
  // Renewable energy park: inside the engineering area 'eng-renewable' (x -2750..-2250, z -2900..-2550). Free, flat ground (1.7 m of relief, >= 15 m from every road); the gate faces south
  // towards the nearest road (S12, at the south-west corner).
  { id: 'renew', nameBn: 'Renewable Energy Park', x: -2438, z: -2781, yaw: 0, rect: { x0: -158, x1: 158, z0: -93, z1: 93 }, riverSide: 'none', color: '#76ff03', mark: 'R', deep: 1.5, blend: 24, riverBlend: 24, lift: 0 },
  // EV vehicle factory: inside the NEW engineering area 'eng-vehicle' (x -500..100, z 2400..2750): flat dry ground, no public road crosses it (the fence has no gaps),
  // ~1.7 m of relief under the pad. Pad 380 x 300 m, entrance on the south side (local +z).
  { id: 'vehicle', nameBn: 'EVC Vehicle Factory', x: -129, z: 2571, yaw: 0, rect: { x0: -190, x1: 190, z0: -150, z1: 150 }, riverSide: 'none', color: '#b388ff', mark: 'V', deep: 3, blend: 35, riverBlend: 35, lift: 0 },
  // Computer science & electronics park: inside the engineering area 'eng-tech-park' (x 450..1050, z -1350..-900). Flat, dry ground in the north part; small hills in the west and
  // south-east. Gate on the west side (towards the city). Minimap mark is 'E' (the letter 'C' is already used by the chemical plant).
  { id: 'tech', nameBn: 'Computer Science & Electronics Park', x: 775, z: -1228, yaw: 0, rect: { x0: -175, x1: 175, z0: -100, z1: 100 }, riverSide: 'none', color: '#a855f7', mark: 'E', deep: 1.5, blend: 26, riverBlend: 26, lift: 0 },
  // Aircraft factory: INSIDE the grounds of the old airport (east of its apron, south side of the runway), on the airport's own flat pad: its floor is the airport floor.
  // Local +x = east, the assembly hall runs along the north side, the rollout door is in the west wall towards the apron.
  { id: 'aircraft', nameBn: 'Aircraft Factory', x: 3000, z: -3740, yaw: 0, rect: { x0: -190, x1: 190, z0: -112, z1: 112 }, riverSide: 'none', color: '#38bdf8', mark: 'A', deep: 0, blend: 24, riverBlend: 24, lift: 0, floorFrom: 'airport' },
  // Textile & garments factory: inside the engineering area 'eng-textile' (x 550..1000, z -2600..-2250), centred in the area (>= 70 m from every edge); the gate faces south
  // towards the area's south entrance gate (ENGINEERING_GATES).
  // Step 2: the Main Station pump station stands on MAIN_STATION_LOT; pad 50 x 36 m. 2026-11-21 (user): moved from (36.5, -253.37) to (97, -63), turned so local +z (the entrance) faces the nearest road SH-6+15
  { id: 'pump', nameBn: 'Main Station Pump Station', x: 97, z: -63, yaw: -0.6435, rect: { x0: -25, x1: 25, z0: -18, z1: 18 }, riverSide: 'none', color: '#38bdf8', mark: 'P', deep: 4.2, blend: 5, riverBlend: 5, lift: 0 },
  // Step 2: the mine load terminal stands INSIDE the mining area (eng-mining, x -3600..-3000) near its east gate: a level pad on the hill (56 x 40 m)
  { id: 'mineload', nameBn: 'Mine Fuel Load Terminal', x: -3050, z: -550, yaw: 0, rect: { x0: -28, x1: 28, z0: -20, z1: 20 }, riverSide: 'none', color: '#a16207', mark: 'M', deep: 0.6, blend: 20, riverBlend: 20, lift: 0 },
  // Nuclear power plant (PWR): inside the engineering area 'eng-nuclear' (x 2950..3550, z 2200..2700). The area is a hillside (about 14 m of relief under a 300 x 210 m pad), so the pad is cut and filled
  // and the grading skirt is long (55 m), like the dam. No public road crosses the area; the gate faces south (local +z) and the reactor will stand in the middle, away from the gate.
  { id: 'nuclear', nameBn: 'Nuclear Power Plant (PWR)', x: 3280, z: 2510, yaw: 0, rect: { x0: -150, x1: 150, z0: -105, z1: 105 }, riverSide: 'none', color: '#84cc16', mark: 'N', deep: 3, blend: 55, riverBlend: 55, lift: 0 },
  // Geotechnical site: inside the engineering area 'eng-geotech' (x -4400..-3800, z -1550..-1050), which is a STEEP hill (floor about 135 m, natural slope 0.3-0.5). Position chosen by a terrain scan
  // (scripts/geotech-find-pad.ts): the least cut and fill for a 240 x 170 m pad (about 38 m from the median floor) with a 110 m grading skirt, which still fits inside the fence. Entrance faces east.
  { id: 'geotech', nameBn: 'Geotechnical Engineering Site', x: -4160, z: -1350, yaw: 0, rect: { x0: -120, x1: 120, z0: -85, z1: 85 }, riverSide: 'none', color: '#a1887f', mark: 'B', deep: 1.5, blend: 110, riverBlend: 110, lift: 0 },
  // Natural gas field (GAS-1, 2026-11-28): inside the engineering area 'eng-gasfield' (x -3650..-3150, z 2200..2650). The west part of the area is flat (24.3 m, the level of the
  // South-West Farm) and the ground rises to the east (up to 46 m in the north-east corner): the pad (300 x 330 m, centre (-3462, 2425)) sits on the flat west part, so the
  // cut is only on its east edge (max ~14 m, ~186,000 m3) and the fill is under 500 m3. lift -3.573: the median NATURAL ground under the pad is 27.89 m, but the South-West Farm part of it is already levelled to 24.32 m (farmPads), so the floor is set to the farm level (24.32 m). Entrance on the south side (local +z) towards the south gate and the collector road R2-8.1.
  { id: 'gas', nameBn: 'Natural Gas Field', x: -3462, z: 2425, yaw: 0, rect: { x0: -150, x1: 150, z0: -165, z1: 165 }, riverSide: 'none', color: '#6d4c41', mark: 'N', deep: 1.5, blend: 30, riverBlend: 30, lift: -3.573 },
  // Offshore oil, gas and wind site: inside the open-sea engineering area 'eng-offshore' (x 1500..2100, z 3600..4200), about 45 m of water over an almost flat sea bed (measured, 41..51 m).
  // NO pad: floorFixed 0 = the site's origin is the sea surface and the terrain is left alone. rect = the whole area (so the HUD / keep-out cover it). Gate (for boats) on the north edge.
  { id: 'offshore', nameBn: 'Offshore Oil, Gas & Wind Platform', x: 1800, z: 3900, yaw: 0, rect: { x0: -295, x1: 295, z0: -295, z1: 295 }, riverSide: 'none', color: '#ff7043', mark: 'O', deep: 0, blend: 0, riverBlend: 0, lift: 0, floorFixed: 0 },
  // Engineering Institute (campus): inside the engineering area 'eng-campus' (x -2200..-1775, z -3450..-3000). Pad 280 x 180 m, OK'd by the user 2026-11-28 (C0, scripts/campus-site-check.ts):
  // 62 m clear of the 6-lane road R6-7, dry, 6 m natural relief; the gate faces south.
  { id: 'campus', nameBn: 'Engineering Institute', x: -1930, z: -3190, yaw: 0, rect: { x0: -140, x1: 140, z0: -90, z1: 90 }, riverSide: 'none', color: '#00e5ff', mark: 'I', deep: 1.5, blend: 35, riverBlend: 35, lift: 0, keep: [{ x0: -102, x1: -78, z0: 88, z1: 188 }] }, // keep = the access drive (campus/parts/drive.ts)
  // Waste Management Complex: inside the engineering area 'eng-waste' (x 0..400, z -2900..-2600). Pad 320 x 210 m (W0, scripts/campus-site-check.ts AREA=eng-waste):
  // flat (relief 1.2 m), 39 m clear of the 6-lane road R6-13 on its south side; the gate faces south.
  { id: 'waste', nameBn: 'Waste Management Complex', x: 210, z: -2735, yaw: 0, rect: { x0: -160, x1: 160, z0: -105, z1: 105 }, riverSide: 'none', color: '#84cc16', mark: 'B', deep: 1.5, blend: 35, riverBlend: 35, lift: 0, keep: [{ x0: -36, x1: 18, z0: 104, z1: 166 }] }, // keep = the access drive to the end of R6-13 (waste/parts/drive.ts, W4)
  { id: 'textile', nameBn: 'Textile & Garments Factory', x: 775, z: -2425, yaw: 0, rect: { x0: -155, x1: 155, z0: -105, z1: 105 }, riverSide: 'none', color: '#ec4899', mark: 'F', deep: 1.5, blend: 26, riverBlend: 26, lift: 0 },
  // Highway & Traffic Engineering Centre (2026-12-08): inside 'eng-transport' (x 2250..2850, z 1550..2000), pad 300 x 200 (scripts/dev/site-scan.ts: relief ~6 m, roads > 150 m away).
  // Gate on the south edge at local x 120; access drive to the north end of R4-22 (world 2836, 2100).
  { id: 'transport', nameBn: 'Highway & Traffic Engineering Centre', x: 2680, z: 1880, yaw: 0, rect: { x0: -150, x1: 150, z0: -100, z1: 100 }, riverSide: 'none', color: '#f97316', mark: 'H', deep: 1.5, blend: 35, riverBlend: 35, lift: 0, keep: [{ x0: 108, x1: 170, z0: 98, z1: 222 }] },
  // Structural Engineering & Bridge Yard (2026-12-08): inside 'eng-structures' (x 1150..1650, z -1050..-650), pad 300 x 200 (relief 12.8 m: cut + fill). Gate south at local x -40, drive to R2-17.
  { id: 'structures', nameBn: 'Structural Engineering & Bridge Yard', x: 1465, z: -775, yaw: 0, rect: { x0: -150, x1: 150, z0: -100, z1: 100 }, riverSide: 'none', color: '#64748b', mark: 'S', deep: 1.5, blend: 45, riverBlend: 45, lift: 0, keep: [{ x0: -50, x1: -28, z0: 98, z1: 192 }] },
  // Steel & Cement Works (2026-12-08): inside 'eng-steel' (x 800..1400, z -3900..-3450) WEST of the M8 motorway, pad 260 x 180 (relief 13.5 m). West gate (local -130, 63), drive to the end of C-8.
  { id: 'steel', nameBn: 'Steel & Cement Works', x: 945, z: -3555, yaw: 0, rect: { x0: -130, x1: 130, z0: -90, z1: 90 }, riverSide: 'none', color: '#ef4444', mark: 'F', deep: 1.5, blend: 40, riverBlend: 40, lift: 0, keep: [{ x0: -186, x1: -128, z0: 55, z1: 84 }] },
  // Aerospace Engineering Centre (2026-12-08): 'eng-aerospace' (x 1500..1950, z -3050..-2750), pad 300 x 200, gate south at local x 50, drive to R2-12.
  { id: 'aerospace', nameBn: 'Aerospace Engineering Centre', x: 1675, z: -2865, yaw: 0, rect: { x0: -150, x1: 150, z0: -100, z1: 100 }, riverSide: 'none', color: '#38bdf8', mark: 'K', deep: 1.5, blend: 40, riverBlend: 40, lift: 0, keep: [{ x0: 40, x1: 66, z0: 98, z1: 201 }] },
  // Biomedical Engineering Centre (2026-12-08): 'eng-biomed' (x -1550..-1150, z 300..650), pad 300 x 200 (relief ~26 m: cut + fill), gate NORTH, drive to J1-W.
  { id: 'biomed', nameBn: 'Biomedical Engineering Centre', x: -1355, z: 420, yaw: 0, rect: { x0: -150, x1: 150, z0: -100, z1: 100 }, riverSide: 'none', color: '#f472b6', mark: '+', deep: 1.5, blend: 50, riverBlend: 50, lift: 0, keep: [{ x0: -14, x1: 10, z0: -232, z1: -98 }] },
  // Fire Safety & Disaster Training Ground (2026-12-08): 'eng-fire-safety' (x -100..300, z -2000..-1650), pad 140 x 200, gate EAST at local z -25, drive to R6-12.
  { id: 'fire', nameBn: 'Fire Safety & Disaster Training Ground', x: -15, z: -1765, yaw: 0, rect: { x0: -70, x1: 70, z0: -100, z1: 100 }, riverSide: 'none', color: '#dc2626', mark: 'Y', deep: 1.5, blend: 45, riverBlend: 45, lift: 0, keep: [{ x0: 68, x1: 158, z0: -35, z1: -15 }] },
  // Rural Engineering Village (2026-12-08): 'eng-rural' (x -3000..-2700, z -1350..-1100), pad 260 x 180, gate EAST at local z 60, drive to the end of R6-15.
  { id: 'rural', nameBn: 'Rural Engineering Village', x: -2845, z: -1205, yaw: 0, rect: { x0: -130, x1: 130, z0: -90, z1: 90 }, riverSide: 'none', color: '#a3e635', mark: 'U', deep: 1.0, blend: 40, riverBlend: 40, lift: 0, keep: [{ x0: 128, x1: 230, z0: 50, z1: 112 }] },
  // Open-pit stone quarry (2026-12-08): 'eng-mining' (x -3600..-3000, z -650..-150), WEST of the Mine Fuel Load Terminal. Pad 220 x 180 CUT into the hillside: ground 34..105 m,
  // median 65.7, lift -38 -> floor ~27.7 m, so the graded skirt (blend 110) is the quarry face on the west. East gate at local z -70 = world z -550 (the area gate and MINE_LOAD).
  { id: 'quarry', nameBn: 'Open-Pit Stone Quarry', x: -3230, z: -480, yaw: 0, rect: { x0: -110, x1: 110, z0: -90, z1: 90 }, riverSide: 'none', color: '#a8a29e', mark: 'Q', deep: 1.0, blend: 110, riverBlend: 110, lift: -38, keep: [{ x0: 108, x1: 152, z0: -80, z1: -60 }] },
  // Shipyard (2026-12-08): 'eng-shipyard' (x 300..800, z 2850..3200) on the coast. Pad 280 x 180 (ground 3.8..20.9, median 11.6, lift -7.6 -> floor ~4 m above the sea),
  // dug 9.5 m for the graving dock pit; slipway + jetty run south down the beach into the sea. North gate at local x 70, drive to the R6-2/3/4 junction.
  { id: 'shipyard', nameBn: 'Shipyard', x: 530, z: 2975, yaw: 0, rect: { x0: -140, x1: 140, z0: -90, z1: 90 }, riverSide: 'none', color: '#0ea5e9', mark: 'Z', deep: 9.5, blend: 40, riverBlend: 40, lift: -7.6, keep: [{ x0: 36, x1: 82, z0: -384, z1: -88 }, { x0: 60, x1: 160, z0: 88, z1: 200 }] },
  // Solar salt works (2026-12-13): 'eng-salt' on the south-west coastal plateau (the flat coast is the sea airport; roads, port and farms fill the rest). Pad 440 x 280 m, centre (-1760, 2500),
  // clear of every road by 40 m, ground 21..37 m (graded). The sea is ~320 m south of the pad: a shore pump station and a pressure main (keep strip) lift sea water up the slope. Gate on the north side at local x 70 = world x -1690.
  { id: 'salt', nameBn: 'Solar Salt Works', x: -1760, z: 2500, yaw: 0, rect: { x0: -220, x1: 220, z0: -140, z1: 140 }, riverSide: 'none', color: '#e0f2fe', mark: 'L', deep: 1.5, blend: 60, riverBlend: 60, lift: -8, keep: [{ x0: -204, x1: -176, z0: 140, z1: 480 }, { x0: 60, x1: 80, z0: -215, z1: -140 }] },
];

/** Floor is cut slightly BELOW the plate so the plate never z-fights with the ground. */
export const INFRA_PAD_SINK = 0.03;
/** The ground under the outer INSET metres of the pad stays level (no moat next to the plate edge); then it drops over EDGE_DROP metres. */
const INSET = 3;
const EDGE_DROP = 2.5;

export class InfraSite {
  readonly id: InfraPlacement['id'];
  readonly nameBn: string;
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly rect: InfraPlacement['rect'];
  readonly deep: number;
  readonly lift: number;
  readonly floorFrom: InfraPlacement['floorFrom'];
  readonly floorFixed: number | undefined;
  private readonly keep: NonNullable<InfraPlacement['keep']>;
  readonly riverSide: InfraPlacement['riverSide'];
  readonly color: string;
  readonly mark: string;
  /** Floor height (m). Set once from the natural ground (see TerrainGenerator). */
  floorY = 0;
  private readonly c: number;
  private readonly s: number;
  private readonly side: number;
  private readonly blend: number;
  private readonly riverBlend: number;

  constructor(p: InfraPlacement) {
    this.id = p.id;
    this.nameBn = p.nameBn;
    this.x = p.x;
    this.z = p.z;
    this.yaw = p.yaw;
    this.rect = p.rect;
    this.deep = p.deep;
    this.lift = p.lift;
    this.floorFrom = p.floorFrom;
    this.floorFixed = p.floorFixed;
    this.keep = p.keep ?? [];
    if (p.floorFixed !== undefined) this.floorY = p.floorFixed;
    this.riverSide = p.riverSide;
    this.color = p.color;
    this.mark = p.mark;
    this.c = Math.cos(p.yaw);
    this.s = Math.sin(p.yaw);
    this.side = p.riverSide === 'W' ? -1 : p.riverSide === 'E' ? 1 : 0;
    this.blend = p.blend;
    this.riverBlend = p.riverBlend;
  }

  /** World (x, z) -> the plant's local (x, z). */
  toLocal(wx: number, wz: number, out: { x: number; z: number }): void {
    const dx = wx - this.x;
    const dz = wz - this.z;
    out.x = dx * this.c - dz * this.s;
    out.z = dx * this.s + dz * this.c;
  }
  /** The plant's local (x, z) -> world. */
  toWorld(lx: number, lz: number, out: { x: number; z: number }): void {
    out.x = this.x + lx * this.c + lz * this.s;
    out.z = this.z - lx * this.s + lz * this.c;
  }

  private readonly t = { x: 0, z: 0 };

  /** Signed distance to the pad rectangle (negative inside) and how far past the river-side edge the point is (0 if not). */
  private dist(x: number, z: number): { s: number; river: number } {
    this.toLocal(x, z, this.t);
    const R = this.rect;
    const ex = Math.max(R.x0 - this.t.x, this.t.x - R.x1);
    const ez = Math.max(R.z0 - this.t.z, this.t.z - R.z1);
    const s = ex > 0 || ez > 0 ? Math.hypot(Math.max(ex, 0), Math.max(ez, 0)) : Math.max(ex, ez);
    const past = this.side === 0 ? 0 : this.side < 0 ? R.x0 - this.t.x : this.t.x - R.x1;
    return { s, river: Math.max(past, 0) };
  }

  private skirt(river: number): number {
    return this.blend + (this.riverBlend - this.blend) * smoothstep(0, 10, river);
  }

  /** True if (x, z) is on the pad (+ margin): no trees, rocks or grass here. */
  contains(x: number, z: number, margin = 0): boolean {
    if (this.dist(x, z).s <= margin + 6) return true;
    for (const k of this.keep) if (this.t.x > k.x0 - margin && this.t.x < k.x1 + margin && this.t.z > k.z0 - margin && this.t.z < k.z1 + margin) return true;
    return false;
  }

  /** Inside the plant's fence line (+ margin). */
  inside(x: number, z: number, margin = 0): boolean {
    return this.dist(x, z).s <= margin;
  }

  /** Cheap pre-check: is (x, z) on the pad or its grading skirt? */
  near(x: number, z: number): boolean {
    if (this.floorFixed !== undefined) return false; // open-sea site: the terrain is never graded here
    const { s, river } = this.dist(x, z);
    return s < this.skirt(river);
  }

  /** The new ground height for natural ground height `h` at (x, z). `k` (0..1) weakens the grading skirt where a road is. */
  height(x: number, z: number, h: number, k = 1): number {
    if (this.floorFixed !== undefined) return h; // open-sea site: the sea bed is left as it is
    const { s, river } = this.dist(x, z);
    const top = this.floorY - INFRA_PAD_SINK;
    if (s <= 0) return top - this.deep * smoothstep(0, EDGE_DROP, Math.max(0, -s - INSET)); // under the pad: dug out, the plate covers it
    const b = this.skirt(river);
    if (s >= b) return h;
    const t = (1 - smoothstep(0, b, s)) * k;
    return h + (top - h) * t;
  }
}

/** Local streets (LocalRoads) may not be planned near a plant. Main roads are never touched. */
export function infraKeepout(x: number, z: number): boolean {
  for (const p of INFRA_PLACEMENTS) {
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    const dx = x - p.x;
    const dz = z - p.z;
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    if (lx > p.rect.x0 - 40 && lx < p.rect.x1 + 40 && lz > p.rect.z0 - 40 && lz < p.rect.z1 + 40) return true;
  }
  return false;
}
