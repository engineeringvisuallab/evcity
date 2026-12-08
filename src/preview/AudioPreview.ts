// Dev-only: renders the blast and engine sounds offline and writes WAV files (window.__wav) for checking. site-viewer.html?id=mod:preview/AudioPreview.ts%23audio
import * as THREE from 'three';
import { playBlast } from '../audio/BlastSound';
import { engineLoop } from '../vehicles/VehicleAudio';

function wav(b: AudioBuffer): string {
  const ch = b.getChannelData(0), n = ch.length, sr = b.sampleRate;
  const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o: number, s: string): void => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(ch[i]));
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, ch[i] / (peak || 1) * 0.9)) * 32767, true);
  let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}

export function audio(): THREE.Object3D {
  const out: Record<string, string> = {};
  const stats: string[] = [];
  const jobs = async (): Promise<void> => {
    for (const [name, size, dist, kind] of [['bomb_near', 2, 30, 'blast'], ['bomb_far', 2, 400, 'blast'], ['tank_cannon', 1.4, 25, 'cannon']] as const) {
      const ctx = new OfflineAudioContext(2, 44100 * 7, 44100);
      playBlast(ctx as unknown as AudioContext, ctx.destination, { size, dist, kind });
      const b = await ctx.startRendering();
      let pk = 0, nan = 0; const c = b.getChannelData(0); for (let i = 0; i < c.length; i++) { if (Number.isNaN(c[i])) nan++; pk = Math.max(pk, Math.abs(c[i])); }
      stats.push(`${name} peak ${pk.toFixed(3)} nan ${nan}`); out[name] = wav(b);
    }
    for (const [name, type, cyl, rpm] of [['car_idle', 'ice', 4, 900], ['car_4000', 'ice', 4, 4000], ['diesel_bus', 'diesel', 6, 1600], ['tank_v12', 'tank', 12, 1800], ['auto_2stroke', 'twostroke', 2, 4500]] as const) {
      const ctx = new OfflineAudioContext(1, 44100 * 3, 44100);
      const s = ctx.createBufferSource(); s.buffer = engineLoop(ctx as unknown as AudioContext, type, cyl); s.loop = true;
      const fire = type === 'twostroke' ? (rpm / 60) * cyl : ((rpm / 60) * cyl) / 2; s.playbackRate.value = fire / 50;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; s.connect(lp); lp.connect(ctx.destination); s.start();
      const b = await ctx.startRendering();
      let pk = 0; const c = b.getChannelData(0); for (let i = 0; i < c.length; i++) pk = Math.max(pk, Math.abs(c[i]));
      stats.push(`${name} peak ${pk.toFixed(3)}`); out[name] = wav(b);
    }
    (window as unknown as { __wav: Record<string, string>; __stats: string[]; __ready: boolean }).__wav = out;
    (window as unknown as { __stats: string[] }).__stats = stats;
    console.log(stats.join('\n'));
  };
  jobs().catch((e) => { (window as unknown as { __err: string }).__err = String(e); console.error(e); });
  return new THREE.Group();
}
