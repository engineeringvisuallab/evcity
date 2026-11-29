// POWER LINES, STEP P2c: no tree grows under a transmission line. Every cable span (tower to tower, plan view) keeps a strip free of trees: TREE_BUFFER_M metres on EACH side of the line
// (real right-of-way: 230 kV about 40-45 m wide, 132 kV about 27-32 m, 33 kV about 20-24 m). Pure maths, NO three.js (the chunk worker uses it, see TreePlacement.ts). The data is the generated PowerRoutesData.ts.
// To change the width: change TREE_BUFFER_M below (m, each side), nothing else.
import { POWER_LINES } from './PowerRoutesData';
import { POLE_LINES } from './PoleLinesData';

export const TREE_BUFFER_M: Record<230 | 132 | 33 | 11, number> = { 230: 22, 132: 16, 33: 12, 11: 4 }; // 11 kV (P4c): 4 m each side (the pole line stands beside a road: only the branches over the conductors go)

interface Seg { ax: number; az: number; bx: number; bz: number; r: number }
const CELL = 100;
let grid: Map<number, Seg[]> | null = null;
const key = (ix: number, iz: number): number => (ix + 500) * 1000 + (iz + 500);

function build(): Map<number, Seg[]> {
  const g = new Map<number, Seg[]>();
  for (const L of [...POWER_LINES, ...POLE_LINES.map((l) => ({ kv: l.kv, towers: l.poles }))]) { // the 11 kV pole line (P4c) too
    const r = TREE_BUFFER_M[L.kv];
    for (let k = 0; k + 1 < L.towers.length; k++) {
      const a = L.towers[k], b = L.towers[k + 1], s: Seg = { ax: a[0], az: a[1], bx: b[0], bz: b[1], r };
      const x0 = Math.floor((Math.min(s.ax, s.bx) - r) / CELL), x1 = Math.floor((Math.max(s.ax, s.bx) + r) / CELL), z0 = Math.floor((Math.min(s.az, s.bz) - r) / CELL), z1 = Math.floor((Math.max(s.az, s.bz) + r) / CELL);
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const q = key(i, j); let l = g.get(q); if (!l) { l = []; g.set(q, l); } l.push(s); }
    }
  }
  return g;
}

/** True when (x, z) is inside the tree-free strip of any transmission line (a tower stands on the line, so its surroundings are inside too). */
export function nearPowerLine(x: number, z: number): boolean {
  grid ??= build();
  const l = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
  if (!l) return false;
  for (const s of l) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) < s.r) return true;
  }
  return false;
}
