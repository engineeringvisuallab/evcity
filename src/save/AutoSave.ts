// Auto save: every 20 s (only when something changed), 1.5 s after the Gold purse changes, and when the game is hidden or closed. Tiny and off the frame loop.
import { readProgress, writeSave, type SavePoint } from './SaveStore';

const EVERY = 20_000;

export function autoSave(id: string, name: string, point: SavePoint | null, where: () => SavePoint | null): void {
  let last = '';
  const chip = document.createElement('div');
  chip.style.cssText = 'position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:50;padding:3px 10px;border-radius:8px;background:rgba(0,0,0,.6);color:#fff;font-size:12px;pointer-events:none;display:none';
  document.body.append(chip);
  const save = async (): Promise<void> => {
    const p = where(); // null in a boat / helicopter / train: keep the last place on land
    if (p) point = p;
    const progress = readProgress();
    const key = JSON.stringify([point && [Math.round(point.x), Math.round(point.z), point.vehicle?.id], progress]);
    if (key === last) return;
    last = key;
    const inFolder = await writeSave({ id, name, time: Date.now(), point, progress });
    chip.textContent = `💾 ${name}: ${inFolder ? 'saved' : 'saved (browser only)'} · ${new Date().toLocaleString()}`;
    chip.style.display = 'block';
    setTimeout(() => (chip.style.display = 'none'), 2000);
  };
  setInterval(() => void save(), EVERY);
  let soon = 0;
  window.addEventListener('evcity-progress-changed', () => { window.clearTimeout(soon); soon = window.setTimeout(() => void save(), 1500); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) void save(); });
  window.addEventListener('pagehide', () => void save());
}
