// The saved game: player name, progress (the game's own localStorage records) and where the player was.
// Kept in Documents/EVCity/save.json when the local server runs, and in the browser as a fallback.
export interface SavePoint { x: number; y: number; z: number; vehicle?: { id: string; yaw: number } }
export interface SaveData { id: string; name: string; time: number; point: SavePoint | null; progress: Record<string, string> }

const LOCAL = 'evcity.save.v1';
const URL_ = '/__evcity/save';
const HEADERS = { 'x-evcity-save': '1', 'content-type': 'application/json' };
/** Progress records; graphics and other settings are not part of a game and are never reset. */
export const PROGRESS_KEYS = ['evcity.gold.v2', 'evc.missions.v1', 'evc.crime.v1', 'spokenEnglish.done', 'spokenEnglish.visits'];

const valid = (s: unknown): s is SaveData => !!s && typeof (s as SaveData).name === 'string' && typeof (s as SaveData).time === 'number' && typeof (s as SaveData).progress === 'object';

/** A file or record with many games ({ slots }), or the older single save. */
function slotsOf(j: unknown): SaveData[] {
  const list = (j as { slots?: unknown })?.slots;
  if (Array.isArray(list)) return list.filter(valid);
  return valid(j) ? [{ ...j, id: j.id ?? 'first' }] : [];
}
const localSlots = (): SaveData[] => { try { return slotsOf(JSON.parse(localStorage.getItem(LOCAL) ?? 'null')); } catch { return []; } };

/** Every saved game, the latest first. */
export async function loadSaves(): Promise<SaveData[]> {
  let found = localSlots();
  try {
    const r = await fetch(URL_, { headers: HEADERS, cache: 'no-store' });
    if (r.ok) found = [...found, ...slotsOf(await r.json())];
  } catch { /* no local server */ }
  const byId = new Map<string, SaveData>();
  for (const s of found.sort((a, b) => a.time - b.time)) byId.set(s.id, s);
  return [...byId.values()].sort((a, b) => b.time - a.time);
}

export function readProgress(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of PROGRESS_KEYS) { const v = localStorage.getItem(k); if (v !== null) out[k] = v; }
  return out;
}

/** Put a save's progress in place (null = new game). Must run before the game code loads. */
export function applyProgress(s: SaveData | null): void {
  try {
    for (const k of PROGRESS_KEYS) {
      const v = s?.progress[k];
      if (typeof v === 'string') localStorage.setItem(k, v); else localStorage.removeItem(k);
    }
  } catch { /* storage blocked */ }
}

/** true = written to the folder, false = only in the browser. */
export async function writeSave(s: SaveData): Promise<boolean> {
  const body = JSON.stringify(s);
  try { localStorage.setItem(LOCAL, JSON.stringify({ slots: [...localSlots().filter((o) => o.id !== s.id), s] })); } catch { /* full or blocked */ }
  try { return (await fetch(URL_, { method: 'PUT', headers: HEADERS, body, keepalive: true })).ok; } catch { return false; }
}
