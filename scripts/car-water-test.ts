// Ordinary car driving into water: the pure numbers of CarWater.ts must never add speed or shoot the car up.
// Simulation: point-mass car (1400 kg, 4.5 x 1.9 m), gravity, water that is `depth` deep at the nose, dt = 1/60, entering at 10..70 m/s.
// Run: npx tsx scripts/car-water-test.ts
import { buoyancyForce, guardWaterVelocity, waterDrag, CAR_WATER } from '../src/vehicles/CarWater';

let bad = 0;
const ok = (c: boolean, m: string): void => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const m = 1400, L = 4.5, W = 1.9, g = 9.81, dt = 1 / 60, H = 1.6;

for (const v0 of [10, 25, 40, 70]) {
  for (const water of [0.8, 3, 30]) { // water surface height above the road (m): shallow ford .. deep lake
    let x = 0, y = 0, vx = v0, vy = 0, prevHs = -1, maxUp = 0, maxHs = v0, maxY = 0, flooded = 0;
    for (let i = 0; i < 60 * 40; i++) {
      const d = Math.max(0, water - y);
      if (x > 20 && d > 0.03) { // water starts 20 m after the start
        const dh = Math.min(d, H);
        flooded = Math.min(1, flooded + (Math.max(0, Math.min(1, (d - 0.45) / 0.4)) / 40) * dt);
        const s = guardWaterVelocity({ x: vx, y: vy, z: 0 }, prevHs);
        vx = s.x; vy = s.y;
        const a = buoyancyForce(m, g, L, W, dh, flooded) / m;
        const dv = waterDrag({ x: vx, y: vy, z: 0 }, 1, 0, m, L, W, dh, dt);
        vx = dv.x; vy = dv.y + a * dt;
        prevHs = Math.abs(vx);
      } else prevHs = -1;
      vy -= g * dt;
      // the sea bed / road is at y = 0
      x += vx * dt; y += vy * dt;
      if (y < 0) { y = 0; if (vy < 0) vy = 0; }
      maxUp = Math.max(maxUp, vy); maxHs = Math.max(maxHs, Math.abs(vx)); maxY = Math.max(maxY, y);
    }
    ok(maxHs <= v0 + 0.01, `v0 ${v0} m/s, water ${water} m: never faster than it entered (max ${maxHs.toFixed(2)})`);
    ok(maxUp <= CAR_WATER.maxRise + 0.2 && maxY < water + 1.5, `v0 ${v0} m/s, water ${water} m: no launch (max rise speed ${maxUp.toFixed(2)} m/s, highest ${maxY.toFixed(2)} m, travelled ${x.toFixed(0)} m)`);
  }
}
ok(buoyancyForce(m, g, L, W, 5, 0) <= CAR_WATER.maxBuoy * m * g + 1e-6, 'buoyancy never above 1.8 x weight');
const w = waterDrag({ x: 30, y: 0, z: 0 }, 1, 0, m, L, W, 1, dt);
ok(w.x < 30 && w.x > 0 && Math.abs(30 - w.x) <= CAR_WATER.maxAF * dt + 1e-9, `drag removes at most 18 m/s^2 (30 -> ${w.x.toFixed(2)})`);
const z = waterDrag({ x: 0.05, y: 0, z: 0 }, 1, 0, m, L, W, 1, dt);
ok(z.x >= 0 && z.x <= 0.05, 'drag never reverses a slow car (no chatter)');
console.log(bad ? `${bad} FAIL` : 'ALL OK');
process.exit(bad ? 1 : 0);
