/**
 * REAL BLAST SOUND (EVCity 2026-12-08, Roktim: "helicopter er bom er sound real na, tank er o"). Web Audio only, no sound files.
 *
 * A real explosion heard from the ground is not one noise burst. It is built here from the parts a recording shows:
 *  1. the CRACK: the shock front, a 4-12 ms broadband N-wave (what makes it sound close and violent),
 *  2. the BODY: a noise burst whose low-pass sweeps down from several kHz to ~120 Hz in half a second (the fireball roar),
 *  3. the THUMP: a saturated sub-bass sine falling 60 -> 24 Hz (felt more than heard),
 *  4. the RUMBLE: low brown noise rolling on for 2-4 s, through a generated reverb (echo off ground, buildings and hills),
 *  5. DEBRIS: small random clicks / ticks for a second after the bang (falling pieces).
 * Distance: the sound arrives late (343 m/s), loses its highs (air absorbs them) and its crack, and the rumble takes over.
 * kind 'cannon' = a tank gun / heavy gun firing: a much harder crack, a short body, a ringing low tail, no debris.
 */

type Kit = { noise: AudioBuffer; brown: AudioBuffer; ir: AudioBuffer; verb: ConvolverNode; comp: DynamicsCompressorNode };
const kits = new WeakMap<AudioContext, Map<AudioNode, Kit>>();

function kit(ctx: AudioContext, dest: AudioNode): Kit {
  let m = kits.get(ctx);
  if (!m) kits.set(ctx, (m = new Map()));
  let k = m.get(dest);
  if (k) return k;
  const sr = ctx.sampleRate;
  const mk = (sec: number): AudioBuffer => ctx.createBuffer(1, Math.floor(sr * sec), sr);
  const noise = mk(2);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const brown = mk(4);
  const bd = brown.getChannelData(0);
  let last = 0;
  for (let i = 0; i < bd.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = last * 3.5; }
  // reverb impulse: 3.2 s of decaying noise, darker as it goes (outdoor slap-back off buildings + a long low tail), stereo decorrelated
  const ir = ctx.createBuffer(2, Math.floor(sr * 3.2), sr);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      const a = 1 - Math.min(0.985, 0.25 + t * 0.35); // gets darker with time
      lp = lp * a + (Math.random() * 2 - 1) * (1 - a);
      const slap = t > 0.09 && t < 0.13 ? 2.2 : t > 0.31 && t < 0.34 ? 1.4 : 1; // two early echoes
      d[i] = lp * Math.exp(-t * 1.6) * slap * 2.2;
    }
  }
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 8;
  comp.ratio.value = 6;
  comp.attack.value = 0.002;
  comp.release.value = 0.25;
  comp.connect(dest);
  const verb = ctx.createConvolver();
  verb.buffer = ir;
  const vg = ctx.createGain();
  vg.gain.value = 0.55;
  verb.connect(vg);
  vg.connect(comp);
  k = { noise, brown, ir, verb, comp };
  m.set(dest, k);
  return k;
}

export interface BlastOpts {
  /** 0.5 (grenade) .. 2.5 (big bomb / tanker). */
  size: number;
  /** Distance from the listener (m). */
  dist: number;
  kind?: 'blast' | 'cannon';
  /** Stereo pan -1..1 (optional). */
  pan?: number;
}

/** Start times (audio clock) of the latest blasts: a bombing run / a burning street must not build hundreds of audio nodes at once. */
const recent: number[] = [];

/** Play one blast. `dest` is the game's own output (master gain) of that audio context. */
export function playBlast(ctx: AudioContext, dest: AudioNode, o: BlastOpts): void {
  const K = kit(ctx, dest);
  const cannon = o.kind === 'cannon';
  const d = Math.max(1, o.dist);
  const vol = Math.min(1.6, (o.size * 1.15) / (1 + d / 45));
  if (vol < 0.012) return;
  // LOAD CONTROL (2026-12-11): the more blasts sounded in the last 1.5 s, the fewer extra layers a new one gets; beyond 8 the new one is skipped
  const now = ctx.currentTime;
  while (recent.length && now - (recent[0] ?? 0) > 1.5) recent.shift();
  if (recent.length >= 8 && d > 25) return;
  const busy = recent.length >= 3;
  recent.push(now);
  const t0 = ctx.currentTime + 0.01 + d / 343; // the sound needs time to get here
  const air = Math.max(700, 16000 / (1 + d / 90)); // air absorbs the highs
  const near = Math.max(0, 1 - d / 260); // the crack is only heard nearby
  const out = ctx.createStereoPanner();
  out.pan.value = Math.max(-1, Math.min(1, o.pan ?? 0));
  const airLp = ctx.createBiquadFilter();
  airLp.type = 'lowpass';
  airLp.frequency.value = air;
  out.connect(airLp);
  airLp.connect(K.comp);
  const wet = ctx.createGain();
  wet.gain.value = 0.5 + 0.5 * Math.min(1, d / 150); // far away: more echo than direct sound
  airLp.connect(wet);
  wet.connect(K.verb);
  const stop: AudioScheduledSourceNode[] = [];
  const src = (buf: AudioBuffer, off = Math.random() * 0.8): AudioBufferSourceNode => {
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    s.start(t0, off);
    stop.push(s);
    return s;
  };
  const env = (peak: number, attack: number, decay: number, at = t0): GainNode => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    return g;
  };

  // 1. crack (shock front)
  if (near > 0.02) {
    const s = src(K.noise);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = cannon ? 500 : 900;
    const g = env(vol * near * (cannon ? 2.4 : 1.5), 0.0015, cannon ? 0.03 : 0.012);
    s.connect(hp); hp.connect(g); g.connect(out);
    // the N-wave itself: a hard positive / negative pressure step
    const o2 = ctx.createOscillator();
    o2.type = 'square';
    o2.frequency.value = cannon ? 70 : 45;
    const g2 = env(vol * near * (cannon ? 1.6 : 1.0), 0.001, cannon ? 0.028 : 0.02);
    o2.connect(g2); g2.connect(out); o2.start(t0); stop.push(o2);
  }

  // 2. body (fireball roar): low-pass sweeping down
  {
    const s = src(K.noise);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.9;
    const top = cannon ? 5200 : 3600 + o.size * 600;
    lp.frequency.setValueAtTime(top, t0);
    lp.frequency.exponentialRampToValueAtTime(cannon ? 220 : 120, t0 + (cannon ? 0.25 : 0.55));
    const body = cannon ? 0.35 : 0.9 + o.size * 0.35;
    const g = env(vol * (cannon ? 0.9 : 1.1), 0.006, body);
    s.connect(lp); lp.connect(g); g.connect(out);
  }

  // 3. sub thump (saturated, through a soft clipper)
  {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(cannon ? 75 : 62, t0);
    osc.frequency.exponentialRampToValueAtTime(cannon ? 32 : 24, t0 + (cannon ? 0.35 : 0.8));
    const sh = ctx.createWaveShaper();
    const c = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = (i / 255) * 2 - 1; c[i] = Math.tanh(x * 3); }
    sh.curve = c;
    const g = env(vol * (cannon ? 1.1 : 1.3), 0.004, cannon ? 0.45 : 0.9 + o.size * 0.2);
    osc.connect(sh); sh.connect(g); g.connect(out); osc.start(t0); stop.push(osc);
  }

  // 4. rumble tail (brown noise, low)
  {
    const s = src(K.brown, Math.random() * 3);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cannon ? 260 : 180;
    const tail = cannon ? 1.6 : 2.2 + o.size * 0.8;
    const g = env(vol * (cannon ? 0.55 : 0.8), 0.05, tail, t0 + 0.04);
    s.connect(lp); lp.connect(g); g.connect(out);
  }

  // 5. debris ticks (bombs only, close)
  if (!cannon && d < 180 && !busy) {
    const n = Math.min(10, Math.round(6 + o.size * 6));
    for (let i = 0; i < n; i++) {
      const at = t0 + 0.25 + Math.random() * (0.6 + o.size * 0.5);
      const s = ctx.createBufferSource();
      s.buffer = K.noise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1200 + Math.random() * 3500;
      bp.Q.value = 3;
      const g = env(vol * 0.12 * (0.4 + Math.random()), 0.001, 0.03 + Math.random() * 0.05, at);
      s.connect(bp); bp.connect(g); g.connect(out);
      s.start(at, Math.random()); s.stop(at + 0.12);
    }
  }

  const end = t0 + (cannon ? 2.2 : 3.4 + o.size);
  for (const s of stop) s.stop(end);
  // free the per-blast nodes once everything has played out
  setTimeout(() => { try { out.disconnect(); airLp.disconnect(); wet.disconnect(); } catch { /* already gone */ } }, (end - ctx.currentTime + 3.5) * 1000);
}
