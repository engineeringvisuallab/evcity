// RS-3a (22 Dec 2026): fill buildings standing on the moved railway (south-1, ring-south). Key = id|x|z. Check: npx tsx scripts/rail-building-check.ts
const RAIL_REMOVED: ReadonlySet<string> = new Set<string>([
  'hotel-3star|427.4|1027.6',
  'shop-row|138.7|700.2',
  'apt-slim-9|-634.6|1288',
  'shop-house-3|-637.2|1272.7',
  'apt-slim-9|-668.2|1302.2',
  'apartment-mid|-669.7|1284.2',
  'diagnostic|444.7|995.4',
  'shop-house-4|456.3|975.7',
  'apt-slim-9|118.6|686.3',
  'mixed-use-6|142.2|685.9',
  'shop-house-3|-113.7|1098.8',
]);
export const notRailRemoved = (p: { id: string; x: number; z: number }): boolean => !RAIL_REMOVED.has(`${p.id}|${p.x}|${p.z}`);
