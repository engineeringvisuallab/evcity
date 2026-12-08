// Dev: relief + mean natural height of a pad. CX CZ W H
import { TerrainGenerator } from '../../src/terrain/TerrainGenerator';
import { Config } from '../../src/core/Config';
const [cx, cz, w, h] = ['CX', 'CZ', 'W', 'H'].map((k) => +(process.env[k] ?? 0));
const g = new TerrainGenerator(Config.world.seed); const s = g.makeSample();
let lo = 1e9, hi = -1e9, wet = 0; const hs: number[] = [];
for (let z = cz - h / 2; z <= cz + h / 2; z += 10) for (let x = cx - w / 2; x <= cx + w / 2; x += 10) { g.sampleNatural(x, z, s); lo = Math.min(lo, s.h); hi = Math.max(hi, s.h); hs.push(s.h); if (!Number.isNaN(s.water) && s.h <= s.water + 0.5) wet++; }
console.log(`pad ${cx},${cz} ${w}x${h}: lo ${lo.toFixed(1)} hi ${hi.toFixed(1)} relief ${(hi - lo).toFixed(1)} wet ${wet} median ${hs.sort((a, b) => a - b)[hs.length >> 1].toFixed(1)}`);
