import type { WeaponId } from './Weapons';

/**
 * GUN SOUND, v3 (2026-12-12). Still no sound files: every shot is synthesised from code (nothing from any recording is stored or copied).
 * The synthesis recipe is the v2 one (crack + blast body + thump + barrel ring + action clack + slap echoes + reverb tail, 4 takes per gun, one buffer source
 * per shot, takes built in the background by `prepare`). What changed is the VOICE table: each gun's crack pitch, body pitch / width / level, thump and decay
 * were fitted by a small search so that the first 25 ms of the synthesised shot has the same SPECTRAL SHAPE (how much energy sits below 150 Hz, 150-500,
 * 500-1500, 1.5-4 k, above 4 k) as measured on real gunshot recordings (rifles: mostly 1.5-4 kHz; small pistols: mostly 0.5-1.5 kHz; shotguns: broad
 * low + mid), with a short direct decay like a real dry shot. The reverb tail is a moderate city-street echo chosen by reasoning, not fitted.
 */

export interface Voice {
  crackHz: number; // centre of the crack band
  crack: number; // level of the crack
  bodyHz: number; // centre of the blast body
  bodyQ: number; // body band width (lower = wider / noisier)
  bodyDecay: number; // s
  body: number; // level
  thumpHz: number; // base pitch of the thump
  thump: number; // level
  thumpDecay: number; // s
  ring: number; // level of the barrel resonance (0 = none)
  dry: number; // s of direct sound before the tail
  tail: number; // reverb length (s, RT60 of the place)
  wet: number; // reverb level
  mech: number; // level of the action clack (0 = none)
  drive: number; // soft-clip drive (more = punchier / denser)
}

const V = (o: Partial<Voice> & Pick<Voice, 'crackHz' | 'bodyHz' | 'thumpHz'>): Voice => ({
  crack: 1, bodyQ: 0.7, bodyDecay: 0.03, body: 1, thump: 0.6, thumpDecay: 0.06, ring: 0, dry: 0.4, tail: 0.9, wet: 0.3, mech: 0, drive: 1.6, ...o,
});

export const VOICES: Record<string, Voice> = {
  pistol: V({ crackHz: 2192, crack: 0.4786, bodyHz: 1275, bodyQ: 1, bodyDecay: 0.01413, body: 0.3, thumpHz: 52, thump: 0.05818, thumpDecay: 0.04172, ring: 0, dry: 0.4, tail: 1.3, wet: 0.8, mech: 0.22, drive: 1.072 }),
  combatPistol: V({ crackHz: 1993, crack: 0.4786, bodyHz: 1180, bodyQ: 1, bodyDecay: 0.01413, body: 0.3, thumpHz: 52, thump: 0.07273, thumpDecay: 0.04172, ring: 0, dry: 0.4, tail: 1.3, wet: 0.8, mech: 0.22, drive: 1.072 }),
  heavyPistol: V({ crackHz: 2054, crack: 0.5179, bodyHz: 1152, bodyQ: 0.9662, bodyDecay: 0.01556, body: 0.7384, thumpHz: 59, thump: 0.2846, thumpDecay: 0.03613, ring: 0.008343, dry: 0.4, tail: 1.6, wet: 0.85, mech: 0.2, drive: 1.01 }),
  revolver: V({ crackHz: 1746, crack: 0.5179, bodyHz: 1036, bodyQ: 0.9662, bodyDecay: 0.01556, body: 0.7384, thumpHz: 60, thump: 0.3, thumpDecay: 0.03613, ring: 0.06, dry: 0.4, tail: 1.6, wet: 0.85, mech: 0, drive: 1.01 }),
  microSmg: V({ crackHz: 4500, crack: 0.5731, bodyHz: 1342, bodyQ: 1, bodyDecay: 0.008397, body: 0.4631, thumpHz: 164, thump: 0.05, thumpDecay: 0.03, ring: 0, dry: 0.3, tail: 1.0, wet: 0.7, mech: 0.12, drive: 1 }),
  smg: V({ crackHz: 2192, crack: 0.5473, bodyHz: 1302, bodyQ: 1, bodyDecay: 0.00892, body: 0.6786, thumpHz: 260, thump: 0.05, thumpDecay: 0.03, ring: 0, dry: 0.3, tail: 1.1, wet: 0.75, mech: 0.12, drive: 1 }),
  ak47: V({ crackHz: 3042, crack: 2.159, bodyHz: 1789, bodyQ: 1, bodyDecay: 0.01789, body: 0.7251, thumpHz: 78, thump: 0.1777, thumpDecay: 0.03, ring: 0, dry: 0.4, tail: 1.8, wet: 0.85, mech: 0.12, drive: 1 }),
  carbineRifle: V({ crackHz: 3325, crack: 2.2, bodyHz: 2142, bodyQ: 1, bodyDecay: 0.01813, body: 0.3, thumpHz: 120, thump: 0.06089, thumpDecay: 0.08, ring: 0, dry: 0.4, tail: 1.7, wet: 0.85, mech: 0.1, drive: 1 }),
  shotgun: V({ crackHz: 1718, crack: 0.1, bodyHz: 350, bodyQ: 0.437, bodyDecay: 0.01982, body: 1.395, thumpHz: 73, thump: 0.5388, thumpDecay: 0.03, ring: 0, dry: 0.4, tail: 1.8, wet: 0.85, mech: 0, drive: 1.621 }),
  sniperRifle: V({ crackHz: 2982, crack: 1.922, bodyHz: 1568, bodyQ: 0.9384, bodyDecay: 0.02615, body: 1.233, thumpHz: 75, thump: 0.4642, thumpDecay: 0.03, ring: 0, dry: 0.5, tail: 2.4, wet: 0.9, mech: 0, drive: 1.25 }),
};

const DEFAULT_VOICE = VOICES.pistol;
const TAKES = 4;

/** Small seeded random in [-1, 1) so the takes are stable. */
function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 4294967296) * 2 - 1;
  };
}

/** A band-pass filter (RBJ biquad, constant 0 dB peak). */
class Bp {
  private b0: number;
  private a1: number;
  private a2: number;
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;
  constructor(hz: number, q: number, sr: number) {
    const w = (2 * Math.PI * Math.min(hz, sr * 0.45)) / sr;
    const al = Math.sin(w) / (2 * q);
    const a0 = 1 + al;
    this.b0 = al / a0;
    this.a1 = (-2 * Math.cos(w)) / a0;
    this.a2 = (1 - al) / a0;
  }
  p(x: number): number {
    const y = this.b0 * (x - this.x2) - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

/** Synthesise one take of a shot into `out` (mono). Pure function (no audio context): the sample rate is given. */
export function synthShotSamples(v: Voice, seed: number, sr: number): Float32Array {
  const r = rng(seed);
  const jit = (k: number): number => 1 + k * r();
  const dryLen = Math.floor(sr * v.dry);
  const len = Math.floor(sr * (v.dry + v.tail));
  const dry = new Float32Array(dryLen);
  const dt = 1 / sr;
  const lp = (hz: number): number => 1 - Math.exp((-2 * Math.PI * hz) / sr);

  const crackBp = new Bp(v.crackHz * jit(0.07), 0.8, sr);
  const crackBp2 = new Bp(v.crackHz * 0.55 * jit(0.07), 1.3, sr);
  const bodyBp = new Bp(v.bodyHz * jit(0.07), v.bodyQ, sr);
  const bodyBp2 = new Bp(v.bodyHz * 0.5 * jit(0.07), v.bodyQ * 1.2, sr);
  const aWhoom = lp(650 * jit(0.1));
  const bodyDecay = v.bodyDecay * jit(0.09);
  const thumpDecay = v.thumpDecay * jit(0.09);
  const thumpHz = v.thumpHz * jit(0.06);
  const ringHz = 1500 * jit(0.15);

  // envelopes by recurrence (one multiply per sample instead of an exp)
  const cCrack = Math.exp(-dt / 0.0019);
  const cBodyAtt = Math.exp(-dt / 0.0003);
  const cBody = Math.exp(-dt / bodyDecay);
  const cWhoom = Math.exp(-dt / (bodyDecay * 2.4));
  const cThumpSweep = Math.exp(-dt / 0.013);
  const cThump = Math.exp(-dt / thumpDecay);
  const cThumpAtt = Math.exp(-dt / 0.0012);
  const cRing = Math.exp(-dt / 0.09);
  let eCrack = 1, eBodyAtt = 1, eBody = 1, eWhoom = 1, eSweep = 1, eThump = 1, eThumpAtt = 1, eRing = 1;
  let whoom = 0, phase = 0, ringPh = 0;
  const nWave = 0.0007;
  const bodyCopy = new Float32Array(Math.min(dryLen, Math.floor(sr * 0.2))); // the body, kept for the slap-back echoes

  for (let i = 0; i < dryLen; i++) {
    const t = i * dt;
    const n1 = r(), n2 = r(), n3 = r();
    let s = 0;
    // 1) crack: the N-wave (a step up, a step down) and a band-passed click
    if (t < nWave) s += (1 - (2 * t) / nWave) * 1.3 * v.crack;
    s += (crackBp.p(n1) * 2.4 + crackBp2.p(n2) * 1.4) * eCrack * v.crack;
    // 2) body: band-passed noise (fast attack, decay) + a dark whoomph beneath
    whoom += (n3 - whoom) * aWhoom;
    const bodyEnv = (1 - eBodyAtt) * eBody;
    const b = (bodyBp.p(n2) * 3.0 + bodyBp2.p(n3) * 2.0) * bodyEnv * v.body;
    s += b + whoom * 3.2 * eWhoom * v.body * 0.7;
    if (i < bodyCopy.length) bodyCopy[i] = b;
    // 3) thump: a sine that falls from ~2.2x to its base pitch
    const f = thumpHz * (1 + 1.2 * eSweep);
    phase += 2 * Math.PI * f * dt;
    s += Math.sin(phase) * v.thump * 0.9 * eThump * (1 - eThumpAtt);
    // 4) ring: the barrel / chamber ringing for a moment
    if (v.ring > 0) {
      ringPh += 2 * Math.PI * ringHz * dt;
      s += Math.sin(ringPh) * v.ring * eRing * (1 - eBodyAtt);
    }
    dry[i] = s;
    eCrack *= cCrack; eBodyAtt *= cBodyAtt; eBody *= cBody; eWhoom *= cWhoom; eSweep *= cThumpSweep; eThump *= cThump; eThumpAtt *= cThumpAtt; eRing *= cRing;
  }
  // 5) the action: a slide / bolt clack ~35-60 ms after the shot (a noise tick and two short resonances)
  if (v.mech > 0) {
    const at = Math.floor((0.035 + 0.012 * (r() + 1)) * sr);
    const clk = new Bp(3000 * jit(0.12), 2.5, sr);
    let ph1 = 0, ph2 = 0;
    for (let i = 0; i < sr * 0.03 && at + i < dryLen; i++) {
      const t = i * dt;
      ph1 += 2 * Math.PI * 2300 * dt;
      ph2 += 2 * Math.PI * 4100 * dt;
      dry[at + i] += (clk.p(r()) * 1.6 + Math.sin(ph1) * 0.3 + Math.sin(ph2) * 0.15) * v.mech * Math.exp(-t / 0.004);
    }
  }
  // punch: soft saturation (dense, not harsh)
  for (let i = 0; i < dryLen; i++) dry[i] = Math.tanh(dry[i] * v.drive);

  const out = new Float32Array(len);
  out.set(dry);
  // 6) slap-back echoes from buildings and trees: delayed, darker copies of the body
  const taps: [number, number][] = [[0.055 + 0.02 * (r() + 1) * 0.5, 0.3], [0.13 + 0.03 * (r() + 1) * 0.5, 0.19], [0.27 + 0.05 * (r() + 1) * 0.5, 0.11], [0.46 + 0.06 * (r() + 1) * 0.5, 0.06]];
  for (const [delay, g] of taps) {
    const off = Math.floor(delay * sr);
    const a = lp(Math.max(500, 1700 - delay * 2200));
    let e = 0;
    for (let i = 0; i < bodyCopy.length && i + off < len; i++) {
      e += (bodyCopy[i] - e) * a;
      out[i + off] += e * g * Math.min(1, v.wet * 3);
    }
  }
  // 7) the place: a dense, dark reverb tail (6 damped comb filters in parallel, then 2 all-passes)
  {
    const delays = [19.3, 27.7, 31.1, 37.9, 43.3, 53.1].map((ms) => Math.max(8, Math.floor((ms * jit(0.06) * sr) / 1000)));
    const rings = delays.map((d) => new Float32Array(d));
    const idx = delays.map(() => 0);
    const lpz = delays.map(() => 0);
    const g = delays.map((d) => Math.pow(10, (-3 * (d / sr)) / Math.max(0.2, v.tail * 0.8))); // RT60-ish decay per round trip
    const damp = 0.42; // each trip darkens the sound
    const ap1 = new Float32Array(Math.floor(sr * 0.0051)), ap2 = new Float32Array(Math.floor(sr * 0.0017));
    let i1 = 0, i2 = 0;
    const gain = v.wet * 0.55;
    for (let i = 0; i < len; i++) {
      const x = i < dryLen ? dry[i] : 0;
      let w = 0;
      for (let c = 0; c < 6; c++) {
        const buf = rings[c];
        const y = buf[idx[c]];
        lpz[c] = y * (1 - damp) + lpz[c] * damp;
        buf[idx[c]] = x + lpz[c] * g[c];
        if (++idx[c] >= buf.length) idx[c] = 0;
        w += y;
      }
      w *= 0.17;
      // all-pass 1
      let y = ap1[i1];
      let z = w + y * 0.5;
      ap1[i1] = z;
      if (++i1 >= ap1.length) i1 = 0;
      w = y - z * 0.5;
      // all-pass 2
      y = ap2[i2];
      z = w + y * 0.5;
      ap2[i2] = z;
      if (++i2 >= ap2.length) i2 = 0;
      w = y - z * 0.5;
      out[i] += w * gain * Math.min(1, i / (sr * 0.012)); // the tail fades in over 12 ms (the dry shot stays sharp)
    }
  }
  // gentle top end: one-pole low-pass at ~13 kHz (digital edge off), normalise, fade the very end
  const aTop = lp(13000);
  let tp = 0, peak = 0;
  for (let i = 0; i < len; i++) {
    tp += (out[i] - tp) * aTop;
    const y = Math.tanh(tp * 1.15);
    out[i] = y;
    const a = Math.abs(y);
    if (a > peak) peak = a;
  }
  const k = peak > 0 ? 0.92 / peak : 1;
  const fade = Math.floor(sr * 0.08);
  for (let i = 0; i < len; i++) out[i] *= k * (i > len - fade ? (len - i) / fade : 1);
  return out;
}

export class GunAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted = false;
  private lastShot = 0;
  private takes = new Map<string, AudioBuffer[]>();
  private building = new Set<string>();
  private lastTake = new Map<string, number>();
  private sfx = new Map<string, AudioBuffer>();
  private timers: number[] = [];
  /** Shot takes made in the sound lab (public/assets/guns/<weapon>_1..3.wav, Roktim OK 2026-12-12). Used once loaded; the code synth above is the fallback. */
  private files = new Map<string, AudioBuffer[]>();
  private fileTried = new Set<string>();

  /** Fetch + decode a gun's 3 recorded-style takes once (lazy: only guns that are taken in hand). A failure just keeps the synth takes. */
  private loadFiles(weapon: string): void {
    const ctx = this.ctx;
    if (!ctx || this.fileTried.has(weapon) || !(weapon in VOICES)) return;
    this.fileTried.add(weapon);
    const base = `${import.meta.env.BASE_URL}assets/guns/${weapon}_`;
    void Promise.all(
      [1, 2, 3].map(async (n) => {
        try {
          const r = await fetch(`${base}${n}.wav`);
          if (!r.ok) return null;
          return await ctx.decodeAudioData(await r.arrayBuffer());
        } catch {
          return null;
        }
      }),
    ).then((a) => {
      const ok = a.filter((b): b is AudioBuffer => b !== null);
      if (ok.length > 0) this.files.set(weapon, ok);
    });
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.03);
  }

  private ensure(): boolean {
    if (typeof AudioContext === 'undefined') return false;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      // a limiter: ten guns at once stay loud but never crackle
      const lim = this.ctx.createDynamicsCompressor();
      lim.threshold.value = -8;
      lim.knee.value = 6;
      lim.ratio.value = 10;
      lim.attack.value = 0.002;
      lim.release.value = 0.2;
      this.master.connect(lim).connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return true;
  }

  private makeTake(weapon: string, i: number): AudioBuffer {
    const ctx = this.ctx!;
    const v = VOICES[weapon] ?? DEFAULT_VOICE;
    let h = 2166136261;
    for (let c = 0; c < weapon.length; c++) h = Math.imul(h ^ weapon.charCodeAt(c), 16777619);
    const data = synthShotSamples(v, (h >>> 0) + i * 7919 + 13, ctx.sampleRate);
    const buf = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buf.getChannelData(0).set(data);
    return buf;
  }

  /**
   * Build a gun's takes ahead of the first shot, one per timer tick (so no frame is stretched). Called when a gun is taken in hand; harmless to repeat.
   */
  prepare(weapon: WeaponId | string): void {
    if (this.muted || !this.ensure() || !this.ctx) return;
    this.loadFiles(weapon);
    if (this.files.has(weapon)) return; // the recorded-style takes are ready: no synth takes needed
    const have = this.takes.get(weapon);
    if (have && have.length >= TAKES) return;
    if (this.building.has(weapon)) return;
    this.building.add(weapon);
    const list = have ?? [];
    this.takes.set(weapon, list);
    const next = (): void => {
      if (!this.ctx) return;
      if (list.length < TAKES) {
        list.push(this.makeTake(weapon, list.length));
        this.timers.push(window.setTimeout(next, 30));
      } else this.building.delete(weapon);
    };
    this.timers.push(window.setTimeout(next, 30));
  }

  /** The takes that exist now; if none, make ONE on the spot (a few ms) and let `prepare` do the rest. */
  private shotTakes(weapon: string): AudioBuffer[] {
    const f = this.files.get(weapon);
    if (f) return f;
    let t = this.takes.get(weapon);
    if (!t) {
      t = [];
      this.takes.set(weapon, t);
    }
    if (t.length === 0) t.push(this.makeTake(weapon, 0));
    if (t.length < TAKES) this.prepare(weapon);
    return t;
  }

  /** Short one-off sound effects (impacts, brass, clicks), synthesised on first use (all are tiny). */
  private effect(name: 'flesh' | 'metal' | 'ground' | 'brass' | 'click'): AudioBuffer {
    let b = this.sfx.get(name);
    if (b) return b;
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    const dur = name === 'brass' ? 0.5 : name === 'metal' ? 0.45 : name === 'click' ? 0.06 : 0.16;
    b = ctx.createBuffer(1, Math.floor(sr * dur), sr);
    const o = b.getChannelData(0);
    const r = rng(name.length * 131 + 7);
    let lpv = 0, ph = 0, ph2 = 0;
    const clickBp = new Bp(2800, 3, sr);
    for (let i = 0; i < o.length; i++) {
      const t = i / sr;
      const n = r();
      if (name === 'flesh') {
        // a dull wet thwack
        lpv += (n - lpv) * 0.08;
        ph += (2 * Math.PI * (130 - t * 300)) / sr;
        o[i] = (lpv * 2.2 * Math.exp(-t / 0.025) + Math.sin(ph) * 0.7 * Math.exp(-t / 0.035)) * (1 - Math.exp(-t / 0.0006));
      } else if (name === 'metal') {
        // a hard tick and a ringing ricochet that whines down
        ph += (2 * Math.PI * (2600 - t * 1800)) / sr;
        ph2 += (2 * Math.PI * 4170) / sr;
        o[i] = n * 0.9 * Math.exp(-t / 0.003) + (Math.sin(ph) * 0.35 + Math.sin(ph2) * 0.15) * Math.exp(-t / 0.12);
      } else if (name === 'ground') {
        lpv += (n - lpv) * 0.25;
        o[i] = n * 0.5 * Math.exp(-t / 0.004) + lpv * 1.4 * Math.exp(-t / 0.03);
      } else if (name === 'click') {
        // a mechanical tick: a short band-passed noise burst and a tiny metal ring
        ph += (2 * Math.PI * 2300) / sr;
        o[i] = (clickBp.p(n) * 2.2 * Math.exp(-t / 0.0016) + Math.sin(ph) * 0.25 * Math.exp(-t / 0.006)) * 0.8;
      } else {
        // brass case: three little bounces on the ground
        let s = 0;
        for (const [at, g, f] of [[0.0, 0.5, 5200], [0.16, 0.3, 6100], [0.27, 0.18, 4800]] as const) {
          if (t >= at) s += Math.sin(2 * Math.PI * f * (t - at)) * g * Math.exp(-(t - at) / 0.025);
        }
        o[i] = s;
      }
    }
    this.sfx.set(name, b);
    return b;
  }

  private play(buf: AudioBuffer, vol: number, delay = 0, cutoff = 0, rate = 1): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = vol;
    if (cutoff > 0) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = cutoff;
      src.connect(f).connect(g);
    } else src.connect(g);
    g.connect(this.master!);
    src.start(ctx.currentTime + delay);
  }

  /** `distance` in metres from the player (0 = the player's own gun). */
  shot(weapon: WeaponId, distance = 0): void {
    if (this.muted || !this.ensure() || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    if (distance > 0 && now - this.lastShot < 0.025) return; // many NPC guns at once: do not stack
    if (distance > 0) this.lastShot = now;
    const vol = 1 / (1 + distance / 30);
    if (vol < 0.03) return;
    const takes = this.shotTakes(weapon);
    // never the same take twice in a row
    let k = Math.floor(Math.random() * takes.length);
    if (takes.length > 1 && k === this.lastTake.get(weapon)) k = (k + 1) % takes.length;
    this.lastTake.set(weapon, k);
    const delay = Math.min(1.2, distance / 343); // sound travels 343 m/s
    // far shots lose the crack (the air absorbs the highs) and a little of the level changes shot to shot
    const cutoff = distance > 4 ? Math.max(600, 15000 / (1 + distance / 30)) : 0;
    this.play(takes[k], vol * (0.9 + Math.random() * 0.1), delay, cutoff, 0.985 + Math.random() * 0.03);
    if (distance === 0 && weapon !== 'revolver') this.play(this.effect('brass'), 0.1, 0.4 + Math.random() * 0.3, 0, 0.85 + Math.random() * 0.3);
  }

  /** The player's bullet hit something: a body (flesh), a car (metal ricochet) or the ground; `distance` m from the player. */
  hit(kind: 'flesh' | 'metal' | 'ground', distance: number): void {
    if (this.muted || !this.ensure() || !this.ctx || !this.master) return;
    const vol = (kind === 'flesh' ? 0.55 : kind === 'metal' ? 0.35 : 0.25) / (1 + distance / 18);
    if (vol < 0.03) return;
    this.play(this.effect(kind), vol, Math.min(0.5, distance / 343), 0, 0.9 + Math.random() * 0.2);
  }

  private tick(delay: number, rate: number, vol: number): void {
    if (!this.ensure() || !this.ctx) return;
    this.play(this.effect('click'), vol, delay, 0, rate);
  }

  /** Empty gun: a dry click. */
  dry(): void {
    if (this.muted) return;
    this.tick(0, 0.95, 0.55);
  }

  /** Magazine out - and in. */
  reload(): void {
    if (this.muted) return;
    this.tick(0, 0.6, 0.6);
    this.tick(0.35, 0.8, 0.5);
  }

  /** Slide / bolt: the gun is ready. */
  reloadDone(): void {
    if (this.muted) return;
    this.tick(0, 0.75, 0.6);
    this.tick(0.09, 1.15, 0.5);
  }

  /** Ammo picked up. */
  pickup(): void {
    if (this.muted) return;
    this.tick(0, 1.3, 0.4);
    this.tick(0.07, 1.6, 0.4);
  }

  /** A bullet hits the player (a dull thud). */
  thud(): void {
    if (this.muted || !this.ensure() || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.setValueAtTime(90, now);
    o.frequency.exponentialRampToValueAtTime(35, now + 0.15);
    g.gain.setValueAtTime(0.5, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    o.connect(g).connect(this.master);
    o.start(now);
    o.stop(now + 0.2);
  }

  dispose(): void {
    for (const t of this.timers) window.clearTimeout(t);
    this.timers = [];
    void this.ctx?.close();
    this.ctx = null;
  }
}
