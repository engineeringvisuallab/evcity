import { INFRA_PLACEMENTS } from '../engineering/InfraSites';
import { ENGINEERING_AREAS } from '../city/EngineeringZones';
import { ROAD_STATION_SITES } from '../parking/RoadStationSites';
import { MALL_BUILDING } from '../mall/MallSite';
import { STATIONS } from '../rail/RailPlan';

/**
 * EV CITY: where the spoken-English talks happen. Read from the game's own lists EVERY time the module starts,
 * so an engineering site / area added to INFRA_PLACEMENTS or ENGINEERING_AREAS later gets its site-visit talk with no change here.
 *  kind 'site'  = engineering site: the talk starts by itself ("Assalamualaikum! Welcome to <name>.")
 *  kind 'place' = everyday place (mall, fuel station, railway station): a chip suggests the matching dialogues.
 */
export interface EnglishSite {
  id: string;
  name: string;
  kind: 'site' | 'place';
  x: number;
  z: number;
  /** zone: an axis-aligned rectangle (world m) ... */
  rect?: { x0: number; x1: number; z0: number; z1: number };
  /** ... or a circle of this radius round (x, z) (default 120 m) */
  r?: number;
  /** words that pick the dialogues (site: "dam", "bridge", "nuclear" ...; place: "hospital", "mall", "fuel" ...) */
  tags?: readonly string[];
}

/** English names of the engineering areas (an area that is not listed gets a name made from its id). */
const AREA_EN: Record<string, string> = {
  'eng-campus': 'the Engineering Institute',
  'eng-structures': 'the Structural Engineering Site',
  'eng-geotech': 'the Geotechnical Engineering Site',
  'eng-transport': 'the Transportation Engineering Site',
  'eng-dam': 'the Dam and Hydropower Station',
  'eng-waste': 'the Waste Management Complex',
  'eng-mech-works': 'the Mechanical Works',
  'eng-vehicle': 'the EVC Vehicle Factory',
  'eng-automation': 'the Automation and Robotics Plant',
  'eng-steel': 'the Steel and Cement Works',
  'eng-textile': 'the Textile and Garments Factory',
  'eng-chemical': 'the Chemical Process Plant',
  'eng-gasfield': 'the Natural Gas Field',
  'eng-mining': 'the Mining Site',
  'eng-offshore': 'the Offshore Oil, Gas and Wind Platform',
  'eng-shipyard': 'the Shipyard',
  'eng-salt': 'the Solar Salt Works',
  'eng-aerospace': 'the Aerospace Engineering Site',
  'eng-thermal-power': 'the Thermal Power Plant',
  'eng-grid': 'the Grid Substation',
  'eng-renewable': 'the Renewable Energy Park',
  'eng-nuclear': 'the Nuclear Power Plant',
  'eng-tech-park': 'the Computer Science and Electronics Park',
  'eng-biomed': 'the Biomedical Engineering Centre',
  'eng-fire-safety': 'the Fire Safety Training Centre',
  'eng-rural': 'the Rural Engineering Site',
};
const nameFromId = (id: string): string =>
  'the ' + id.replace(/^eng-/, '').split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') + ' Site';
/** "Water Treatment Plant (SWTP)" -> "the Water Treatment Plant" */
const plantName = (s: string): string => 'the ' + s.replace(/\s*\(.*?\)\s*/g, ' ').trim();

export function gameSites(): EnglishSite[] {
  const out: EnglishSite[] = [];
  // 1. the engineering plants (rotated pads): world bounding box of the pad + 25 m
  const plants = INFRA_PLACEMENTS.map((p) => {
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const lx of [p.rect.x0, p.rect.x1]) for (const lz of [p.rect.z0, p.rect.z1]) {
      const wx = p.x + lx * c + lz * s, wz = p.z - lx * s + lz * c;
      x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); z0 = Math.min(z0, wz); z1 = Math.max(z1, wz);
    }
    const m = 25;
    return { p, rect: { x0: x0 - m, x1: x1 + m, z0: z0 - m, z1: z1 + m } };
  });
  const used = new Set<string>();
  // 2. the fenced engineering areas; an area that holds a plant takes the plant's name (one talk, not two)
  for (const a of ENGINEERING_AREAS) {
    const inside = plants.filter(({ p }) => p.x >= a.x0 && p.x < a.x1 && p.z >= a.z0 && p.z < a.z1);
    inside.forEach(({ p }) => used.add(p.id));
    const name = AREA_EN[a.id] ?? (inside.length === 1 ? plantName(inside[0].p.nameBn) : nameFromId(a.id));
    out.push({
      id: a.id, name, kind: 'site', x: (a.x0 + a.x1) / 2, z: (a.z0 + a.z1) / 2,
      rect: { x0: a.x0, x1: a.x1, z0: a.z0, z1: a.z1 },
      tags: [a.id.replace(/^eng-/, ''), a.group, ...a.branches, ...inside.map(({ p }) => p.id)],
    });
  }
  for (const { p, rect } of plants) {
    if (used.has(p.id)) continue;
    out.push({ id: `infra-${p.id}`, name: plantName(p.nameBn), kind: 'site', x: p.x, z: p.z, rect, tags: [p.id] });
  }
  // 3. everyday places
  let mx = 0, mz = 0;
  for (const [x, z] of MALL_BUILDING) { mx += x; mz += z; }
  if (MALL_BUILDING.length) out.push({ id: 'place-mall', name: 'City Mall', kind: 'place', x: mx / MALL_BUILDING.length, z: mz / MALL_BUILDING.length, r: 260, tags: ['mall', 'shopping', 'lift', 'food'] });
  for (const s of ROAD_STATION_SITES) {
    const fuel = s.kind === 'fuel';
    out.push({ id: `place-${s.id}`, name: fuel ? 'Fuel station' : 'EV charge point', kind: 'place', x: s.x, z: s.z, r: fuel ? 35 : 15, tags: fuel ? ['fuel', 'car'] : ['ev', 'fuel'] });
  }
  for (const st of STATIONS) {
    if (st.kind === 'freight') continue;
    out.push({ id: `place-rail-${st.id}`, name: 'Railway station', kind: 'place', x: st.x, z: st.z, r: Math.min(st.radius, 150), tags: ['train', 'station'] });
  }
  return out;
}
