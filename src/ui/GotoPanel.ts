import { UI_FONT } from './theme';

/** A ready-made destination: a button in the box that takes the player straight to (x, z). */
export interface GotoPlace {
  label: string;
  x: number;
  z: number;
  /** ground height there (shown as Z) */
  elev?: number;
  /** hidden until something is typed in the search box */
  searchOnly?: boolean;
  /** buttons with the same group name stand together under one heading */
  group?: string;
  /** runs after a successful jump (the Real Site Visit buttons open the tour menu here) */
  after?: () => void;
  /** extra search words (Bangla + English spellings) for the search box */
  keys?: string;
}

/** lower-case, letters / digits only (Bangla kept), for the search box */
const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]+/g, '');

/**
 * "0" key: a search box for every named place + X / Y / Z boxes. On screen the civil-engineering names are used: X = east, Y = south
 * (the game's world z), Z = height (the game's world y, optional). `onGo(x, z, elev)` takes world x, z and the height.
 * `onGo` returns null when it worked (the box closes) or a Bangla message when it could not (the box stays open and shows it).
 * `blocked()` = true while the player is not walking (vehicle, boat, helicopter, train, plane, inside a building ...): the key is then left alone.
 * The UI owns no game logic.
 */
export class GotoPanel {
  private overlay = document.createElement('div');
  private panel = document.createElement('div');
  private inX = document.createElement('input');
  private inY = document.createElement('input');
  private inZ = document.createElement('input');
  private note = document.createElement('div');
  private inQ = document.createElement('input');
  private entries: { btn: HTMLButtonElement; hay: string; searchOnly: boolean; head: HTMLElement; grid: HTMLElement; members: HTMLButtonElement[] }[] = [];

  constructor(
    parent: HTMLElement,
    private onGo: (x: number, z: number, elev?: number) => string | null,
    /** The canvas: pointer lock is requested again on it after a successful jump, so the game goes on without an extra click. */
    private lockTarget: HTMLElement | undefined,
    private blocked: () => boolean,
    /** Where the player stands now (shown as the hint inside the boxes). */
    private here: () => { x: number; y: number; z: number },
    /** The text shown when the key is pressed while the player is not walking. */
    private blockedText: string,
    private toast: (text: string) => void,
    /** Quick buttons above the X / Z boxes (the Engineering Institute campus ...). Optional. */
    private places: GotoPlace[] = [],
  ) {
    Object.assign(this.overlay.style, {
      position: 'fixed', inset: '0', zIndex: '86', display: 'none', alignItems: 'center', justifyContent: 'center',
      padding: '20px', background: 'rgba(3,10,14,.74)', backdropFilter: 'blur(6px)', pointerEvents: 'auto',
    });
    Object.assign(this.panel.style, {
      width: 'min(420px,96vw)', borderRadius: '20px', border: '1px solid rgba(255,255,255,.2)',
      background: 'linear-gradient(155deg,#172b30,#0b171b)', color: '#fff', padding: '24px',
      boxShadow: '0 24px 70px rgba(0,0,0,.5)', fontFamily: UI_FONT,
    });

    const title = document.createElement('div');
    title.textContent = '📍 কোথায় যেতে চান?';
    Object.assign(title.style, { fontSize: '22px', fontWeight: '800', marginBottom: '6px' });
    const sub = document.createElement('div');
    sub.textContent = 'জায়গার নাম বা X Y লিখে খুঁজুন। X = পূর্ব, Y = দক্ষিণ, Z = উচ্চতা (না দিলে মাটিতে)। বন্ধ করতে 0 বা Esc।';
    Object.assign(sub.style, { fontSize: '14px', color: 'rgba(255,255,255,.7)', lineHeight: '1.65', marginBottom: '16px' });

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:10px;';
    for (const [el, label] of [[this.inX, 'X (পূর্ব)'], [this.inY, 'Y (দক্ষিণ)'], [this.inZ, 'Z (উচ্চতা)']] as const) {
      const wrap = document.createElement('label');
      wrap.style.cssText = 'flex:1;min-width:0;display:block;font-size:13px;color:rgba(255,255,255,.75);';
      wrap.textContent = label;
      el.type = 'text';
      el.inputMode = 'decimal';
      el.autocomplete = 'off';
      el.spellcheck = false;
      Object.assign(el.style, {
        display: 'block', width: '100%', boxSizing: 'border-box', marginTop: '4px', padding: '10px 12px', borderRadius: '10px',
        border: '1px solid rgba(255,255,255,.25)', background: 'rgba(255,255,255,.08)', color: '#fff', font: `600 16px ${UI_FONT}`, outline: 'none',
      });
      // typing must never reach the game (digits are debug keys, WASD would move the player)
      el.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); this.go(); }
        else if (e.code === 'Escape') { e.preventDefault(); this.close(); }
      });
      el.addEventListener('keyup', (e) => e.stopPropagation());
      wrap.appendChild(el);
      row.appendChild(wrap);
    }

    Object.assign(this.note.style, { display: 'none', marginTop: '14px', padding: '9px 12px', borderRadius: '10px', background: 'rgba(220,60,60,.2)', border: '1px solid rgba(255,120,120,.5)', fontSize: '14px', lineHeight: '1.55' });

    const btns = document.createElement('div');
    btns.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;margin-top:18px;';
    const mk = (text: string, primary: boolean, fn: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      Object.assign(b.style, {
        border: primary ? '1px solid #ffd21f' : '1px solid rgba(255,255,255,.25)', borderRadius: '10px', padding: '9px 16px',
        background: primary ? 'rgba(255,210,31,.2)' : 'rgba(255,255,255,.08)', color: '#fff', font: `600 14px ${UI_FONT}`, cursor: 'pointer',
      });
      b.addEventListener('click', fn);
      return b;
    };
    btns.append(mk('বন্ধ করুন', false, () => this.close()), mk('যান', true, () => this.go()));

    this.panel.append(title, sub);
    // search box: type a place name (Bangla or English), Enter = the first match
    Object.assign(this.inQ.style, {
      display: 'block', width: '100%', boxSizing: 'border-box', margin: '2px 0 12px', padding: '11px 14px', borderRadius: '12px',
      border: '1px solid #ffd21f', background: 'rgba(255,210,31,.1)', color: '#fff', font: `600 16px ${UI_FONT}`, outline: 'none',
    });
    this.inQ.type = 'text';
    this.inQ.autocomplete = 'off';
    this.inQ.spellcheck = false;
    this.inQ.placeholder = '🔍 নাম বা X Y: fish hub, airport, mall, 160 192';
    this.inQ.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        const xy = this.coords(this.inQ.value);
        const first = this.entries.find((q) => q.btn.style.display !== 'none');
        if (xy) this.jump(xy);
        else if (first) first.btn.click();
        else this.fail('এই নামে কোনো জায়গা পাওয়া যায়নি।');
      } else if (e.code === 'Escape') { e.preventDefault(); this.close(); }
    });
    this.inQ.addEventListener('keyup', (e) => e.stopPropagation());
    this.inQ.addEventListener('input', () => this.filter());
    this.panel.appendChild(this.inQ);

    // searchOnly entries (the map's named places) stay hidden until something is typed
    const all: GotoPlace[] = [...this.places];
    if (all.length) {
      const quick = document.createElement('div');
      quick.style.cssText = 'display:flex;flex-direction:column;gap:6px;margin-bottom:16px;max-height:42vh;overflow-y:auto;padding-right:4px;';
      const groups: string[] = [];
      for (const p of all) if (!groups.includes(p.group ?? '')) groups.push(p.group ?? '');
      for (const gname of groups) {
        const head = document.createElement('div');
        if (gname) {
          head.textContent = gname;
          head.style.cssText = 'font-size:13px;font-weight:700;color:rgba(255,255,255,.8);margin-top:6px;';
          quick.appendChild(head);
        }
        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;';
        const members: HTMLButtonElement[] = [];
        for (const p of all.filter((q) => (q.group ?? '') === gname)) {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = p.label;
          const at = document.createElement('div');
          at.textContent = `X ${Math.round(p.x)} · Y ${Math.round(p.z)}${p.elev === undefined ? '' : ` · Z ${Math.round(p.elev)}`}`;
          at.style.cssText = 'font-size:12px;font-weight:500;color:rgba(255,255,255,.65);margin-top:3px;';
          b.appendChild(at);
          Object.assign(b.style, {
            border: '1px solid rgba(0,229,255,.6)', borderRadius: '10px', padding: '10px 12px', textAlign: 'left',
            background: 'rgba(0,229,255,.14)', color: '#fff', font: `700 14px ${UI_FONT}`, cursor: 'pointer',
          });
          b.addEventListener('click', () => {
            const err = this.onGo(p.x, p.z);
            if (err) this.fail(err);
            else {
              this.toast(`📍 ${p.label}`);
              this.close(true);
              p.after?.();
            }
          });
          grid.appendChild(b);
          members.push(b);
          this.entries.push({ btn: b, hay: norm(`${p.label} ${p.keys ?? ''} ${gname}`), searchOnly: !!p.searchOnly, head, grid, members });
        }
        quick.appendChild(grid);
      }
      this.panel.appendChild(quick);
      this.filter();
    }
    this.panel.append(row, this.note, btns);
    this.overlay.appendChild(this.panel);
    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.close(); });
    parent.appendChild(this.overlay);
    // capture phase: the 0 key is taken before the game sees it
    window.addEventListener('keydown', this.onKey, true);
  }

  get isOpen(): boolean {
    return this.overlay.style.display === 'flex';
  }

  open(): void {
    const h = this.here();
    this.inX.placeholder = String(Math.round(h.x));
    this.inY.placeholder = String(Math.round(h.z));
    this.inZ.placeholder = String(Math.round(h.y));
    this.note.style.display = 'none';
    this.overlay.style.display = 'flex';
    if (document.pointerLockElement) document.exitPointerLock(); // the mouse is needed for the boxes
    this.inX.value = '';
    this.inY.value = '';
    this.inZ.value = '';
    this.inQ.value = '';
    this.filter();
    if (this.entries.length) this.inQ.focus();
    else {
      this.inX.focus();
      this.inX.select();
    }
  }

  close(relock = false): void {
    this.overlay.style.display = 'none';
    this.inX.blur();
    this.inY.blur();
    this.inZ.blur();
    this.inQ.blur();
    if (relock) this.relock();
  }

  private relock(): void {
    try {
      const p = (this.lockTarget as (HTMLElement & { requestPointerLock(): Promise<void> | void }) | undefined)?.requestPointerLock();
      if (p && typeof (p as Promise<void>).catch === 'function') (p as Promise<void>).catch(() => undefined);
    } catch {
      /* the browser refused: the first click on the game locks it again */
    }
  }

  /** "160 192" or "160, 192, 30" (X Y and optionally Z), nothing else; "X 160 Y 192 Z 30" works too. */
  private coords(text: string): number[] | null {
    const t = text.replace(/[xyz]\s*[=:]?/gi, ' ').replace(/,/g, ' ').trim();
    if (!/^-?\d+(\.\d+)?(\s+-?\d+(\.\d+)?){1,2}$/.test(t)) return null;
    return t.split(/\s+/).map(Number);
  }

  /** Numbers from the three boxes (all of them may also be typed into the first box alone). */
  private parse(): number[] | null {
    const x = this.inX.value.trim(), y = this.inY.value.trim(), z = this.inZ.value.trim();
    if (!y) return this.coords(z ? `${x} ${z}` : x);
    const v = this.coords(`${x} ${y} ${z}`);
    return x && v ? v : null;
  }

  private go(): void {
    const v = this.parse();
    if (!v) return this.fail('X আর Y সংখ্যায় লিখুন (যেমন X = 160, Y = 192)।');
    this.jump(v);
  }

  private jump(v: number[]): void {
    const err = this.onGo(v[0]!, v[1]!, v[2]);
    if (err) return this.fail(err);
    this.close(true);
  }

  /** Show the buttons that match the search box (empty box: the quick places only). */
  private filter(): void {
    const words = this.inQ.value.split(/\s+/).map(norm).filter(Boolean);
    for (const e of this.entries) {
      const ok = words.length ? words.every((w) => e.hay.includes(w)) : !e.searchOnly;
      e.btn.style.display = ok ? '' : 'none';
    }
    for (const e of this.entries) {
      const any = e.members.some((b) => b.style.display !== 'none');
      e.grid.style.display = any ? 'grid' : 'none';
      e.head.style.display = any ? '' : 'none';
    }
    this.note.style.display = 'none';
  }

  private fail(text: string): void {
    this.note.textContent = text;
    this.note.style.display = 'block';
  }

  private onKey = (e: KeyboardEvent): void => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.code === 'Escape' && this.isOpen) {
      e.stopImmediatePropagation();
      this.close();
      return;
    }
    if (e.code !== 'Digit0' && e.code !== 'Numpad0') return;
    if (e.repeat) return;
    if (this.isOpen) {
      e.preventDefault();
      e.stopImmediatePropagation();
      this.close(true);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (this.blocked()) {
      this.toast(this.blockedText);
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    this.open();
  };

  dispose(): void {
    window.removeEventListener('keydown', this.onKey, true);
    this.overlay.remove();
  }
}
