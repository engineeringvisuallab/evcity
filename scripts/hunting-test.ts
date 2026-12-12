// Hunting bag + fine (pure): npx tsx scripts/hunting-test.ts
import { HuntBag, carcassKg } from '../src/hunting/HuntBag';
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
console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);
