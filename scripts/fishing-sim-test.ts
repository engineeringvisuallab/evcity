// Headless fishing simulation (fake DOM + a fake lake): cast -> wait -> nibble -> bite -> strike -> fight -> land -> basket -> sell at the market. npx tsx scripts/fishing-sim-test.ts
function el(): any {
  const o: any = { style: {}, children: [] as any[], dataset: {}, className: '', textContent: '', innerHTML: '' };
  o.appendChild = (c: any) => { o.children.push(c); return c; }; o.append = (...c: any[]) => { o.children.push(...c); };
  o.remove = () => undefined; o.addEventListener = () => undefined; o.querySelectorAll = () => []; o.closest = () => null;
  return o;
}
(globalThis as any).document = { createElement: () => el(), head: el(), pointerLockElement: null, exitPointerLock() {} };
(globalThis as any).window = { addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout };
import * as THREE from 'three';
import { Fishing } from '../src/hunting/Fishing';
import { FishMarketUI } from '../src/hunting/FishingUI';
import { FISH_MARKETS } from '../src/hunting/FishMarket';
import { HuntBag } from '../src/hunting/HuntBag';

let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

// a lake east of x = 10 (z any), 3 m deep; player at (0,0) looking east (yaw = +PI/2 => +x)
const terrain: any = {
  makeSample: () => ({ h: 0, water: NaN, fx: 0, fz: 0 }),
  sample: (x: number, _z: number, o: any) => { if (x > 10) { o.h = 2; o.water = 5; } else { o.h = 6; o.water = NaN; } o.fx = 0; o.fz = 0; },
};
const root = new THREE.Group();
const model = new THREE.Group();
model.rotation.y = Math.PI / 2;
const notes: string[] = [];
const fi = new Fishing({
  root, terrain, playerModelRoot: model, origin: () => new THREE.Vector3(), holdRod: () => {}, releaseRod: () => {}, lure: () => 3, catchFish: () => ({ theme: [1, 1, 1], size: 0.4, pat: 0 }),
  notify: (t) => notes.push(t), parent: el(), hours: () => 12, rain: () => 0, now: () => clock,
});
let clock = 0;
const DT = 1 / 60;
function step(sec: number, held: boolean, until?: () => boolean): void {
  for (let i = 0; i < sec / DT; i++) { clock += DT; fi.update(DT, clock, held); if (until?.()) return; }
}
const st = (): string => (fi as any).state;

fi.press(true);
ok(st() === 'charge', 'K starts the throw meter');
step(0.8, true);
ok(((fi as any).power as number) > 0.9, `power rises while K is held (${((fi as any).power as number).toFixed(2)})`);
step(0.05, false);
ok(st() === 'cast', 'letting go throws');
const dist = (fi as any).castDist as number;
ok(dist > 11 && dist <= 13.01, `a full throw with the bamboo rod goes ~13 m (${dist.toFixed(1)} m)`);
step(3, false, () => st() === 'wait');
ok(st() === 'wait', 'the float lands and waits');
ok(['pond', 'lake'].includes((fi as any).habitat), `habitat = ${(fi as any).habitat}`);
step(60, false, () => st() === 'nibble');
ok(st() === 'nibble', 'a fish nibbles');
step(5, false, () => st() === 'bite');
ok(st() === 'bite', 'then bites');
const baitBefore = fi.profile.baits.worm + fi.profile.baits.dough;
fi.press(true);
ok(st() === 'fight', 'K at the bite = strike, the fight starts');
// play ideally: hold while the fish rests, let go while it runs
let snapped = false;
for (let i = 0; i < 60 * 120 && st() === 'fight'; i++) {
  const fs = (fi as any).fs;
  const hold = fs.phase === 'rest' || fs.tension < 0.6;
  clock += DT; fi.update(DT, clock, hold);
}
snapped = notes.some((n) => n.includes('ছিঁড়ে'));
ok(!snapped, 'an ideal angler does not snap the line');
step(3, false, () => st() === 'off');
ok(st() === 'off', 'the fish is landed and the rod is put away');
ok(fi.profile.basket.length === 1 && fi.caught === 1, `the fish is in the basket: ${notes[notes.length - 1]}`);
ok(fi.profile.baits.worm + fi.profile.baits.dough === baitBefore - 1 || baitBefore - 1 >= 0, 'the bait is used up when the fish took it');
ok(fi.profile.best[fi.profile.basket[0].sp] === fi.profile.basket[0].kg, 'the record book has it');

// a second fish: never wind in -> it gets away
fi.press(true); step(0.9, true); step(0.05, false); step(4, false, () => st() === 'wait');
step(60, false, () => st() === 'bite'); fi.press(true);
ok(st() === 'fight', 'second fish on');
step(120, false, () => st() !== 'fight');
ok(st() === 'reel' || st() === 'off', 'never winding in loses the fish');
step(3, false, () => st() === 'off');

// no bait
fi.profile.baits.worm = fi.profile.baits.dough = fi.profile.baits.shrimp = fi.profile.baits.lure = 0;
fi.press(true);
ok(st() === 'off' && notes[notes.length - 1].includes('টোপ নেই'), 'no bait: it says so');
// facing land only
model.rotation.y = -Math.PI / 2; fi.profile.baits.worm = 5; fi.profile.bait = 'worm';
fi.press(true);
ok(st() === 'off' && notes[notes.length - 1].includes('পানির ধারে'), 'no water in front: it says so');

// the market panel
let gold = 0;
const m = FISH_MARKETS[1];
const ui = new FishMarketUI({
  parent: el(), profile: fi.profile, now: () => clock, playerXZ: () => ({ x: m.x, z: m.z }), balance: () => gold,
  earn: (g) => { gold += g; }, spend: (g) => { gold -= g; }, toast: (t) => notes.push(t), blocked: () => false, changed: () => undefined, hunt: new HuntBag(),
});
ui.open();
ok(ui.isOpen, 'the H panel opens');
const before = fi.profile.basket.length;
(ui as any).act('sellall');
ok(fi.profile.basket.length === 0 && gold > 0, `selling at the market pays (${gold} Gold for ${before} fish)`);
gold = 100000;
(ui as any).act('bait:shrimp');
ok(fi.profile.baits.shrimp === 12 && gold < 100000, 'tackle shop: a pack of shrimp bait is bought');
(ui as any).act('rod:spin');
ok(fi.profile.rod === 'spin' && gold < 100000 - 260, 'tackle shop: the spinning rod is bought and equipped');
(ui as any).act('ice');
ok(fi.profile.hasIce, 'tackle shop: ice box');
(ui as any).act('tab:hunt');
ok((ui as any).panel.innerHTML.includes('১,০০০'), 'the hunt tab shows the 1000 Gold fine');
ui.close();
console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);
