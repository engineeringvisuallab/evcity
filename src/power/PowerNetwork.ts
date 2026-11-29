// POWER LINES, STEP P1: which engineering site is connected to which (pure numbers, NO three.js), the two tower classes and the sag formula.
// Network (user, 27 Nov): the power plants (thermal, dam hydropower, renewable park) feed the GRID SUBSTATION with 230 kV lines; the grid substation feeds every other engineering site
// with 132 kV lines. Real-world: a new 132 kV line may start at the nearest tower of an existing 132 kV line (a tee-off) instead of always going back to the grid substation.
import { INFRA_PLACEMENTS, type InfraPlacement } from '../engineering/InfraSites';
import { CITY_SUBS, citySubYaw, type CitySubId } from './PowerCitySubs';

export type SiteId = InfraPlacement['id'];
/** a line may end at an engineering site or at a city substation (STEP P4b) */
export type EndId = SiteId | CitySubId;
export const GENERATORS: readonly SiteId[] = ['thermal', 'dam', 'renew'];
export const HUB: SiteId = 'grid';
export const CONSUMERS: readonly SiteId[] = ['swtp', 'stp', 'mech', 'chem', 'auto', 'vehicle', 'tech', 'aircraft', 'textile', 'mineload'];
/** Sites that get power from the 11 kV pole network (step P4), not from a HV line: the Main Station Pump Station stands INSIDE the city core. */
export const POLE_SITES: readonly SiteId[] = ['pump'];

/** The two steel lattice tower classes. span = the normal distance between two towers, spanMax = the longest allowed span, height = tower height (m, to the top cross-arm). ASSUMED real-world-like numbers. */
export const HV = { kv: 230 as const, span: 350, spanMax: 420, height: 42 };
export const SUB = { kv: 132 as const, span: 300, spanMax: 360, height: 34 };
/** STEP P4b2: the city 33 kV lines (city main substation -> the 3 distribution substations): single steel poles on straight runs, a small lattice tower at bends / ends. ASSUMED real-world-like: span ~160 m. */
export const MV = { kv: 33 as const, span: 160, spanMax: 220, height: 18 };
/** STEP P4c: the 11 kV distribution pole line (city feeder): single poles beside the road, span ~45 m, 3 conductors (2 on a cross-arm + 1 on the pole top, pin insulators), no earth wire.
 *  `height` = the height of the lowest conductor + 3 m (the same convention as the other classes), so the lowest conductor hangs 9.0 m above the pole foot, the top conductor 11.4 m, the pole top is 11.0 m above the ground (a 13.5 m pole, about 2.5 m in the ground; user 29 Nov: the first 9.2 m pole + 6.1 m conductor looked too low). ASSUMED real-world-like.
 *  `crossMax` = the longest span over a river (m): both poles are twin poles, `crossHeight` tall (lowest conductor 12 m up, pole top 14 m). ASSUMED real-world-like river-crossing poles. */
export const PL = { kv: 11 as const, span: 45, spanMax: 60, crossMax: 110, height: 12, crossHeight: 15 };
/** 11 kV: a conductor must stay this far above the ground (m): target 5.8 (the usual road-crossing minimum), hard minimum 5.5 (the normal pole keeps the lowest conductor 9 m up, so this only matters in a valley). */
export const POLE_CLEAR_MIN = 5.8, POLE_CLEAR_HARD = 5.5;
/** 11 kV: a pole stands this far (m) beyond the outer edge of the road shoulder (pavement + shoulder), in the verge. ASSUMED (the building plots of the city start about 5 m beyond the shoulder). */
export const POLE_OFF = 1.5;
/** The 11 kV pole feeders: one per distribution substation. P4c: only the E substation (user, 29 Nov: "ekta age test-er jonno"). */
export const POLE_FEEDERS: readonly { id: string; from: CitySubId }[] = [{ id: 'city-e-11kv', from: 'city-e' }];
export type Kv = 230 | 132 | 33 | 11;
export const classOf = (kv: Kv) => (kv === 230 ? HV : kv === 132 ? SUB : kv === 33 ? MV : PL);

/** The lowest cable point must stay this far (m) above the ground. */
export const CLEAR_MIN = 8; // target (ASSUMED; real 230 kV lines: ~7 m over open ground, ~8.6 m over roads)
/** The hard minimum (m): a span below this is an error; between CLEAR_HARD and CLEAR_MIN it is only a warning (a gorge where the towers are already at their tallest). */
export const CLEAR_HARD = 7;
/** Sag at mid span of a span of length L: sag = L^2 / SAG_K (350 m span = 9 m sag). */
export const SAG_K = 13500;
export const sagOf = (len: number): number => (len * len) / SAG_K;

/** A tower never stands within this distance (m) of a road / rail edge; never on a slope steeper than this grade; spans over water are allowed up to spanMax. */
export const ROAD_CLEAR = 14;
export const MAX_GRADE = 0.5;
/** A tower may be made at most this much taller (m) than its class height (a long span over a valley / ridge, like the tall river-crossing towers of real lines). */
export const MAX_EXTRA = 60;
/** How far outside the pad rectangle of a site its terminal tower (the line gantry) stands (m). */
export const TERMINAL_OUT = 20;

export interface LineSpec { id: string; from: EndId; to: EndId; kv: Kv; /** true = start at the `from` pad, never tee off another line (the city feed) */ noTee?: boolean }

/** the pad of a line end: x, z, yaw (rad) and the pad rectangle in local metres (a city substation pad is 70 x 50 m, yaw = the gate direction) */
export type Pad = Pick<InfraPlacement, 'x' | 'z' | 'yaw' | 'rect'>;
export const placementOf = (id: EndId): Pad => {
  const p = INFRA_PLACEMENTS.find((q) => q.id === id);
  if (p) return p;
  const c = CITY_SUBS.find((q) => q.id === id);
  if (!c) throw new Error(`unknown site ${id}`);
  return { x: c.x, z: c.z, yaw: citySubYaw(c), rect: { x0: -c.padW / 2, x1: c.padW / 2, z0: -c.padD / 2, z1: c.padD / 2 } };
};

/** The terminal tower point of a site: where the ray from the centre of the pad towards (tx, tz) leaves the pad rectangle grown by TERMINAL_OUT. World metres. */
export function terminalPoint(id: EndId, tx: number, tz: number): { x: number; z: number } {
  const p = placementOf(id), c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  const dx = tx - p.x, dz = tz - p.z;
  const ldx = dx * c - dz * s, ldz = dx * s + dz * c; // world -> local (InfraSite.toLocal)
  const cx = (p.rect.x0 + p.rect.x1) / 2, cz = (p.rect.z0 + p.rect.z1) / 2, L = Math.hypot(ldx, ldz) || 1, ux = ldx / L, uz = ldz / L;
  const hx = (p.rect.x1 - p.rect.x0) / 2 + TERMINAL_OUT, hz = (p.rect.z1 - p.rect.z0) / 2 + TERMINAL_OUT;
  const t = Math.min(Math.abs(ux) > 1e-9 ? hx / Math.abs(ux) : Infinity, Math.abs(uz) > 1e-9 ? hz / Math.abs(uz) : Infinity);
  const lx = cx + ux * t, lz = cz + uz * t;
  return { x: p.x + lx * c + lz * s, z: p.z - lx * s + lz * c }; // local -> world (InfraSite.toWorld)
}

/** All lines in planning order: the 3 plant lines first (230 kV), then the 132 kV lines, nearest site to the grid substation first (so the far ones can tee off the near ones). */
export function lineSpecs(): LineSpec[] {
  const hub = placementOf(HUB), dist = (id: SiteId) => { const p = placementOf(id); return Math.hypot(p.x - hub.x, p.z - hub.z); };
  const out: LineSpec[] = GENERATORS.map((g) => ({ id: `${g}-${HUB}`, from: g, to: HUB, kv: 230 as Kv }));
  for (const c of [...CONSUMERS].sort((a, b) => dist(a) - dist(b))) out.push({ id: `${HUB}-${c}`, from: HUB, to: c, kv: 132 });
  out.push({ id: `${HUB}-city-main`, from: HUB, to: 'city-main', kv: 132, noTee: true }); // STEP P4b: the city feed, straight from the grid substation (last: it goes round the lines before it)
  for (const c of CITY_SUBS) if (c.kind === 'dist') out.push({ id: `city-main-${c.id.slice(5)}`, from: 'city-main', to: c.id, kv: 33, noTee: true }); // STEP P4b2: 33 kV from the city main substation to each distribution substation
  return out;
}
