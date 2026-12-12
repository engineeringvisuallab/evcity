// 2026-12-12: LAY-BYS inside the road tunnels (extra cut): one FUEL bay and one CHARGING bay per tunnel. Pure data.
import type { RoadNetwork } from '../RoadNetwork';

export const BAY = {
  /** Extra excavation beside the normal tube (m). */
  extra: 9,
  /** Road points (8 m) with the full width on each side of the centre, and points of the taper. */
  flat: 4,
  taper: 4,
} as const;

export interface TunnelBay {
  id: string;
  kind: 'fuel' | 'charge';
  nameBn: string;
  roadId: number;
  /** Road point index of the bay centre, and the side (+1 / -1 along the road normal). */
  k: number;
  side: 1 | -1;
  x: number;
  z: number;
  nx: number;
  nz: number;
}

/** Filled by the main thread once the roads exist (vehicles and the map read it). */
export const tunnelBays: TunnelBay[] = [];

export function planTunnelBays(roads: RoadNetwork): TunnelBay[] {
  return roads.tunnels.flatMap((t, n) => {
    const r = roads.roads[t.roadId];
    const make = (kind: 'fuel' | 'charge', frac: number, side: 1 | -1): TunnelBay => {
      const k = Math.round(t.i0 + (t.i1 - t.i0) * frac);
      return {
        id: `tunnel-${kind}-${n + 1}`, kind, nameBn: kind === 'fuel' ? 'টানেল ফুয়েল পয়েন্ট' : 'টানেল চার্জিং পয়েন্ট',
        roadId: t.roadId, k, side, x: r.xs[k] + r.nx[k] * side * (r.halfWidth + 4), z: r.zs[k] + r.nz[k] * side * (r.halfWidth + 4), nx: r.nx[k], nz: r.nz[k],
      };
    };
    return [make('fuel', 0.4, 1), make('charge', 0.6, -1)];
  });
}

export function setTunnelBays(roads: RoadNetwork): void {
  tunnelBays.length = 0;
  tunnelBays.push(...planTunnelBays(roads));
}

/** Extra width (m) of side `side` at road point k. */
export function bayExtra(bays: readonly TunnelBay[], roadId: number, k: number, side: 1 | -1): number {
  for (const b of bays) {
    if (b.roadId !== roadId || b.side !== side) continue;
    const d = Math.abs(k - b.k);
    if (d < BAY.flat + BAY.taper) return BAY.extra * Math.min(1, (BAY.flat + BAY.taper - d) / BAY.taper);
  }
  return 0;
}

/** The tunnel bay of this kind that holds the world position (the car must have pulled off the road), or null. */
export function tunnelBayAt(x: number, z: number, kind: 'fuel' | 'charge'): TunnelBay | null {
  for (const b of tunnelBays) {
    if (b.kind !== kind) continue;
    const dx = x - b.x, dz = z - b.z;
    // the centre stands 4 m beyond the paved edge: 32 m each way along the road, about 5 m in and out
    if (Math.hypot(dx, dz) > 34) continue;
    const across = Math.abs(dx * b.nx + dz * b.nz);
    if (across <= 5) return b;
  }
  return null;
}
