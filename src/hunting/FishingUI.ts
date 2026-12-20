// FISHING (real): the screens. FishingHUD = what you see while you fish (throw power, line tension, tired fish, bait / rod / basket chip).
// FishMarketUI = the H panel: your basket, the fish market (paikari offers, haggling, selling), the tackle shop and the record book.
// Both are plain DOM, no game logic: the rules are in Fishing.ts / FishMarket.ts.
import { bn, bnDigits } from '../i18n';
import { GoldConfig } from '../economy/Gold';
import { UI_FONT } from '../ui/theme';
import { BAITS, BAIT_ORDER, FISH_BY_ID, RODS, ROD_ORDER, type BaitId, type RodId } from './FishSpecies';
import { BASKET_MAX, type FishProfile } from './FishBasket';
import { meatFresh, meatOffer, type HuntBag } from './HuntBag';
import { SELL_HUBS, HAGGLE_MAX, MarketLedger, dayRate, marketAt, nearestMarket, offerFor, sellFish, type Buyer, type FishMarketSpot } from './FishMarket';
import { SELL_RANGE, canSellHere, fishFresh, sellBedFish, sellBedMeat } from '../economy/CargoBed';
import type { CargoSystem } from '../economy/CargoSystem';

const N = (n: number): string => bnDigits(Math.round(n).toLocaleString('en-US'));
const KG = (n: number): string => bnDigits(n.toFixed(2).replace(/\.?0+$/, '')) + ' কেজি';
const PCT = (n: number): string => bnDigits(String(Math.round(n * 100))) + '%';

export interface FightView { tension: number; stamina: number; dist: number; hint: string; danger: boolean }

/** The on-screen part of fishing. */
export class FishingHUD {
  private root = document.createElement('div');
  private hintEl = document.createElement('div');
  private powerWrap = document.createElement('div');
  private powerFill = document.createElement('div');
  private fightWrap = document.createElement('div');
  private tenFill = document.createElement('div');
  private staFill = document.createElement('div');
  private distEl = document.createElement('div');
  private chip = document.createElement('div');

  constructor(parent: HTMLElement) {
    Object.assign(this.root.style, { position: 'fixed', left: '50%', bottom: '120px', transform: 'translateX(-50%)', width: 'min(360px,90vw)', zIndex: '39', pointerEvents: 'none', fontFamily: UI_FONT, color: '#fff', textAlign: 'center', display: 'none' } satisfies Partial<CSSStyleDeclaration>);
    Object.assign(this.hintEl.style, { font: `600 15px/1.4 ${UI_FONT}`, textShadow: '0 1px 4px #000', marginBottom: '8px', padding: '4px 10px', borderRadius: '10px', background: 'rgba(8,12,22,.6)', display: 'inline-block' });
    const bar = (fill: HTMLElement, label: string, h: number, grad: string): HTMLElement => {
      const w = document.createElement('div');
      w.style.cssText = 'margin:4px 0;';
      const l = document.createElement('div');
      l.textContent = label;
      l.style.cssText = 'font:500 11px/1 ' + UI_FONT + ';opacity:.85;margin-bottom:2px;text-align:left;text-shadow:0 1px 3px #000';
      const b = document.createElement('div');
      b.style.cssText = `height:${h}px;border-radius:${h}px;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.25);overflow:hidden;position:relative`;
      fill.style.cssText = `height:100%;width:0;background:${grad};transition:width .06s linear`;
      b.appendChild(fill);
      w.append(l, b);
      return w;
    };
    this.powerWrap.appendChild(bar(this.powerFill, 'ছোড়ার জোর (K ধরে রাখুন, ছাড়লে ছুঁড়বে)', 14, 'linear-gradient(90deg,#4ade80,#facc15,#ef4444)'));
    this.fightWrap.append(bar(this.tenFill, 'সুতার টান', 16, 'linear-gradient(90deg,#4ade80 0,#4ade80 60%,#facc15 78%,#ef4444 100%)'), bar(this.staFill, 'মাছের শক্তি', 8, 'linear-gradient(90deg,#60a5fa,#a5f3fc)'), this.distEl);
    this.distEl.style.cssText = 'font:500 12px ' + UI_FONT + ';opacity:.9;text-shadow:0 1px 3px #000';
    this.powerWrap.style.display = 'none';
    this.fightWrap.style.display = 'none';
    this.root.append(this.hintEl, this.powerWrap, this.fightWrap);
    Object.assign(this.chip.style, { position: 'fixed', left: '14px', bottom: '14px', zIndex: '39', pointerEvents: 'none', font: `500 13px/1.5 ${UI_FONT}`, color: '#eaf3ff', background: 'rgba(8,12,22,.7)', padding: '7px 12px', borderRadius: '12px', display: 'none', whiteSpace: 'pre-line' } satisfies Partial<CSSStyleDeclaration>);
    parent.append(this.root, this.chip);
  }

  setChip(text: string | null): void { this.chip.style.display = text ? 'block' : 'none'; if (text) this.chip.textContent = text; }
  setHint(text: string | null, danger = false): void {
    this.root.style.display = text || this.powerWrap.style.display !== 'none' || this.fightWrap.style.display !== 'none' ? 'block' : 'none';
    this.hintEl.style.display = text ? 'inline-block' : 'none';
    if (text) { this.hintEl.textContent = text; this.hintEl.style.background = danger ? 'rgba(160,20,20,.75)' : 'rgba(8,12,22,.6)'; }
  }
  showPower(p: number | null): void {
    this.powerWrap.style.display = p === null ? 'none' : 'block';
    if (p !== null) { this.powerFill.style.width = `${Math.round(p * 100)}%`; this.root.style.display = 'block'; }
  }
  showFight(v: FightView | null): void {
    this.fightWrap.style.display = v ? 'block' : 'none';
    if (!v) return;
    this.root.style.display = 'block';
    this.tenFill.style.width = `${Math.round(Math.min(1.1, v.tension) / 1.1 * 100)}%`;
    this.staFill.style.width = `${Math.round(Math.max(0, v.stamina) * 100)}%`;
    this.distEl.textContent = `মাছ ${bnDigits(v.dist.toFixed(1))} মিটার দূরে`;
    this.setHint(v.hint, v.danger);
  }
  hideAll(): void { this.root.style.display = 'none'; this.powerWrap.style.display = 'none'; this.fightWrap.style.display = 'none'; this.chip.style.display = 'none'; }
  dispose(): void { this.root.remove(); this.chip.remove(); }
}

export interface FishMarketDeps {
  parent: HTMLElement;
  profile: FishProfile;
  lockTarget?: HTMLElement;
  now: () => number;
  playerXZ: () => { x: number; z: number };
  balance: () => number;
  /** Income / payment through the Economy (pop-up + balance chip). */
  earn: (gold: number, reason: string) => void;
  spend: (gold: number, reason: string) => void;
  toast: (t: string) => void;
  /** True while the H key must be left alone (driving, swimming, another menu open). */
  blocked: () => boolean;
  /** Called when a purchase changes the bait / rod (the fishing HUD chip refreshes). */
  changed: () => void;
  /** The hunting bag (animals shot and picked up). Since 2026-12-19 nothing is added to it: it only holds what an old save had. */
  hunt: HuntBag;
  /** The vehicles with an open bed (pickup / truck): what the player catches and shoots is carried there. */
  cargo: CargoSystem;
}

type Tab = 'load' | 'basket' | 'shop' | 'log' | 'hunt';

/** The H panel (modal, like the N vehicle menu): mouse + click buttons, Esc / H close it. */
export class FishMarketUI {
  private overlay = document.createElement('div');
  private panel = document.createElement('div');
  private style = document.createElement('style');
  private tab: Tab = 'load';
  private buyer = 0;
  private sel = -1;
  private note = '';
  private noteBad = false;
  private ledger = new MarketLedger();
  private rounds = new Map<number, number>();
  private lastMarket: string | null = null;
  private lastMeat: string | null = null;
  private lastLoad: string | null = null;
  private scanT = 0;

  constructor(private d: FishMarketDeps) {
    this.style.textContent = `
      .evc-fm button{font:600 13px ${UI_FONT};cursor:pointer;border-radius:9px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;padding:6px 10px}
      .evc-fm button:hover{background:rgba(255,210,31,.18);border-color:#ffd21f}
      .evc-fm button[disabled]{opacity:.4;cursor:not-allowed}
      .evc-fm .on{background:rgba(255,210,31,.25)!important;border-color:#ffd21f!important}
      .evc-fm .row{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:10px;background:rgba(255,255,255,.06);margin:5px 0}
      .evc-fm .row.sel{outline:2px solid #ffd21f}
      .evc-fm .g{color:#ffd21f;font-weight:800}
      .evc-fm .dim{opacity:.65;font-size:12px}
    `;
    document.head.appendChild(this.style);
    Object.assign(this.overlay.style, { position: 'fixed', inset: '0', zIndex: '85', display: 'none', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'rgba(3,10,14,.74)', backdropFilter: 'blur(6px)', pointerEvents: 'auto' } satisfies Partial<CSSStyleDeclaration>);
    this.panel.className = 'evc-fm';
    Object.assign(this.panel.style, { width: 'min(700px,96vw)', maxHeight: 'min(86vh,820px)', overflow: 'auto', borderRadius: '20px', border: '1px solid rgba(255,255,255,.2)', background: 'linear-gradient(155deg,#16303a,#0b171b)', color: '#fff', padding: '20px 22px', boxShadow: '0 24px 70px rgba(0,0,0,.5)', fontFamily: UI_FONT, lineHeight: '1.5' } satisfies Partial<CSSStyleDeclaration>);
    this.overlay.appendChild(this.panel);
    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.close(true); });
    this.panel.addEventListener('click', (e) => {
      const t = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null;
      if (t && !(t as HTMLButtonElement).disabled) this.act(t.dataset.act!);
    });
    d.parent.appendChild(this.overlay);
    window.addEventListener('keydown', this.onKey, true);
  }

  get isOpen(): boolean { return this.overlay.style.display === 'flex'; }

  open(): void {
    this.note = ''; this.sel = -1;
    this.tab = 'load';
    this.overlay.style.display = 'flex';
    if (document.pointerLockElement) document.exitPointerLock(); // the mouse is needed for the buttons
    this.render();
  }
  close(relock = false): void {
    this.overlay.style.display = 'none';
    if (relock) {
      try {
        const p = (this.d.lockTarget as (HTMLElement & { requestPointerLock(): Promise<void> | void }) | undefined)?.requestPointerLock();
        if (p && typeof (p as Promise<void>).catch === 'function') (p as Promise<void>).catch(() => undefined);
      } catch { /* the first click on the game locks it again */ }
    }
  }

  private onKey = (e: KeyboardEvent): void => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.code === 'KeyH') {
      if (e.repeat) return;
      if (this.d.blocked() && !this.isOpen) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (this.isOpen) this.close(true); else this.open();
      return;
    }
    if (!this.isOpen) return;
    if (e.code === 'Escape') { e.stopImmediatePropagation(); this.close(); return; }
    const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
    if (i >= 0) { e.preventDefault(); e.stopImmediatePropagation(); const m = this.here(); if (m && i < m.buyers.length && !e.repeat) { this.buyer = i; this.render(); } }
  };

  private here(): FishMarketSpot | null { const p = this.d.playerXZ(); return marketAt(p.x, p.z); }

  /** Every frame: tell the player when he walks into a fish market with fish in the basket; close the panel when he is away. */
  update(dt: number): void {
    this.scanT -= dt;
    if (this.scanT > 0) return;
    this.scanT = 0.6;
    const m = this.here();
    if (m && m.id !== this.lastMarket && this.d.profile.basket.length > 0 && !this.isOpen) this.d.toast(`🐟 ${m.bn} — H চাপুন, মাছ বেচুন`);
    this.lastMarket = m ? m.id : null;
    if (this.isOpen && this.tab === 'shop' && !m) { this.tab = 'basket'; this.render(); }
    if (m && m.id !== this.lastMeat && this.d.hunt.items.length > 0 && !this.isOpen) this.d.toast(`🥩 ${m.bn} — H চেপে শিকারের ঝুলিতে মাংস বেচুন`);
    this.lastMeat = m ? m.id : null;
    const pos = this.d.playerXZ();
    const nl = this.d.cargo.near(pos.x, pos.z, SELL_RANGE);
    const lm = m && nl && !nl.bed.isEmpty() && marketAt(nl.x, nl.z)?.id === m.id ? m.id : null;
    if (lm && lm !== this.lastLoad && !this.isOpen) this.d.toast(`🚚 ${m!.bn} — গাড়ির মাল বেচতে H চাপুন`);
    this.lastLoad = lm;
  }

  private act(a: string): void {
    const p = this.d.profile;
    const now = this.d.now();
    const m = this.here();
    const [k, v] = a.split(':');
    this.note = ''; this.noteBad = false;
    if (k === 'close') { this.close(true); return; }
    if (k === 'tab') { this.tab = v as Tab; this.sel = -1; }
    else if (k === 'buyer') this.buyer = Number(v);
    else if (k === 'pick') this.sel = Number(v);
    else if (k === 'haggle' && m) {
      const id = Number(v), r = this.rounds.get(id) ?? 0;
      if (r >= HAGGLE_MAX) { this.say('ক্রেতা আর দর বদলাবে না — এটাই শেষ কথা।', true); } else { this.rounds.set(id, r + 1); this.say(r + 1 >= HAGGLE_MAX ? 'ক্রেতা বলল: "এটাই শেষ দর!"' : 'ক্রেতা নতুন দর বলল।'); }
    } else if ((k === 'sell' || k === 'sellall') && m) {
      const buyer = m.buyers[this.buyer] ?? m.buyers[0];
      const ids = k === 'sell' ? [Number(v)] : p.basket.map((f) => f.id);
      if (!ids.length) return;
      const kg = p.basket.filter((f) => ids.includes(f.id)).reduce((s, f) => s + f.kg, 0);
      const gold = sellFish(p, ids, m, buyer, now, this.ledger, this.rounds);
      for (const id of ids) this.rounds.delete(id);
      this.sel = -1;
      if (gold > 0) { this.d.earn(gold, `মাছ বিক্রি (${buyer.bn})`); this.say(`${buyer.bn} ${KG(kg)} মাছ কিনল: +${N(gold)} ${bn.gold.unit}`); }
    } else if (k === 'bait') {
      const id = v as BaitId, b = BAITS[id];
      if (this.d.balance() < b.price) this.say(`${bn.gold.unit} কম — ${b.bn} ${N(b.price)} ${bn.gold.unit}`, true);
      else { this.d.spend(b.price, b.bn); p.buyBait(id); this.say(`${b.bn} কিনলেন: +${N(b.pack)}টা`); this.d.changed(); }
    } else if ((k === 'sellmeat' || k === 'sellmeatall') && m) {
      const bag = this.d.hunt;
      const items = k === 'sellmeat' ? bag.items.filter((q) => q.id === Number(v)) : [...bag.items];
      let total = 0, kg = 0, refused = 0;
      for (const it of items) {
        const g = meatOffer(it, now, m.sweet);
        if (g === null) { refused++; continue; }
        total += g; kg += it.kg; bag.remove(it.id);
      }
      if (total > 0) { this.d.earn(total, 'শিকারের মাংস বিক্রি'); this.say(`মাংসের আড়তদার ${KG(kg)} মাংস কিনল: +${N(total)} ${bn.gold.unit}${refused ? ` (${bnDigits(String(refused))}টা কিনল না)` : ''}`); }
      else if (refused) this.say('আড়তদার এই প্রাণী কেনে না — ফেলে দিন।', true);
    } else if (k === 'bsell' || k === 'bsellall' || k === 'bsellm' || k === 'bsellmall' || k === 'bdropf' || k === 'bdropm') {
      this.actLoad(k, Number(v), m, now);
    } else if (k === 'drop') { const it = this.d.hunt.remove(Number(v)); if (it) this.say(`${it.name} ফেলে দিলেন`); }
    else if (k === 'usebait') { p.bait = v as BaitId; this.d.changed(); }
    else if (k === 'rod') {
      const id = v as RodId, r = RODS[id];
      if (p.ownedRods.has(id)) { p.equip(id); this.say(`${r.bn} হাতে নিলেন`); this.d.changed(); }
      else if (this.d.balance() < r.price) this.say(`${bn.gold.unit} কম — ${r.bn} ${N(r.price)} ${bn.gold.unit}`, true);
      else { this.d.spend(r.price, r.bn); p.buyRod(id); this.say(`${r.bn} কিনলেন!`); this.d.changed(); }
    } else if (k === 'ice') {
      if (p.hasIce) this.say('বরফের বাক্স আপনার আছে।');
      else if (this.d.balance() < 900) this.say(`${bn.gold.unit} কম — বরফের বাক্স ৯০০ ${bn.gold.unit}`, true);
      else { this.d.spend(900, 'বরফের বাক্স'); p.hasIce = true; this.say('বরফের বাক্স কিনলেন — মাছ অনেক দেরিতে পচবে।'); this.d.changed(); }
    }
    this.render();
  }

  private say(t: string, bad = false): void { this.note = t; this.noteBad = bad; }

  /** CARGO: selling / dropping what lies on the bed of the vehicle near the player. Both the player and the vehicle must be inside the same market. */
  private actLoad(k: string, id: number, m: FishMarketSpot | null, now: number): void {
    const pos = this.d.playerXZ();
    const nl = this.d.cargo.near(pos.x, pos.z, SELL_RANGE);
    if (!nl) { this.say('কাছে গাড়ি নেই।', true); return; }
    const bed = nl.bed, ice = this.d.profile.hasIce;
    if (k === 'bdropf') { const f = bed.removeFish(id); if (f) this.say(`${FISH_BY_ID[f.sp]?.bn ?? f.sp} ফেলে দিলেন`); return; }
    if (k === 'bdropm') { const it = bed.removeMeat(id); if (it) this.say(`${it.name} নামিয়ে ফেলে দিলেন`); return; }
    const why = canSellHere(m, marketAt(nl.x, nl.z));
    if (why || !m) { this.say(why ?? 'বাজারের ভেতরে দাঁড়ান।', true); return; }
    const buyer = m.buyers[this.buyer] ?? m.buyers[0];
    let gold = 0, kg = 0, mGold = 0, mKg = 0, refused = 0;
    if (k === 'bsell' || k === 'bsellall') {
      const r = sellBedFish(bed, k === 'bsell' ? [id] : bed.fish.map((f) => f.id), m, buyer, now, ice, this.ledger, this.rounds);
      gold = r.gold; kg = r.kg;
      this.d.profile.earned += gold;
    }
    if (k === 'bsellm' || k === 'bsellmall' || k === 'bsellall') {
      const r = sellBedMeat(bed, k === 'bsellm' ? [id] : bed.meat.map((q) => q.id), m, now);
      mGold = r.gold; mKg = r.kg; refused = r.refused;
    }
    this.sel = -1;
    if (gold > 0) this.d.earn(gold, `মাছ বিক্রি (${buyer.bn})`);
    if (mGold > 0) this.d.earn(mGold, 'শিকারের মাংস বিক্রি');
    const parts: string[] = [];
    if (gold > 0) parts.push(`${buyer.bn} ${KG(kg)} মাছ কিনল: +${N(gold)} ${bn.gold.unit}`);
    if (mGold > 0) parts.push(`মাংসের আড়তদার ${KG(mKg)} মাংস কিনল: +${N(mGold)} ${bn.gold.unit}`);
    if (refused) parts.push(`${bnDigits(String(refused))}টা প্রাণী আড়তদার কিনল না — নামিয়ে ফেলুন`);
    if (parts.length) this.say(parts.join(' · '), gold + mGold === 0);
  }

  private render(): void {
    const now = this.d.now();
    const pos = this.d.playerXZ();
    const m = marketAt(pos.x, pos.z);
    const buyer = m ? m.buyers[Math.min(this.buyer, m.buyers.length - 1)] : null;
    const nearL = this.d.cargo.near(pos.x, pos.z, SELL_RANGE);
    const oldBasket = this.d.profile.basket.length > 0, oldBag = this.d.hunt.items.length > 0;
    if ((this.tab === 'basket' && !oldBasket) || (this.tab === 'hunt' && !oldBag)) this.tab = 'load';
    const tabs: [Tab, string][] = [['load', `🚚 গাড়ির মাল${nearL ? ` (${bnDigits(String(nearL.bed.count()))})` : ''}`]];
    if (oldBasket) tabs.push(['basket', `🧺 পুরনো ঝুড়ি (${bnDigits(String(this.d.profile.basket.length))})`]);
    tabs.push(['shop', '🛒 টোপ-ছিপের দোকান']);
    if (oldBag) tabs.push(['hunt', `🎒 পুরনো ঝুলি (${bnDigits(String(this.d.hunt.items.length))})`]);
    tabs.push(['log', '📖 রেকর্ড']);
    let h = `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><div style="font-size:22px;font-weight:800;flex:1">🎣 মাছ ধরা ও আড়ত</div><div class="g">💰 ${N(this.d.balance())} ${bn.gold.unit}</div><button data-act="close">বন্ধ [H]</button></div>`;
    h += `<div class="dim" style="margin:4px 0 10px">${m ? `আপনি এখন: <b>${m.bn}</b> এ — ক্রেতাদের দর দেখে বেচুন।` : this.farText(pos)}</div>`;
    h += `<div style="display:flex;gap:6px;margin-bottom:8px">${tabs.map(([t, l]) => `<button data-act="tab:${t}" class="${this.tab === t ? 'on' : ''}"${t === 'shop' && !m ? ' disabled' : ''}>${l}</button>`).join('')}</div>`;
    if (this.tab === 'load') h += this.renderLoad(m, buyer, now, nearL);
    else if (this.tab === 'basket') h += this.renderBasket(m, buyer, now);
    else if (this.tab === 'shop' && m) h += this.renderShop();
    else if (this.tab === 'hunt') h += this.renderHunt();
    else h += this.renderLog();
    if (this.note) h += `<div style="margin-top:10px;padding:8px 12px;border-radius:10px;background:${this.noteBad ? 'rgba(220,60,60,.25)' : 'rgba(60,200,120,.22)'}">${this.note}</div>`;
    this.panel.innerHTML = h;
  }

  private farText(pos: { x: number; z: number }): string {
    const { m, dist } = nearestMarket(pos.x, pos.z);
    const dx = m.x - pos.x, dz = m.z - pos.z;
    const dir = Math.abs(dx) > Math.abs(dz) * 2 ? (dx > 0 ? 'পূর্ব' : 'পশ্চিম') : Math.abs(dz) > Math.abs(dx) * 2 ? (dz > 0 ? 'দক্ষিণ' : 'উত্তর') : `${dz > 0 ? 'দক্ষিণ' : 'উত্তর'}-${dx > 0 ? 'পূর্ব' : 'পশ্চিম'}`;
    return `মাল বেচতে গাড়ি নিয়ে বাজারে (আড়তে) যান, তারপর নেমে H চাপুন। সবচেয়ে কাছের: <b>${m.bn}</b> — ${N(dist)} মিটার ${dir} দিকে।`;
  }

  /** CARGO: the "গাড়ির মাল" tab: what lies on the pickup / truck near the player, and the prices when the vehicle stands in a market too. */
  private renderLoad(m: FishMarketSpot | null, buyer: Buyer | null, now: number, nl: { name: string; x: number; z: number; bed: import('../economy/CargoBed').CargoBed } | null): string {
    if (!nl) return '<div style="padding:26px 10px;text-align:center;opacity:.8;line-height:1.7">🚚 কাছে কোনো পিকআপ বা ট্রাক নেই।<br>মাছ ধরা ও শিকারের মাল শুধু গাড়িতে রাখা যায়: <b>N</b> চেপে পিকআপ ডাকুন, গাড়ি কাছে রেখে মাছ ধরুন বা মৃত প্রাণীর কাছে গিয়ে <b>F</b> চেপে গাড়িতে তুলুন। তারপর গাড়ি চালিয়ে বাজারে যান।</div>';
    const bed = nl.bed, ice = this.d.profile.hasIce;
    let h = `<div class="dim">🚚 <b>${nl.name}</b>: ${KG(bed.totalKg())} / ${KG(bed.capKg)} · ${bnDigits(String(bed.count()))}টা · গড় টাটকা ${PCT(bed.avgFresh(now, ice))}${ice ? ' · ❄ বরফের বাক্স আছে' : ' · বরফ নেই (মাল ধীরে ধীরে পচে, দাম কমে)'}</div>`;
    const why = canSellHere(m, marketAt(nl.x, nl.z));
    if (why) h += `<div style="margin:8px 0;padding:8px 12px;border-radius:10px;background:rgba(220,60,60,.22)">${why}</div>`;
    if (bed.isEmpty()) return h + '<div style="padding:22px 0;text-align:center;opacity:.7">গাড়ি খালি — মাছ ধরুন (K) বা শিকার তুলুন (F)।</div>';
    const sell = !why && !!m && !!buyer;
    if (sell && m && buyer) {
      h += `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">${m.buyers.map((b, i) => `<button data-act="buyer:${i}" class="${b === buyer ? 'on' : ''}">${bnDigits(String(i + 1))}. ${b.bn}</button>`).join('')}</div>`;
      h += `<div class="dim" style="margin-bottom:6px">💬 ${buyer.bn}: "${buyer.say}"</div>`;
    }
    let total = 0;
    for (const f of bed.fish) {
      const sp = FISH_BY_ID[f.sp];
      if (!sp) continue;
      const fresh = fishFresh(f, now, ice);
      let right = `<span class="dim">বাজারদর ~${N(sp.priceKg * f.kg * fresh)}</span><button data-act="bdropf:${f.id}">ফেলে দিন</button>`;
      if (sell && m && buyer) {
        const r = this.rounds.get(f.id) ?? 0;
        const o = offerFor(f, fresh, m, buyer, now, this.ledger, r);
        total += o.gold;
        right = `<span class="g">${N(o.gold)} ${bn.gold.unit}</span><button data-act="haggle:${f.id}"${r >= HAGGLE_MAX ? ' disabled' : ''}>দর আবার (${bnDigits(String(HAGGLE_MAX - r))})</button><button data-act="bsell:${f.id}">বিক্রি</button>`;
      }
      h += `<div class="row"><div style="flex:1">🐟 <b>${sp.bn}</b> · ${KG(f.kg)}<div class="dim">${fresh >= 0.85 ? 'টাটকা' : fresh >= 0.65 ? 'একটু বাসি' : 'বাসি'} ${PCT(fresh)}${m ? ` · আজকের দর ${PCT(dayRate(f.sp, now))}` : ''}</div></div>${right}</div>`;
    }
    for (const it of bed.meat) {
      const offer = sell && m ? meatOffer(it, now, m.sweet) : null;
      if (offer !== null) total += offer;
      const price = sell ? (offer === null ? '<span class="dim">কেনে না</span>' : `<span class="g">${N(offer)} ${bn.gold.unit}</span>`) : '';
      h += `<div class="row"><div style="flex:1">${it.kind === 'bird' ? '🐦' : '🦌'} <b>${it.name}</b> · ${KG(it.kg)}<div class="dim">টাটকা ${PCT(meatFresh(it, now))}</div></div>${price}${sell && offer !== null ? `<button data-act="bsellm:${it.id}">বিক্রি</button>` : ''}<button data-act="bdropm:${it.id}">ফেলে দিন</button></div>`;
    }
    if (sell) h += `<div style="display:flex;align-items:center;gap:10px;margin-top:10px"><div style="flex:1" class="dim">সব মিলিয়ে ~${N(total)} ${bn.gold.unit} (একই মাছ বেশি বেচলে দর পড়ে যায়)</div><button data-act="bsellall" style="padding:9px 16px">সব বিক্রি</button></div>`;
    return h;
  }

  private renderBasket(m: FishMarketSpot | null, buyer: Buyer | null, now: number): string {
    const p = this.d.profile;
    let h = `<div class="dim">ঝুড়ি: ${bnDigits(String(p.basket.length))}/${bnDigits(String(BASKET_MAX))} টা · মোট ${KG(p.totalKg())}${p.hasIce ? ' · ❄ বরফের বাক্স আছে' : ' · বরফ নেই (মাছ ধীরে ধীরে পচে, দাম কমে)'}</div>`;
    if (m && buyer) {
      h += `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">${m.buyers.map((b, i) => `<button data-act="buyer:${i}" class="${b === buyer ? 'on' : ''}">${bnDigits(String(i + 1))}. ${b.bn}</button>`).join('')}</div>`;
      h += `<div class="dim" style="margin-bottom:6px">💬 ${buyer.bn}: "${buyer.say}"</div>`;
    }
    if (!p.basket.length) return h + '<div style="padding:24px 0;text-align:center;opacity:.7">ঝুড়ি খালি — পানির ধারে গিয়ে K চেপে মাছ ধরুন 🎣</div>';
    let total = 0;
    p.basket.forEach((f, i) => {
      const sp = FISH_BY_ID[f.sp];
      const fresh = p.freshness(f, now);
      let right = `<span class="dim">বাজারদর ~${N(sp.priceKg * f.kg * fresh)}</span>`;
      if (m && buyer) {
        const r = this.rounds.get(f.id) ?? 0;
        const o = offerFor(f, fresh, m, buyer, now, this.ledger, r);
        total += o.gold;
        right = `<span class="g">${N(o.gold)} ${bn.gold.unit}</span><button data-act="haggle:${f.id}"${r >= HAGGLE_MAX ? ' disabled' : ''}>দর আবার (${bnDigits(String(HAGGLE_MAX - r))})</button><button data-act="sell:${f.id}">বিক্রি</button>`;
      }
      const tag = f.kg >= (sp.kg[0] + sp.kg[1]) * 0.45 ? ' 🏆' : '';
      h += `<div class="row${i === this.sel ? ' sel' : ''}" data-act="pick:${i}"><div style="flex:1"><b>${sp.bn}</b>${tag} · ${KG(f.kg)}<div class="dim">${fresh >= 0.85 ? 'টাটকা' : fresh >= 0.65 ? 'একটু বাসি' : 'বাসি'} ${PCT(fresh)}${m ? ` · আজকের দর ${PCT(dayRate(f.sp, now))}` : ''}</div></div>${right}</div>`;
    });
    if (m && buyer) h += `<div style="display:flex;align-items:center;gap:10px;margin-top:10px"><div style="flex:1" class="dim">সব মিলিয়ে এই ক্রেতা দেবে ~${N(total)} ${bn.gold.unit} (একই মাছ বেশি বেচলে দর পড়ে যায়)</div><button data-act="sellall" style="padding:9px 16px">সব বিক্রি</button></div>`;
    return h;
  }

  private renderShop(): string {
    const p = this.d.profile;
    let h = '<div style="margin:6px 0 4px;font-weight:700">টোপ</div>';
    for (const id of BAIT_ORDER) {
      const b = BAITS[id];
      h += `<div class="row"><div style="flex:1"><b>${b.bn}</b><div class="dim">আছে: ${bnDigits(String(p.baits[id]))}টা${p.bait === id ? ' · এখন ব্যবহার হচ্ছে' : ''}</div></div>${p.baits[id] > 0 && p.bait !== id ? `<button data-act="usebait:${id}">ব্যবহার করুন</button>` : ''}<button data-act="bait:${id}">${bnDigits(String(b.pack))}টা কিনুন — ${N(b.price)} ${bn.gold.unit}</button></div>`;
    }
    h += '<div style="margin:12px 0 4px;font-weight:700">ছিপ</div>';
    for (const id of ROD_ORDER) {
      const r = RODS[id];
      const own = p.ownedRods.has(id);
      h += `<div class="row"><div style="flex:1"><b>${r.bn}</b><div class="dim">ছোড়া ${bnDigits(String(r.castMin))}-${bnDigits(String(r.castMax))} মি · ${bnDigits(String(r.maxKg))} কেজি পর্যন্ত আরামে, ${bnDigits(String(r.hardKg))} কেজির বেশি সুতা ছিঁড়ে${p.rod === id ? ' · হাতে আছে' : ''}</div></div><button data-act="rod:${id}"${p.rod === id ? ' disabled' : ''}>${own ? 'হাতে নিন' : `কিনুন — ${N(r.price)} ${bn.gold.unit}`}</button></div>`;
    }
    h += `<div style="margin:12px 0 4px;font-weight:700">অন্যান্য</div><div class="row"><div style="flex:1"><b>❄ বরফের বাক্স</b><div class="dim">ঝুড়ির মাছ ৪ গুণ দেরিতে পচে, দাম বেশিক্ষণ ভালো থাকে</div></div><button data-act="ice"${p.hasIce ? ' disabled' : ''}>${p.hasIce ? 'আছে' : `কিনুন — ${N(900)} ${bn.gold.unit}`}</button></div>`;
    return h;
  }

  private renderHunt(): string {
    const b = this.d.hunt;
    let h = `<div class="dim">⚠ শিকার বেআইনি — গুলি করে মারলে প্রতিটি প্রাণীর জন্য ${N(GoldConfig.huntFine)} ${bn.gold.unit} জরিমানা। এই ঝুলিতে পুরনো সেভের মাল আছে — বাজারে (আড়তে) এসে বেচুন। এখন থেকে মৃত প্রাণী শুধু পিকআপে তোলা যায়।</div>`;
    h += `<div class="row"><div style="flex:1">ঝুলিতে: <b>${bnDigits(String(b.items.length))}</b>টা · মোট ${KG(b.totalKg())}</div><div>এ পর্যন্ত শিকার: <b>${bnDigits(String(b.shot))}</b>টা · জরিমানা: <span class="g">${N(b.fined)} ${bn.gold.unit}</span></div></div>`;
    if (!b.items.length) return h + '<div style="padding:22px 0;text-align:center;opacity:.7">ঝুলি খালি।</div>';
    const m = this.here();
    const now = this.d.now();
    h += m ? `<div class="dim" style="margin:6px 0">🥩 <b>${m.bn}</b> এর মাংসের আড়তদার — শিকারের মাংস এখানে বিক্রি করুন (টাটকা মাংসে বেশি দাম, ৩০ মিনিটে প্রায় অর্ধেক)।<button data-act="sellmeatall" style="margin-left:8px">সব বিক্রি</button></div>` : '<div class="dim" style="margin:6px 0">🥩 মাংস বেচতে যেকোনো আড়ত / হাট / বাজারে যান (মিনিম্যাপে $ চিহ্ন)।</div>';
    for (const it of b.items) {
      const offer = m ? meatOffer(it, now, m.sweet) : null;
      const price = m ? (offer === null ? '<span class="dim">কেনে না</span>' : `<span class="g">${N(offer)} ${bn.gold.unit}</span> · টাটকা ${PCT(meatFresh(it, now))}`) : '';
      h += `<div class="row"><div style="flex:1"><b>${it.kind === 'bird' ? '🐦' : '🦌'} ${it.name}</b> · ${KG(it.kg)}${price ? ` · ${price}` : ''}</div>${m && offer !== null ? `<button data-act="sellmeat:${it.id}">বিক্রি</button>` : ''}<button data-act="drop:${it.id}">ফেলে দিন</button></div>`;
    }
    return h;
  }

  private renderLog(): string {
    const p = this.d.profile;
    const rows = Object.entries(p.best).sort((a, b) => b[1] - a[1]);
    let h = `<div class="row"><div style="flex:1">মোট ধরা মাছ: <b>${bnDigits(String(p.caught))}</b> টা</div><div>মোট আয়: <span class="g">${N(p.earned)} ${bn.gold.unit}</span></div></div>`;
    h += `<div class="row"><div style="flex:1">এ পর্যন্ত শিকার: <b>${bnDigits(String(this.d.hunt.shot))}</b>টা</div><div>জরিমানা: <span class="g">${N(this.d.hunt.fined)} ${bn.gold.unit}</span></div></div>`;
    h += `<div class="dim" style="margin:8px 0 2px">প্রজাতি ধরে সেরা মাছ (${bnDigits(String(rows.length))}/${bnDigits(String(Object.keys(FISH_BY_ID).length))} ধরা হয়েছে)</div>`;
    if (!rows.length) h += '<div style="padding:18px 0;text-align:center;opacity:.7">এখনও কোনো মাছ ধরেননি।</div>';
    for (const [id, kg] of rows) h += `<div class="row"><div style="flex:1"><b>${FISH_BY_ID[id].bn}</b></div><div>${KG(kg)} 🏆</div></div>`;
    h += `<div class="dim" style="margin-top:10px">বিক্রির জায়গা (আড়ত / হাট / বাজার): মোট ${bnDigits(String(SELL_HUBS.length))}টা — মিনিম্যাপে $ চিহ্ন, ০ চেপে নাম লিখে খুঁজুন</div>`;
    return h;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey, true);
    this.overlay.remove();
    this.style.remove();
  }
}
