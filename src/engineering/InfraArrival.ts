import type { InfraSite } from './InfraSites';

/**
 * Where a player is put when he chooses a "Real Site Visit": on dry ground just OUTSIDE the site's dug-out pad (12 m from its edge), so he never lands
 * inside a machine or a pool. The four sides are tried in this order: south, east, west, north; the first spot that `ok` accepts wins
 * (`ok` = dry and not inside another site). If none is accepted the pad centre is used.
 */
export function infraArrival(site: InfraSite, ok: (x: number, z: number) => boolean, gap = 12): { x: number; z: number } {
  const r = site.rect;
  const cands: [number, number][] = [
    [0, r.z1 + gap],
    [r.x1 + gap, 0],
    [r.x0 - gap, 0],
    [0, r.z0 - gap],
  ];
  const p = { x: 0, z: 0 };
  for (const [lx, lz] of cands) {
    site.toWorld(lx, lz, p);
    if (ok(p.x, p.z)) return { x: p.x, z: p.z };
  }
  site.toWorld(0, 0, p);
  return { x: p.x, z: p.z };
}
