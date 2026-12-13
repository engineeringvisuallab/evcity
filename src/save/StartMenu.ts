// Before the game loads: Continue the saved game, or start a new one with a player name.
import { applyProgress, loadSaves, writeSave, type SaveData } from './SaveStore';

export interface Session { id: string; name: string; point: SaveData['point'] }

export async function startMenu(): Promise<Session> {
  const saves = await loadSaves();
  return new Promise((resolve) => {
    const el = (tag: string, css: string, text = ''): HTMLElement => { const e = document.createElement(tag); e.style.cssText = css; e.textContent = text; return e; };
    const wrap = el('div', 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:#0b1520;font-family:"Noto Sans Bengali",sans-serif;color:#fff');
    const box = el('div', 'display:flex;flex-direction:column;gap:12px;width:min(340px,86vw);text-align:center');
    wrap.append(box);
    const button = (text: string, color: string, on: () => void): HTMLElement => { const b = el('button', `padding:12px;border:0;border-radius:10px;font:600 16px inherit;color:#fff;cursor:pointer;background:${color}`, text); b.onclick = on; return b; };
    const done = (s: Session): void => { wrap.remove(); resolve(s); };
    const newGame = (): void => {
      const input = el('input', 'padding:12px;border-radius:10px;border:1px solid #456;background:#132233;color:#fff;font-size:16px;text-align:center') as HTMLInputElement;
      input.placeholder = 'Player name'; input.maxLength = 24; 
      const go = (): void => {
        const name = input.value.trim() || 'Player';
        const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        applyProgress(null);
        void writeSave({ id, name, time: Date.now(), point: null, progress: {} });
        done({ id, name, point: null });
      };
      input.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') go(); };
      box.replaceChildren(el('h2', 'margin:0', 'নতুন গেম / New Game'), input);
      if (saves.length) box.append(el('div', 'color:#94a3b8;font-size:13px', 'আগের সেভগুলো থেকে যাবে (old saves are kept)'));
      box.append(button('শুরু করো / Start', '#16a34a', go));
      if (saves.length) box.append(button('Back', '#475569', main));
      input.focus();
    };
    const main = (): void => {
      if (!saves.length) return newGame();
      const list = el('div', 'display:flex;flex-direction:column;gap:8px;max-height:55vh;overflow-y:auto');
      for (const g of saves) {
        const b = button(`▶ ${g.name} — ${new Date(g.time).toLocaleString()}`, g === saves[0] ? '#16a34a' : '#1e3a5f', () => { applyProgress(g); done({ id: g.id, name: g.name, point: g.point }); });
        b.style.flexShrink = '0';
        list.append(b);
      }
      box.replaceChildren(el('h2', 'margin:0', 'Continue'), list, button('+ New Game', '#475569', newGame));
    };
    document.body.append(wrap);
    main();
  });
}
