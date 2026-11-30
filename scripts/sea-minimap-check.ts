// SOUTH SEA step S2: the minimap picture of the south sea (workers/minimap.worker.ts, rect request), headless.
// Run: npx tsx scripts/sea-minimap-check.ts [outDir]  (writes <outDir>/sea_minimap_south.rgba + .json for a picture)
import { writeFileSync } from 'node:fs';
let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const outDir = process.argv[2] ?? '/tmp';
let got: { rgba: Uint8ClampedArray; size: number; width?: number; height?: number } | null = null;
const fake: { onmessage: ((e: { data: unknown }) => void) | null; postMessage: (m: typeof got) => void } = { onmessage: null, postMessage: (m) => { got = m; } };
(globalThis as unknown as { self: unknown }).self = fake;
await import('../src/workers/minimap.worker');
const { Config } = await import('../src/core/Config');
const SS = Config.world.southSea;
const m = Config.world.chunkMargin * Config.world.chunkSize;
const x0 = SS.x0 - m, x1 = SS.x1 + m, z0 = Config.world.size / 2 + m, z1 = SS.z1 + m;
const w = Math.round((x1 - x0) / 12.5), h = Math.round((z1 - z0) / 12.5);
const t0 = Date.now();
fake.onmessage!({ data: { seed: Config.world.seed, size: 1024, half: 0, rect: { x0, z0, x1, z1, w, h } } });
console.log(`picture ${w} x ${h} px in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
ok(!!got && got.width === w && got.height === h && got.rgba.length === w * h * 4, 'south picture has the asked size');
const px = (x: number, z: number): number[] => {
  const i = Math.floor((x - x0) / 12.5), j = Math.floor((z - z0) / 12.5), k = (j * w + i) * 4;
  return [got!.rgba[k], got!.rgba[k + 1], got!.rgba[k + 2]];
};
const { SEA_ISLANDS } = await import('../src/terrain/SeaIslands');
const mid = (id: string): [number, number] => { const pa = SEA_ISLANDS.find((d) => d.id === id)!.paths[0]; const q = pa[Math.floor(pa.length / 2)]; return [q[0], q[1]]; };
const deep = px(0, 14500), land = px(...mid('island4')), land2 = px(...mid('island2'));
ok(deep[2] > deep[0] && deep[2] > deep[1] && deep[0] < 40, `open sea is dark blue (${deep.map((v) => Math.round(v))})`);
ok(land[1] > land[2] && land2[1] > land2[2], `island land is not blue (${land.map((v) => Math.round(v))} / ${land2.map((v) => Math.round(v))})`);
let nonSea = 0;
for (let k = 0; k < w * h; k++) if (got!.rgba[k * 4 + 1] > got!.rgba[k * 4 + 2]) nonSea++;
ok(nonSea > w * h * 0.05 && nonSea < w * h * 0.35, `land + sand share ${(100 * nonSea / (w * h)).toFixed(1)} % of the picture (5..35 %)`);

// S5-4: the whole-map backdrop picture (id 'all', 40 m per pixel, the whole 20 km x 30 km + margin ring)
{
  const SA = Config.world.seaAll;
  const ax0 = SA.x0 - m, ax1 = SA.x1 + m, az0 = SA.z0 - m, az1 = SA.z1 + m;
  const aw = Math.round((ax1 - ax0) / 40), ah = Math.round((az1 - az0) / 40);
  const t1 = Date.now();
  got = null;
  fake.onmessage!({ data: { seed: Config.world.seed, size: 1024, half: 0, rect: { x0: ax0, z0: az0, x1: ax1, z1: az1, w: aw, h: ah }, id: 'all' } });
  console.log(`all picture ${aw} x ${ah} px in ${((Date.now() - t1) / 1000).toFixed(1)} s`);
  const g = got as unknown as { rgba: Uint8ClampedArray; width?: number; height?: number; id?: string } | null;
  ok(!!g && g.width === aw && g.height === ah && g.rgba.length === aw * ah * 4 && g.id === 'all', 'whole-map picture has the asked size and echoes its id');
  const pa = (x: number, z: number): number[] => { const i = Math.floor((x - ax0) / 40), j = Math.floor((z - az0) / 40), k = (j * aw + i) * 4; return [g!.rgba[k], g!.rgba[k + 1], g!.rgba[k + 2]]; };
  const { SEA_ALL_ISLANDS } = await import('../src/terrain/SeaIslands');
  const c = (id: string): number[] => { const q = SEA_ALL_ISLANDS.find((d) => d.id === id)!.paths[0][1] ?? SEA_ALL_ISLANDS.find((d) => d.id === id)!.paths[0][0]; return pa(q[0], q[1]); };
  const i14 = c('island14'), i21 = c('island21'), sea = pa(-9000, -2000);
  ok(i14[1] > i14[2] && i21[1] > i21[2], `Island 14 / 21 are land (green) on the whole-map picture (${i14.map(Math.round)} / ${i21.map(Math.round)})`);
  ok(sea[2] > sea[1] && sea[2] > sea[0], `new open sea is blue (${sea.map(Math.round)})`);
}
writeFileSync(`${outDir}/sea_minimap_south.rgba`, Buffer.from(got!.rgba.buffer, got!.rgba.byteOffset, got!.rgba.byteLength));
writeFileSync(`${outDir}/sea_minimap_south.json`, JSON.stringify({ w, h }));
console.log(fails === 0 ? 'ALL PASS' : `${fails} FAIL`);
process.exit(fails === 0 ? 0 : 1);
