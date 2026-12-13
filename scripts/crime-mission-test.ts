// Headless test of the two crime missions (fake world): npx tsx scripts/crime-mission-test.ts
function el(): any {
  const o: any = { style: {}, children: [] as any[], dataset: {}, className: '', textContent: '', innerHTML: '' };
  o.appendChild = (c: any) => { o.children.push(c); return c; }; o.append = (...c: any[]) => { o.children.push(...c); };
  o.remove = () => undefined; o.addEventListener = () => undefined; o.requestPointerLock = () => undefined;
  return o;
}
(globalThis as any).document = { createElement: () => el(), pointerLockElement: null, exitPointerLock() {} };
(globalThis as any).window = { addEventListener() {}, removeEventListener() {}, setTimeout: (f: () => void) => { f(); return 0; } };
(globalThis as any).localStorage = { getItem: () => null, setItem: () => undefined };
import * as THREE from 'three';
import { CrimeMissions, CRIME, type CrimePerson, type VipCar } from '../src/missions/CrimeMissions';

let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const me = new THREE.Vector3(0, 0, 0);
let pressE = false;
const rewards: [number, string][] = [];
const toasts: string[] = [];
const persons: CrimePerson[] = [];
let wounded = 0;
const removed: CrimePerson[] = [];
const gang: CrimePerson[] = [];
const killGang = (): void => { for (const p of gang) p.dead = true; };
const mkPerson = (x: number, z: number): CrimePerson => { const p: CrimePerson = { world: new THREE.Vector3(x, 0, z), dead: false, task: 'idle', heading: 0, timer: 0, onHit: null }; persons.push(p); return p; };
interface FakeCar extends VipCar { x: number; z: number; spd: number; okv: boolean; drv: boolean; gone: boolean }
let car: FakeCar | null = null;
let carsRemoved = 0;
const cm = new CrimeMissions({
  parent: el(), lockTarget: el(), root: new THREE.Group(),
  groundAt: () => 0,
  canStand: (x, z) => !(x > 250 && x < 350 && z > 700 && z < 800), // one small blocked square (a building)
  player: (out) => out.copy(me),
  busy: () => false,
  pressedE: () => pressE,
  toast: (t) => toasts.push(t),
  reward: (g, why) => rewards.push([g, why]),
  spawnCriminal: (x, z) => mkPerson(x, z),
  woundCriminal: (p) => { p.dead = true; p.task = 'dead'; wounded++; },
  spawnPolice: (x, z, tx, tz) => { const p = mkPerson(x, z); (p as any).goal = [tx, tz]; return p; },
  removePerson: (p) => { removed.push(p); },
  spawnVip: (x, z) => {
    const c: FakeCar = { x, z, spd: 0, okv: true, drv: false, gone: false, pos: (o) => o.set(c.x, 0, c.z), speed: () => c.spd, ok: () => c.okv, alive: () => !c.gone, driven: () => c.drv };
    car = c; return c;
  },
  spawnGunman: (x, z) => { const p = mkPerson(x, z); gang.push(p); persons.pop(); return p; },
  rouse: (p) => { p.task = 'attack'; },
  spawnGuardCar: () => () => {},
  removeVip: (c) => { (c as FakeCar).gone = true; carsRemoved++; },
});
const DT = 1 / 30;
const run = (sec: number): void => { for (let i = 0; i < sec / DT; i++) cm.update(DT); };
const start = (id: 'm1' | 'm2'): { x: number; z: number } => { const s = (cm as any).starts.find((q: any) => q.id === id); return { x: s.x, z: s.z }; };

console.log('--- markers + briefing ---');
const s1 = start('m1'), s2 = start('m2');
ok(Math.hypot(s1.x - s2.x, s1.z - s2.z) > 10, `two green markers at the police station (${s1.x.toFixed(0)},${s1.z.toFixed(0)}) and (${s2.x.toFixed(0)},${s2.z.toFixed(0)})`);
ok(cm.pins().length === 2 && cm.pins().every((p) => !p.active), 'both start markers are on the minimap');
run(1);
ok(!cm.isOpen, 'no briefing far away');
me.set(s1.x, 0, s1.z);
run(0.2);
ok(cm.isOpen && (cm as any).panelFor === 'm1', 'walking into the marker opens the mission 1 briefing');
const html = (cm as any).panel.innerHTML as string;
ok(html.includes('Catch the Criminal') && html.includes('5,000 Gold') && html.includes('10 hits') && html.includes('press <b>E</b>'), 'the briefing is English, with the reward and the rules');

console.log('--- mission 1 ---');
(cm as any).onAct('accept');
ok(!cm.isOpen && (cm as any).phase.m1 === 'active' && persons.length === 1, 'accepting starts the mission and hides the criminal');
const crim = persons[0];
ok(!!crim.onHit, 'the criminal takes hits through the mission');
ok(cm.pins().some((p) => p.id === 'crime-m1-target' && p.active) && !cm.pins().some((p) => p.id === 'crime-m1'), 'the minimap shows the search area');
const area = cm.pins().find((p) => p.id === 'crime-m1-target')!;
ok(Math.hypot(area.x - crim.world.x, area.z - crim.world.z) <= CRIME.searchRadius, `the marked area is within ${CRIME.searchRadius} m of him (it is not his exact place)`);
ok(Math.hypot(area.x - crim.world.x, area.z - crim.world.z) > 10, '...but not exactly on him');
crim.timer = 0; run(0.5);
ok(crim.timer > 1000, 'he stays hidden (idle) until he is shot');
// a second mission cannot start now
(cm as any).panelFor = 'm2'; (cm as any).onAct('accept');
ok((cm as any).phase.m2 === 'idle', 'only one mission at a time');
(cm as any).closePanel();
// hits
for (let i = 0; i < 9; i++) crim.onHit!(10, false, true);
ok(!(cm as any).wounded && (cm as any).hits === 9, '9 hits do not wound him');
ok(crim.task === 'flee', 'he runs after a hit');
crim.onHit!(10, false, false);
ok((cm as any).hits === 9, 'hits by others (police, cars) do not count');
crim.onHit!(10, true, true);
ok((cm as any).wounded && wounded === 1 && crim.dead, 'the 10th hit wounds him (he lies on the ground)');
ok(cm.pins().find((p) => p.id === 'crime-m1-target')!.x === crim.world.x, 'the minimap now points at him');
ok(gang.length === CRIME.gang1, 'an armed gang is with him');
me.set(crim.world.x + 2.5, 0, crim.world.z); pressE = true; run(0.2); pressE = false;
ok(!(cm as any).cuffed, 'no handcuffs while his gang is alive');
killGang();
// go to him, press E
me.set(crim.world.x + 20, 0, crim.world.z);
run(1);
ok(!(cm as any).cuffed && (cm as any).prompt.style.display === 'none', 'far from him: no handcuff prompt');
me.set(crim.world.x + 2.5, 0, crim.world.z);
run(0.1);
ok((cm as any).prompt.style.display === 'block', 'close to him: the handcuff prompt shows');
pressE = true; run(0.1); pressE = false;
ok((cm as any).cuffed && persons.length === 3, 'E handcuffs him and two police officers come');
// the officers run to him
for (const p of persons.slice(1)) p.world.set(crim.world.x + 1, 0, crim.world.z + 1);
run(0.2);
ok((cm as any).endT >= 0, 'when the officers reach him he is arrested');
run(3);
ok(rewards.length === 1 && rewards[0][0] === 5000, `the reward is 5000 Gold (${rewards[0]?.[0]})`);
ok(removed.includes(crim) && (cm as any).phase.m1 === 'idle', 'the criminal is taken away');
ok((cm as any).panelFor === 'result', 'a "mission complete" window opens');
(cm as any).onAct('ok');
ok(!cm.isOpen, 'OK closes it');

console.log('--- mission 1: no button, just stay near ---');
persons.length = 0; removed.length = 0; rewards.length = 0; wounded = 0;
me.set(s1.x, 0, s1.z); run(0.5); (cm as any).inside.m1 = false; run(0.2); me.set(s1.x + 1, 0, s1.z);
(cm as any).onAct = (cm as any).onAct; // (same instance)
(cm as any).done.m1 = false; (cm as any).openPanel('m1'); (cm as any).onAct('accept');
const c2 = persons[0];
for (let i = 0; i < 10; i++) c2.onHit!(10, false, true);
killGang();
me.set(c2.world.x + 5, 0, c2.world.z);
run(CRIME.autoWait - 1); ok(!(cm as any).cuffed, 'staying near for a short time is not enough yet');
run(2);
ok((cm as any).cuffed, `staying within ${CRIME.autoRange} m for ${CRIME.autoWait} s calls the police by itself`);
for (const p of persons.slice(1)) p.world.set(c2.world.x, 0, c2.world.z);
run(4);
ok(rewards.length === 1 && rewards[0][0] === 5000, 'and the mission is passed without pressing anything');

console.log('--- mission 1: time limit ---');
persons.length = 0; removed.length = 0; rewards.length = 0;
(cm as any).done.m1 = false; (cm as any).openPanel('m1'); (cm as any).onAct('accept');
const c3 = persons[0];
run(CRIME.time1 - 5);
ok((cm as any).phase.m1 === 'active', 'still on at 5 s before the end');
run(10);
ok((cm as any).phase.m1 === 'idle' && removed.includes(c3) && rewards.length === 0, 'time is up: the criminal escapes, no reward');
ok(toasts.some((t) => t.includes('Time is up')), 'it says so');

console.log('--- mission 2 ---');
me.set(s2.x, 0, s2.z); (cm as any).inside.m2 = false; run(0.2);
ok((cm as any).panelFor === 'm2', 'the VIP car marker opens its briefing');
const h2 = (cm as any).panel.innerHTML as string;
ok(h2.includes('VIP Car') && h2.includes('4,000 Gold') && h2.includes('police station'), 'English briefing with 4,000 Gold');
(cm as any).onAct('accept');
ok(!!car && (cm as any).phase.m2 === 'active', 'the VIP car is placed');
const c = car as unknown as FakeCar;
ok(Math.hypot(c.x, c.z) > 800, `it is far away in the hills (${Math.round(Math.hypot(c.x, c.z))} m from the map centre)`);
ok(cm.pins().some((p) => p.id === 'crime-m2-target' && p.x === c.x), 'the minimap points at the car');
ok((cm as any).beam.visible, 'a green beam marks the car');
run(1);
ok((cm as any).stage === 'find', 'still looking for the car');
c.drv = true; run(0.2);
ok((cm as any).stage === 'find', 'the guards must die first');
killGang();
run(0.2);
ok((cm as any).stage === 'deliver' && !(cm as any).beam.visible && (cm as any).yardMark.visible, 'driving it away: the police yard marker shows');
const yard = (cm as any).yard as { x: number; z: number };
ok(Math.hypot(yard.x - -400.8, yard.z - 950.7) < 90, `the yard is at the police station (${yard.x.toFixed(0)}, ${yard.z.toFixed(0)})`);
ok(cm.pins().some((p) => p.id === 'crime-m2-target' && p.x === yard.x), 'the minimap points at the yard');
c.x = yard.x + 3; c.z = yard.z; c.spd = 12; run(0.5);
ok(rewards.length === 0, 'driving through the yard fast is not parking');
c.spd = 0.5; run(0.2);
ok(rewards.length === 1 && rewards[0][0] === 4000, `parked and stopped in the yard: 4000 Gold (${rewards[0]?.[0]})`);
run(9);
ok(carsRemoved === 1 && (cm as any).phase.m2 === 'idle', 'the police take the car away afterwards');
(cm as any).onAct('ok');

console.log('--- mission 2: wrecked car ---');
rewards.length = 0;
(cm as any).done.m2 = false; (cm as any).openPanel('m2'); (cm as any).onAct('accept');
const w = car as unknown as FakeCar;
killGang(); w.drv = true; run(0.2); w.okv = false; run(0.2);
ok((cm as any).phase.m2 === 'idle' && rewards.length === 0 && toasts.some((t) => t.includes('destroyed')), 'a destroyed VIP car fails the mission');
(cm as any).onAct('ok');
(cm as any).done.m2 = false; (cm as any).openPanel('m2'); (cm as any).onAct('accept');
for (let i = 0; i < 100; i++) cm.hurt(12, false);
ok((cm as any).phase.m2 === 'idle' && toasts.some((t) => t.includes('shot down')), 'being shot down fails the mission');
(cm as any).done.m2 = true;
(cm as any).openPanel('m2'); (cm as any).onAct('accept');
ok((cm as any).phase.m2 === 'idle', 'a completed mission cannot be played again');
console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);
