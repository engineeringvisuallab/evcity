// CITY MALL, STEP C5b: the fixtures + products are cut into square cells so the camera's frustum culling skips the cells it does not see. Headless: counts the triangles in view.
import * as THREE from 'three';
const ctxStub: any = new Proxy({ canvas: { width: 1024, height: 256 } }, { get: (t: any, k) => (k in t ? t[k] : () => ({ width: 10 })), set: () => true });
(globalThis as any).location = { href: 'http://localhost/' };
(globalThis as any).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctxStub }) };
const { buildMall } = await import('../src/mall/MallBuilder');
const { loadCatalog } = await import('../src/mall/MallCatalog');
const mall = buildMall(await loadCatalog(), { fixtureCap: 300, productCap: 160 });
mall.ensureFloor(0); mall.group.updateMatrixWorld(true);
const metas: { n: number; draws: number }[] = []; let allTris = 0, allDraws = 0;
const ms: THREE.InstancedMesh[] = []; mall.fixtureGroups[0].traverse((o) => { if ((o as any).isInstancedMesh) ms.push(o as THREE.InstancedMesh); });
for (const m of ms) { allTris += m.count * (m.geometry.index!.count / 3); allDraws++; }
const cam = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 400), fr = new THREE.Frustum(), pm = new THREE.Matrix4();
let sumT = 0, sumD = 0, n = 0, maxT = 0;
for (const sh of mall.shops.filter((s) => s.floor === 0)) for (let k = 0; k < 12; k++) {
  cam.position.set(sh.viewPos.x, sh.viewPos.y + 1.7, sh.viewPos.z); cam.rotation.set(0, (k / 12) * Math.PI * 2, 0); cam.updateMatrixWorld(true);
  pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
  let t = 0, d = 0; for (const m of ms) { if (fr.intersectsObject(m)) { t += m.count * (m.geometry.index!.count / 3); d++; } }
  sumT += t; sumD += d; n++; maxT = Math.max(maxT, t);
}
const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
console.log(`ground floor fixtures + products: ${allDraws} meshes, ${(allTris / 1000).toFixed(0)}k triangles in all`);
console.log(`in view (camera at the 8 shop viewing spots x 12 directions): avg ${(sumT / n / 1000).toFixed(0)}k triangles / ${(sumD / n).toFixed(0)} draw calls, worst ${(maxT / 1000).toFixed(0)}k`);
ok(sumT / n < allTris * 0.5 && maxT < allTris * 0.9, `STEP C5b: frustum culling skips more than half of the ground floor's fixture + product triangles on average (${(sumT / n / 1000).toFixed(0)}k of ${(allTris / 1000).toFixed(0)}k, worst ${(maxT / 1000).toFixed(0)}k)`);
ok(sumD / n < 200 && ms.length < 450, `draw calls stay low: ${ms.length} meshes on the floor, ${(sumD / n).toFixed(0)} in view on average`);
ok(ms.every((m) => m.frustumCulled && m.boundingSphere), 'every cell has a bounding sphere and is frustum culled');
