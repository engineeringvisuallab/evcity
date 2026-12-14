// Hunting bag + fine (pure): npx tsx scripts/hunting-test.ts
import { HuntBag, carcassKg, meatOffer, meatFresh } from '../src/hunting/HuntBag';
import { GoldConfig } from '../src/economy/Gold';
let fails = 0;
const ok = (c: boolean, m: string): void => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
ok(GoldConfig.huntFine === 1000, 'hunting fine is 1000 Gold per animal');
ok(carcassKg('rabbit', 1) < carcassKg('deer', 1) && carcassKg('deer', 1) < carcassKg('elephant', 1), `weights make sense (rabbit ${carcassKg('rabbit', 1)}, deer ${carcassKg('deer', 1)}, elephant ${carcassKg('elephant', 1)} kg)`);
ok(carcassKg('deer', 1.2) > carcassKg('deer', 0.8), 'a bigger individual weighs more');
const b = new HuntBag();
const a = b.add('হরিণ', 90, 'animal', 0), c = b.add('ময়ূর', 5, 'animal', 0);
ok(b.items.length === 2 && b.totalKg() === 95, 'the bag keeps what was picked up');
ok(b.remove(a.id)?.name === 'হরিণ' && b.items.length === 1 && b.remove(999) === null, 'drop an item');
ok(c.id !== a.id, 'every item has its own id');
// meat market (2026-12-13)
const deer = new HuntBag().add('হরিণ', 90, 'animal', 0, 'deer');
const fresh = meatOffer(deer, 0, 1) as number, old = meatOffer(deer, 1800, 1) as number;
ok(fresh > 5000 && fresh < 20000, `a fresh 90 kg deer sells for ${fresh} Gold`);
ok(old < fresh * 0.6 && old > fresh * 0.35, `after 30 minutes the meat is worth ${Math.round((old / fresh) * 100)}% (${old} Gold)`);
ok(meatFresh(deer, 1e9) === 0.4, 'meat never goes below 40%');
ok(meatOffer(new HuntBag().add('বাঘ', 200, 'animal', 0, 'tiger'), 0, 1) === null, 'the arotdar does not buy a tiger');
ok(meatOffer(new HuntBag().add('কুকুর', 18, 'animal', 0, 'dog'), 0, 1) === null, 'the arotdar does not buy a dog');
ok((meatOffer(new HuntBag().add('পাখি', 0.6, 'bird', 0), 0, 1) as number) > 0, 'a bird with no species still sells');
ok((meatOffer(deer, 0, 0.93) as number) < fresh, 'a village market pays less');
console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);
