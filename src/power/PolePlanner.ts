// POWER LINES, STEP P4c: the 11 kV single-pole line from a city distribution substation, beside the road (pure maths, NO three.js: the world comes in through the PoleWorld interface).
// Real-world way (ASSUMED, the user said "real world engineer-ra jevabe kore"):
// 1. The feeder leaves the substation at a terminal pole 20 m outside the pad, on the side that faces the road, and runs straight to the nearest suitable road (a lead-in; poles ~45 m apart).
// 2. At the road it turns (a bend / end pole = a TWIN pole) and follows the road on ONE side, POLE_OFF m outside the road corridor (pavement + shoulder + 2 m), towards the city, road after road (a road chain
//    through the road ends), until it reaches the city fringe (STOP_R from the city centre). Poles ~45 m apart (PL.span), a pole at every sharp corner, a twin pole where the line turns more than STRAIN_DEG.
// 3. Every pole is moved a little along the line to a valid spot (dry, off every road / rail, not in a building plot / site pad, not on a steep slope, away from the HV / 33 kV lines);
//    a span never exceeds PL.spanMax; the lowest conductor stays >= POLE_CLEAR_HARD above the ground (an extra pole is put in a span that is too low).
import { POLE_CLEAR_HARD, POLE_OFF, PL, terminalPoint, sagOf, type EndId } from './PowerNetwork';
import type { PowerWorld } from './PowerRouter';

export interface RoadLine { name: string; kind: string; xs: ArrayLike<number>; zs: ArrayLike<number>; /** metres from the centre line to the outer edge of the road corridor (half width + shoulder + 2 m) */ edge: number }
export interface PoleWorld extends PowerWorld {
  roads: RoadLine[];
  /** no pole here: building plots, site pads, mall, airport, farm pads, the rail corridor ... (NOT the city core: the poles go into the city) */
  blocked(x: number, z: number): boolean;
}
/** a span (plan view) of another line that a pole must keep away from (r m) */
export interface AvoidSeg { ax: number; az: number; bx: number; bz: number; r: number; line?: string }
export interface Pole { x: number; z: number; y: number; h: number; type: 'terminal' | 'strain' | 'suspension'; yaw: number; part: 'lead' | 'road'; /** a river-crossing pole: twin pole, PL.crossHeight tall */ cross?: boolean }
export interface PoleSpan { a: number; b: number; len: number; clear: number; wetLen: number; crossesRoad: string | null }
export interface PoleLine {
  id: string; from: EndId; kv: 11; poles: Pole[]; spans: PoleSpan[]; length: number; leadIn: number; roadLen: number; roads: string[]; side: 1 | -1;
  entry: { road: string; x: number; z: number } | null; warnings: string[]; failed?: string;
}
export interface PoleOpts { id: string; from: EndId; centre?: { x: number; z: number }; stopR?: number; avoid?: AvoidSeg[]; /** road kinds the line may follow */ kinds?: string[] }

type P = { x: number; z: number };
export const STEP = 4, CORNER_DEG = 25, STRAIN_DEG = 12, MIN_SPAN = 18, MAX_GRADE = 0.5;
/** RoadLine.edge holds this 2 m margin beyond the shoulder (the HV router's corridor); a pole is measured from the shoulder edge. A pole keeps >= ROAD_GAP_MIN m from the shoulder of every road. The bank pole of a river crossing keeps BANK_M m from the water. */
export const SHOULDER_MARGIN = 2, ROAD_GAP_MIN = 0.8, BANK_M = 5;
const rad = (d: number): number => (d * Math.PI) / 180;
const wrap = (a: number): number => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const segDist = (px: number, pz: number, ax: number, az: number, bx: number, bz: number): number => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(px - ax - dx * t, pz - az - dz * t); };
const segCross = (a: P, b: P, c: P, d: P): boolean => { const o = (p: P, q: P, r: P): number => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };

export class PolePlanner {
  private segIdx = new Map<number, { ax: number; az: number; bx: number; bz: number; e: number }[]>();
  constructor(private w: PoleWorld) {
    const C = 100, key = (i: number, j: number): number => (i + 500) * 1000 + (j + 500);
    for (const r of w.roads) for (let i = 0; i + 1 < r.xs.length; i++) {
      const sg = { ax: r.xs[i], az: r.zs[i], bx: r.xs[i + 1], bz: r.zs[i + 1], e: r.edge - SHOULDER_MARGIN }, m = sg.e + 6;
      for (let a = Math.floor((Math.min(sg.ax, sg.bx) - m) / C); a <= Math.floor((Math.max(sg.ax, sg.bx) + m) / C); a++) for (let b = Math.floor((Math.min(sg.az, sg.bz) - m) / C); b <= Math.floor((Math.max(sg.az, sg.bz) + m) / C); b++) { const k = key(a, b); let l = this.segIdx.get(k); if (!l) { l = []; this.segIdx.set(k, l); } l.push(sg); }
    }
    this.keyOf = key;
  }
  private keyOf: (i: number, j: number) => number;
  /** the gap (m) from (x, z) to the outer edge of the shoulder of the nearest road (<= 0: on the road); 999 when no road is near */
  roadGap(x: number, z: number): number {
    const l = this.segIdx.get(this.keyOf(Math.floor(x / 100), Math.floor(z / 100)));
    let best = 999;
    if (l) for (const s of l) best = Math.min(best, segDist(x, z, s.ax, s.az, s.bx, s.bz) - s.e);
    return best;
  }

  private grade(x: number, z: number): number { const g = this.w.ground; return Math.hypot((g(x + 6, z).h - g(x - 6, z).h) / 12, (g(x, z + 6).h - g(x, z - 6).h) / 12); }
  /** a pole may stand here */
  valid(x: number, z: number, avoid: AvoidSeg[]): boolean {
    if (this.w.ground(x, z).wet || this.roadGap(x, z) < ROAD_GAP_MIN || this.w.blocked(x, z)) return false;
    for (const s of avoid) if (segDist(x, z, s.ax, s.az, s.bx, s.bz) < s.r) return false;
    return this.grade(x, z) <= MAX_GRADE;
  }
  /** the road point nearest to (x, z): the road, the arc length (m) along it, the point, the distance */
  private nearestRoad(x: number, z: number, roads: RoadLine[]): { r: RoadLine; s: number; x: number; z: number; d: number } | null {
    let best: { r: RoadLine; s: number; x: number; z: number; d: number } | null = null;
    for (const r of roads) {
      let cum = 0;
      for (let i = 0; i + 1 < r.xs.length; i++) {
        const ax = r.xs[i], az = r.zs[i], dx = r.xs[i + 1] - ax, dz = r.zs[i + 1] - az, L = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L * L || 1)));
        const qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(x - qx, z - qz);
        if (!best || d < best.d) best = { r, s: cum + L * t, x: qx, z: qz, d };
        cum += L;
      }
    }
    return best;
  }
  private static cumOf(r: RoadLine): number[] { const c = [0]; for (let i = 0; i + 1 < r.xs.length; i++) c.push(c[i] + Math.hypot(r.xs[i + 1] - r.xs[i], r.zs[i + 1] - r.zs[i])); return c; }
  private static at(r: RoadLine, cum: number[], s: number): P {
    s = Math.max(0, Math.min(cum[cum.length - 1], s));
    let i = 0; while (i + 2 < cum.length && cum[i + 1] < s) i++;
    const L = cum[i + 1] - cum[i] || 1, t = (s - cum[i]) / L;
    return { x: r.xs[i] + (r.xs[i + 1] - r.xs[i]) * t, z: r.zs[i] + (r.zs[i + 1] - r.zs[i]) * t };
  }

  /** The road chain from the entry point to the city: centre-line samples every STEP m with the corridor edge of their road. */
  private walk(r0: RoadLine, s0: number, roads: RoadLine[], centre: P, stopR: number): { pts: (P & { edge: number })[]; names: string[] } {
    const pts: (P & { edge: number })[] = [], names: string[] = [r0.name], seen = new Set<RoadLine>([r0]);
    let r = r0, cum = PolePlanner.cumOf(r), s = s0, dir: 1 | -1 = 1;
    const rAt = (q: P): number => Math.hypot(q.x - centre.x, q.z - centre.z);
    { const total = cum[cum.length - 1], ahead = (d: 1 | -1): number => rAt(PolePlanner.at(r, cum, s + d * Math.min(300, d > 0 ? total - s : s))); dir = ahead(1) <= ahead(-1) ? 1 : -1; }
    for (let guard = 0; guard < 8; guard++) {
      const total = cum[cum.length - 1];
      for (; dir > 0 ? s <= total : s >= 0; s += dir * STEP) { const q = PolePlanner.at(r, cum, s); pts.push({ x: q.x, z: q.z, edge: r.edge }); if (rAt(q) < stopR) return { pts, names }; }
      // the road ended: another road that starts / ends within 30 m of this end (nearest to the city centre after 150 m)
      const e = PolePlanner.at(r, cum, dir > 0 ? total : 0);
      let best: { r: RoadLine; cum: number[]; end: 0 | 1; score: number } | null = null;
      for (const o of roads) {
        if (seen.has(o)) continue;
        for (const end of [0, 1] as const) {
          const i = end ? o.xs.length - 1 : 0;
          if (Math.hypot(o.xs[i] - e.x, o.zs[i] - e.z) > 30) continue;
          const oc = PolePlanner.cumOf(o), ot = oc[oc.length - 1], q = PolePlanner.at(o, oc, end ? ot - Math.min(150, ot) : Math.min(150, ot)), sc = rAt(q);
          if (!best || sc < best.score) best = { r: o, cum: oc, end: end as 0 | 1, score: sc };
        }
      }
      if (!best || best.score > rAt(e) + 5) return { pts, names };
      r = best.r; cum = best.cum; seen.add(r); names.push(r.name);
      s = best.end ? cum[cum.length - 1] : 0; dir = best.end ? -1 : 1;
    }
    return { pts, names };
  }

  plan(o: PoleOpts): PoleLine {
    const avoid = o.avoid ?? [], centre = o.centre ?? { x: 0, z: 0 }, stopR = o.stopR ?? 620, warnings: string[] = [];
    const kinds = o.kinds ?? ['collector', 'local', 'highway'];
    const out: PoleLine = { id: o.id, from: o.from, kv: 11, poles: [], spans: [], length: 0, leadIn: 0, roadLen: 0, roads: [], side: 1, entry: null, warnings };
    const fail = (m: string): PoleLine => { out.failed = m; return out; };
    const roads = this.w.roads.filter((r) => kinds.includes(r.kind) && r.xs.length > 2);
    // the pad centre -> the nearest road (the terminal pole stands on the ray from the pad centre to the road)
    const c0 = padCentre(o.from);
    const near = this.nearestRoad(c0.x, c0.z, roads);
    if (!near) return fail('no road found');
    const term0 = terminalPoint(o.from, near.x, near.z);
    // the walk along the road chain
    const walk = this.walk(near.r, near.s, roads, centre, stopR);
    if (walk.pts.length < 5) return fail('the road chain is too short');
    // the side: the side the lead-in arrives from
    const tan = (i: number): P => { const a = walk.pts[Math.max(0, i - 1)], b = walk.pts[Math.min(walk.pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: (b.x - a.x) / l, z: (b.z - a.z) / l }; };
    const t0 = tan(0), side: 1 | -1 = (-t0.z * (term0.x - walk.pts[0].x) + t0.x * (term0.z - walk.pts[0].z)) >= 0 ? 1 : -1;
    out.side = side;
    // the offset path
    const raw: P[] = walk.pts.map((q, i) => { const t = tan(i), n = { x: -t.z * side, z: t.x * side }, d = q.edge - SHOULDER_MARGIN + POLE_OFF; return { x: q.x + n.x * d, z: q.z + n.z * d }; });
    const path: P[] = [raw[0]];
    for (const q of raw) { const l = path[path.length - 1]; if (Math.hypot(q.x - l.x, q.z - l.z) >= 1.5) path.push(q); }
    const cum: number[] = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z));
    const total = cum[cum.length - 1];
    const pos = (s: number): P => { s = Math.max(0, Math.min(total, s)); let i = 0; while (i + 2 < cum.length && cum[i + 1] < s) i++; const L = cum[i + 1] - cum[i] || 1, t = (s - cum[i]) / L; return { x: path[i].x + (path[i + 1].x - path[i].x) * t, z: path[i].z + (path[i + 1].z - path[i].z) * t }; };
    // corners: the heading change over +-12 m, local maxima >= CORNER_DEG
    const heading = (s0: number, s1: number): number => { const a = pos(s0), b = pos(s1); return Math.atan2(b.z - a.z, b.x - a.x); };
    const turn = (s: number): number => Math.abs(wrap(heading(s, s + 12) - heading(s - 12, s)));
    const anchors: number[] = [0];
    for (let s = 14; s < total - 14; s += 2) {
      const t = turn(s);
      if (t < rad(CORNER_DEG)) continue;
      let bs = s, bt = t; while (s + 2 < total - 14 && turn(s + 2) >= rad(CORNER_DEG)) { s += 2; const t2 = turn(s); if (t2 > bt) { bt = t2; bs = s; } }
      if (bs - anchors[anchors.length - 1] >= 20) anchors.push(bs);
    }
    if (total - anchors[anchors.length - 1] < 20 && anchors.length > 1) anchors.pop();
    anchors.push(total);
    // the poles of the road part: arc positions (anchors forced), each moved along the path to a valid spot
    const roadPoles: (P & { anchor: boolean })[] = [];
    for (let k = 0; k + 1 < anchors.length; k++) {
      const a = anchors[k], b = anchors[k + 1], n = Math.max(1, Math.ceil((b - a) / PL.span));
      for (let j = (k === 0 ? 0 : 1); j <= n; j++) {
        const s = a + ((b - a) * j) / n, isAnchor = j === n || (k === 0 && j === 0);
        let q: P | null = null;
        for (let off = 0; off <= 14 && !q; off += 2) for (const sg of off ? [1, -1] : [1]) { const c = pos(s + off * sg); if (this.valid(c.x, c.z, avoid)) { q = c; break; } }
        if (!q) { if (!isAnchor) continue; warnings.push(`no valid corner / end pole spot near (${pos(s).x.toFixed(0)}, ${pos(s).z.toFixed(0)}) on ${walk.names.join('+')}`); q = pos(s); } // a missing ordinary pole (a transmission corridor, a side road) is only a gap: the span rule below puts a pole in the middle or reports a too-long span
        roadPoles.push({ ...q, anchor: isAnchor });
      }
    }
    // too-close poles (after the shifts): drop a non-anchor one; far poles (a spot was missing): put one in the middle
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 1; i + 1 < roadPoles.length; i++) if (!roadPoles[i].anchor && Math.hypot(roadPoles[i].x - roadPoles[i - 1].x, roadPoles[i].z - roadPoles[i - 1].z) < MIN_SPAN) roadPoles.splice(i--, 1);
      for (let i = 0; i + 1 < roadPoles.length; i++) {
        const a = roadPoles[i], b = roadPoles[i + 1];
        if (Math.hypot(b.x - a.x, b.z - a.z) <= PL.spanMax) continue;
        const m = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
        let q: P | null = null; for (let off = 0; off <= 14 && !q; off += 2) for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = { x: m.x + dx * off, z: m.z + dz * off }; if (this.valid(c.x, c.z, avoid)) { q = c; break; } }
        if (q) { roadPoles.splice(i + 1, 0, { ...q, anchor: false }); i++; }
      }
    }
    // the lead-in: terminal pole -> straight -> the first road pole. A river on the way is crossed in ONE span between two tall twin poles on the banks (<= PL.crossMax).
    const entry = roadPoles[0];
    const T0 = (() => { for (let off = 0; off <= 8; off += 2) for (const [dx, dz] of off ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[0, 0]]) { const c = { x: term0.x + dx * off, z: term0.z + dz * off }; if (this.valid(c.x, c.z, avoid)) return c; } return term0; })();
    const lead: (P & { cross?: boolean })[] = [T0];
    { // lay poles along the straight T0 -> entry
      const L0 = Math.hypot(entry.x - T0.x, entry.z - T0.z), ux = (entry.x - T0.x) / L0, uz = (entry.z - T0.z) / L0, at = (d: number): P => ({ x: T0.x + ux * d, z: T0.z + uz * d });
      const wetAt = (d: number): boolean => this.w.ground(at(d).x, at(d).z).wet;
      const find = (d: number, back: number, fwd: number, lo: number, hi: number): number | null => { for (let o = 0; o <= Math.max(back, fwd); o += 2) for (const sg of o ? [1, -1] : [1]) { const dd = d + o * sg; if (dd < lo || dd > hi || (sg > 0 ? o > fwd : o > back)) continue; const c = at(dd); if (this.valid(c.x, c.z, avoid)) return dd; } return null; };
      let cur = 0, guard = 0;
      while (L0 - cur > 2 && guard++ < 60) {
        const reach = Math.min(L0, cur + PL.span);
        let dWet = -1; for (let d = cur + 2; d <= reach; d += 2) if (wetAt(d)) { dWet = d; break; }
        if (dWet >= 0) { // a river: the bank pole BANK_M m before the water, the next one BANK_M m after it
          let dDry = dWet; while (dDry < L0 && wetAt(dDry)) dDry += 2;
          let p1 = find(dWet - BANK_M, 24, 4, cur, dWet - 1);
          const p2 = find(dDry + BANK_M, 4, 14, dDry, L0);
          if (p1 !== null && p1 - cur < MIN_SPAN * 0.5) p1 = cur; // the pole just placed already is the bank pole
          if (p1 === null || p2 === null) { warnings.push(`no valid river-bank pole spot on the lead-in near (${at(dWet).x.toFixed(0)}, ${at(dWet).z.toFixed(0)})`); break; }
          if (p2 - p1 > PL.crossMax) warnings.push(`river span of ${(p2 - p1).toFixed(0)} m is longer than ${PL.crossMax} m`);
          if (p1 > cur) lead.push(at(p1) as P & { cross?: boolean });
          lead[lead.length - 1].cross = true;
          lead.push({ ...at(p2), cross: true }); cur = p2; continue;
        }
        if (reach >= L0 - 1) break;
        const q = find(reach, 14, 10, cur + MIN_SPAN, L0 - MIN_SPAN * 0.5);
        if (q === null) { warnings.push(`no valid pole spot on the lead-in near (${at(reach).x.toFixed(0)}, ${at(reach).z.toFixed(0)})`); lead.push(at(reach)); cur = reach; continue; }
        lead.push(at(q)); cur = q;
      }
    }
    // assemble
    const pts: { p: P; part: 'lead' | 'road'; anchor: boolean; cross?: boolean }[] = [...lead.map((p) => ({ p: { x: p.x, z: p.z }, part: 'lead' as const, anchor: false, cross: p.cross })), ...roadPoles.map((p) => ({ p: { x: p.x, z: p.z }, part: 'road' as const, anchor: p.anchor }))];
    const poles: Pole[] = pts.map((q, i) => ({ x: q.p.x, z: q.p.z, y: this.w.ground(q.p.x, q.p.z).h, h: q.cross ? PL.crossHeight : PL.height, type: i === 0 || i === pts.length - 1 ? 'terminal' : 'suspension', yaw: 0, part: q.part, cross: q.cross }));
    const finish = (): void => {
      poles.forEach((t, i) => {
        const a = poles[Math.max(0, i - 1)], b = poles[Math.min(poles.length - 1, i + 1)], d1 = Math.atan2(t.z - a.z, t.x - a.x), d2 = Math.atan2(b.z - t.z, b.x - t.x);
        t.yaw = i === 0 ? d2 : i === poles.length - 1 ? d1 : Math.atan2(Math.sin(d1) + Math.sin(d2), Math.cos(d1) + Math.cos(d2));
        if (i > 0 && i < poles.length - 1) t.type = t.cross || Math.abs(wrap(d2 - d1)) > rad(STRAIN_DEG) ? 'strain' : 'suspension';
      });
    };
    finish();
    // spans: length, lowest conductor clearance over the ground (the conductors hang up to 1.05 m beside the line), length over water, a road crossed
    const measure = (): PoleSpan[] => {
      const sp: PoleSpan[] = [];
      for (let i = 0; i + 1 < poles.length; i++) {
        const a = poles[i], b = poles[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z), sag = sagOf(len), n = Math.max(2, Math.ceil(len / 6)), px = -(b.z - a.z) / (len || 1), pz = (b.x - a.x) / (len || 1);
        let clear = Infinity, wetLen = 0, crossesRoad: string | null = null;
        for (let k = 0; k <= n; k++) {
          const t = k / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, g = this.w.ground(x, z);
          if (g.wet) wetLen += len / n;
          let gh = g.h; for (const sd of [-1, 1]) gh = Math.max(gh, this.w.ground(x + px * 1.05 * sd, z + pz * 1.05 * sd).h);
          if (k > 0 && k < n) clear = Math.min(clear, a.y + a.h - 3 + (b.y + b.h - 3 - (a.y + a.h - 3)) * t - 4 * sag * t * (1 - t) - gh);
        }
        for (const r of roads) { if (crossesRoad) break; for (let q = 0; q + 1 < r.xs.length; q++) if (Math.hypot(r.xs[q] - a.x, r.zs[q] - a.z) < len + 30 && segCross(a, b, { x: r.xs[q], z: r.zs[q] }, { x: r.xs[q + 1], z: r.zs[q + 1] })) { crossesRoad = r.name; break; } }
        sp.push({ a: i, b: i + 1, len, clear: Number.isFinite(clear) ? clear : 99, wetLen, crossesRoad });
      }
      return sp;
    };
    let spans = measure();
    { let any = false; for (const sp of spans) if (sp.wetLen > 0) for (const i of [sp.a, sp.b]) if (!poles[i].cross && poles[i].type !== 'terminal') { poles[i].cross = true; poles[i].h = PL.crossHeight; any = true; } if (any) { finish(); spans = measure(); } }
    for (let pass = 0; pass < 3; pass++) { // a span whose cable is too near the ground (a hollow / a slope across the line): one more pole in it
      const low = spans.filter((s) => s.clear < POLE_CLEAR_HARD && s.len > 2 * MIN_SPAN);
      if (!low.length) break;
      let raised = false;
      for (const s of low) if (POLE_CLEAR_HARD - s.clear <= 3 && (poles[s.a].h < PL.crossHeight || poles[s.b].h < PL.crossHeight)) { for (const i of [s.a, s.b]) poles[i].h = Math.max(poles[i].h, PL.crossHeight); raised = true; } // a little too low: taller poles (a 12 m pole instead of 11 m) at both ends
      if (raised) { spans = measure(); continue; }
      for (const s of low.reverse()) {
        const a = poles[s.a], b = poles[s.b], m = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, ux = (b.x - a.x) / s.len, uz = (b.z - a.z) / s.len;
        let q: P | null = null; for (let off = 0; off <= s.len * 0.3 && !q; off += 2) for (const sg of off ? [1, -1] : [1]) { const c = { x: m.x + ux * off * sg, z: m.z + uz * off * sg }; if (this.valid(c.x, c.z, avoid)) { q = c; break; } }
        if (q) poles.splice(s.b, 0, { x: q.x, z: q.z, y: this.w.ground(q.x, q.z).h, h: PL.height, type: 'suspension', yaw: 0, part: b.part });
      }
      finish(); spans = measure();
    }
    for (const s of spans) { if (s.clear < POLE_CLEAR_HARD - 0.01) warnings.push(`span ${s.a}-${s.b}: conductor only ${s.clear.toFixed(1)} m above the ground`); if (s.len > (s.wetLen > 0 ? PL.crossMax : PL.spanMax) + 0.01) warnings.push(`span ${s.a}-${s.b}: ${s.len.toFixed(0)} m is longer than ${s.wetLen > 0 ? PL.crossMax : PL.spanMax} m`); }
    out.poles = poles; out.spans = spans;
    out.length = spans.reduce((q, s) => q + s.len, 0);
    const iEntry = poles.findIndex((p) => p.part === 'road');
    out.leadIn = spans.filter((s) => s.b <= iEntry).reduce((q, s) => q + s.len, 0);
    out.roadLen = out.length - out.leadIn;
    out.roads = walk.names;
    out.entry = { road: near.r.name, x: poles[iEntry].x, z: poles[iEntry].z };
    return out;
  }
}

import { placementOf } from './PowerNetwork';
function padCentre(id: EndId): P { const p = placementOf(id); return { x: p.x, z: p.z }; }
