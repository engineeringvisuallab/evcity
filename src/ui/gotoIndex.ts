// Every named place of the map, for the search box of the 0 key (GotoPanel). Data only: positions come from the game's own lists.
import { bn } from '../i18n/bn';
import { FACILITIES, WORLD_ZONES } from '../city/WorldZones';
import { ENGINEERING_AREAS } from '../city/EngineeringZones';
import { STATIONS } from '../rail/RailPlan';
import { ROAD_STATION_SITES } from '../parking/RoadStationSites';
import { SELL_HUBS } from '../hunting/FishMarket';
import { gameSites } from '../english/sites';
import { SITE } from '../fishing/site';

export interface NamedPlace { label: string; x: number; z: number; group: string; keys: string }

const words = (id: string): string => id.replace(/-/g, ' ');

export function namedPlaces(): NamedPlace[] {
  const out: NamedPlace[] = [];
  const add = (label: string, x: number, z: number, group: string, keys: string): void => { out.push({ label, x, z, group, keys }); };
  const names = bn.worldZones.names;
  const english = new Map(gameSites().map((s) => [s.id, s.name]));

  const FISH = '🐟 মাছ (Fish)';
  add('ফিশিং হারবার: মাছের হল ও বরফকল (Fish processing hub)', 1148, 2890, FISH, 'fish processing hub harbour harbor ice plant মাছ প্রসেসিং হাব');
  for (const m of SELL_HUBS) add(m.bn, m.x, m.z, FISH, `fish market arot sell hub bazar hat মাছ বাজার আড়ত হাট ${words(m.id)}`);
  add('ফিশিং ব্রিজ (মাছ ধরার সেতু)', SITE.x, SITE.z0 - 6, FISH, 'fishing bridge ghat pier');
  add('দক্ষিণ নদীর মাছের ঘাট', 103, 1007, FISH, 'fishing ghat south river');
  add('পুরান বাজার নদীর ঘাট', 503, 410, FISH, 'fishing ghat old bazar river');
  add('গ্রামের নদীর ঘাট', 2834, -1072, FISH, 'fishing ghat village river');

  for (const a of ENGINEERING_AREAS) {
    add(names[a.id] ?? a.id, (a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2, '🛠️ ইঞ্জিনিয়ারিং এলাকা', `${words(a.id)} ${english.get(a.id) ?? ''} engineering`);
  }
  for (const z of WORLD_ZONES) {
    if (z.kind === 'sea') continue;
    add(names[z.id] ?? z.id, z.x, z.z, '🗺️ অঞ্চল', `${words(z.id)} ${z.kind}`);
  }
  for (const f of FACILITIES) {
    add(names[f.id] ?? f.id, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, '✈️ বিমানবন্দর · বন্দর · সেনা ক্যাম্প', `${words(f.id)} ${f.kind}`);
    for (const a of f.areas) {
      add(bn.worldZones.facility[a.id] ?? a.id, (a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2, '✈️ বিমানবন্দর · বন্দর · সেনা ক্যাম্প', `${words(a.id)} ${a.kind}`);
    }
  }
  for (const st of STATIONS) add(bn.rail.station[st.id] ?? st.id, st.x, st.z, '🚉 রেল স্টেশন', `rail railway station ${words(st.id)}`);
  for (const s of ROAD_STATION_SITES) add(s.nameBn, s.x, s.z, '⛽ ফুয়েল ও চার্জিং', s.kind === 'fuel' ? 'fuel petrol pump station' : 'ev charge charging point');
  for (const s of gameSites()) if (s.id === 'place-mall') add('সিটি মল', s.x, s.z, '🏬 অন্যান্য', 'city mall shopping');
  add('পাহাড়ি রাস্তা (Pahari road)', -1408, -4381, '🏬 অন্যান্য', 'pahari mountain valley road R2-2');
  return out;
}
