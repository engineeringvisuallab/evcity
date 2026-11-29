// RING TAP GEOMETRY (HANDOFF_ROAD_DESIGN.md section 24, step Jx-b, part 1): the two LEFT SLIPS (ground level) of a 3-leg tap on the 8-lane M8 ring.
// Pure maths, no three.js, no game imports except the two pure helper modules. DATA ONLY: not wired into the game (no Config switch, no mesh).
// LOCAL FRAME (same as src/interchange/Geometry2D.ts): origin = the T on the ring centreline, u = along the ring in INCREASING station, v = LEFT of u.
// Left-hand traffic: ring direction A (increasing u) runs on the LEFT carriageway (v > 0). The stem leaves on the left (v > 0) along the axis u = 0.
// Stem inbound (heading -v) keeps left = u > 0; stem outbound (heading +v) = u < 0.
//   M1  A -> stem  : exits ring A on its outer (left) side, decel lane, left arc (spiral - arc - spiral), joins the stem outbound OUTER lane.
//   M2  stem -> A  : leaves the stem inbound OUTER lane, left arc, runs beside ring A as an acceleration lane, 1:50 entry taper into the outer lane of A.
// The right turns (ring B -> stem, stem -> ring B) cross the ring: they are NOT in this file (part 2, type still to be chosen).
import { type P2, minRadius as pathMinRadius } from '../../interchange/Geometry2D';
import { CRITERIA, speedChangeLength, stoppingSight } from '../standards/Criteria';

export interface RingTapParams {
  /** Ring: centreline -> kerb face (m), median half width, lane width, shy strip on the outer side. */
  ringHalfW: number;
  ringMedianHalf: number;
  ringLaneW: number;
  ringShy: number;
  /** Stem (minor road): median half width and lane width. 2 lanes per direction near the junction (ASSUMED, one lane per ramp). */
  stemMedianHalf: number;
  stemLaneW: number;
  /** Ring design speed and slip design speed (km/h). */
  vRing: number;
  vSlip: number;
  /** Slip arc radius (m) and comfort rate of lateral acceleration change (m/s3). */
  R: number;
  comfortC: number;
  /** Taper slopes 1:n (exit, entry). */
  exitTaper: number;
  entryTaper: number;
  /** Straight stem-side length of each slip beyond the arc (m). */
  stemRun: number;
}

export interface RingTapSlip {
  id: 'M1' | 'M2';
  name: string;
  /** Centreline from the lane start (exit) or from the stem (entry) in the direction of travel. */
  pts: P2[];
  /** Taper centreline (exit: ring lane -> aux lane; entry: aux lane -> ring lane), same direction of travel. */
  taper: P2[];
  /** Lane terminal numbers (m). */
  terminal: { kind: 'exit' | 'entry'; taperLen: number; auxLen: number; goreU: number; laneStartU: number; laneEndU: number };
  /** Arc data. */
  arc: { R: number; Ls: number; spiralAngleDeg: number; arcAngleDeg: number; turnDu: number; turnDv: number };
}

export interface RingTapGeometry {
  params: RingTapParams;
  vA: number;
  vAux: number;
  uOuter: number;
  uInner: number;
  slips: RingTapSlip[];
}

export const RING_TAP_DEFAULT: Omit<RingTapParams, 'ringHalfW' | 'ringMedianHalf' | 'ringLaneW' | 'ringShy' | 'stemMedianHalf' | 'stemLaneW'> = {
  vRing: 100,
  vSlip: 40,
  R: 50,
  comfortC: 0.6,
  exitTaper: 25,
  entryTaper: 50,
  stemRun: 60,
};

/** Small path builder: straight pieces and clothoids (curvature k in 1/m, positive = LEFT). Points about 1 m apart. */
class Builder {
  pts: P2[];
  constructor(public u: number, public v: number, public h: number) {
    this.pts = [{ u, v }];
  }
  line(len: number): this {
    const n = Math.max(1, Math.ceil(len));
    const d = len / n;
    for (let i = 0; i < n; i++) { this.u += Math.cos(this.h) * d; this.v += Math.sin(this.h) * d; this.pts.push({ u: this.u, v: this.v }); }
    return this;
  }
  /** Curvature changes linearly from k0 to k1 over length L (k0 = k1 gives an arc). */
  clothoid(L: number, k0: number, k1: number): this {
    const n = Math.max(2, Math.ceil(L));
    const d = L / n;
    for (let i = 0; i < n; i++) {
      const k = k0 + ((k1 - k0) * (i + 0.5)) / n;
      this.h += k * d * 0.5;
      this.u += Math.cos(this.h) * d; this.v += Math.sin(this.h) * d;
      this.h += k * d * 0.5;
      this.pts.push({ u: this.u, v: this.v });
    }
    return this;
  }
}

/** Left 90 degree turn: spiral - arc - spiral. Returns the offset (du, dv) of the end from the start in the start heading frame, and the numbers. */
function turn90(R: number, V: number, C: number): { Ls: number; thS: number; arcAng: number; build: (b: Builder) => void } {
  const Ls = Math.pow(V / 3.6, 3) / (C * R);
  const thS = Ls / (2 * R);
  const arcAng = Math.PI / 2 - 2 * thS;
  return { Ls, thS, arcAng, build: (b: Builder) => { b.clothoid(Ls, 0, 1 / R); b.clothoid(R * arcAng, 1 / R, 1 / R); b.clothoid(Ls, 1 / R, 0); } };
}

export function buildRingTap(p: RingTapParams): RingTapGeometry {
  const vA = p.ringHalfW - p.ringShy - p.ringLaneW / 2; // centre of the outer ring lane
  const vAux = vA + p.ringLaneW; // centre of the auxiliary lane (right beside the outer lane)
  const uInner = p.stemMedianHalf + p.stemLaneW / 2;
  const uOuter = p.stemMedianHalf + 1.5 * p.stemLaneW;
  const t = turn90(p.R, p.vSlip, p.comfortC);
  const decel = speedChangeLength(p.vRing, p.vSlip, CRITERIA.aDecel);
  const accel = speedChangeLength(p.vSlip, p.vRing, CRITERIA.aAccel);
  const exitTaperLen = p.ringLaneW * p.exitTaper;
  const entryTaperLen = p.ringLaneW * p.entryTaper;

  // turn offset (left turn from heading 0): measure with a probe
  const probe = new Builder(0, 0, 0); t.build(probe);
  const du0 = probe.u, dv0 = probe.v; // end offset for a start heading of 0 (+u): the end heading is +v

  // ---- M1: heading +u on the aux lane, then left turn to heading +v, then straight along the stem outbound outer lane (u = -uOuter)
  const uArc1 = -uOuter - du0; // u where the arc starts
  const m1 = new Builder(uArc1 - decel, vAux, 0);
  m1.line(decel); t.build(m1); m1.line(p.stemRun);
  const m1Taper: P2[] = [];
  for (let i = 0; i <= 20; i++) { const s = i / 20; const sm = s * s * (3 - 2 * s); m1Taper.push({ u: uArc1 - decel - exitTaperLen * (1 - s), v: vA + (vAux - vA) * sm }); }

  // ---- M2: heading -v on the stem inbound outer lane (u = +uOuter), left turn to heading +u, aux lane run, entry taper into the outer lane
  // left turn from heading -v: rotate the probe by -90 deg: heading -v = -pi/2; offset (du0, dv0) in the +u frame becomes (dv0, -du0) in the (u, v) frame
  const e2u = dv0, e2v = -du0;
  const vStart2 = vAux - e2v; // so that the end of the turn is at v = vAux
  const m2 = new Builder(uOuter, vStart2 + p.stemRun, -Math.PI / 2);
  m2.line(p.stemRun); t.build(m2);
  const uArcEnd2 = m2.u; // end of the turn (heading +u, on the aux lane)
  m2.line(accel);
  const laneEnd2 = m2.u;
  const m2Taper: P2[] = [];
  for (let i = 0; i <= 20; i++) { const s = i / 20; const sm = s * s * (3 - 2 * s); m2Taper.push({ u: laneEnd2 + entryTaperLen * s, v: vAux + (vA - vAux) * sm }); }
  void e2u; void uArcEnd2;

  const arc = { R: p.R, Ls: t.Ls, spiralAngleDeg: (t.thS * 180) / Math.PI, arcAngleDeg: (t.arcAng * 180) / Math.PI, turnDu: du0, turnDv: dv0 };
  return {
    params: p, vA, vAux, uOuter, uInner,
    slips: [
      { id: 'M1', name: 'A -> stem (left slip, exit)', pts: m1.pts, taper: m1Taper, arc,
        terminal: { kind: 'exit', taperLen: exitTaperLen, auxLen: decel, goreU: uArc1 - decel - exitTaperLen, laneStartU: uArc1 - decel, laneEndU: uArc1 } },
      { id: 'M2', name: 'stem -> A (left slip, entry)', pts: m2.pts, taper: m2Taper, arc,
        terminal: { kind: 'entry', taperLen: entryTaperLen, auxLen: accel, goreU: laneEnd2 + entryTaperLen, laneStartU: uArcEnd2, laneEndU: laneEnd2 } },
    ],
  };
}

/** Numbers used by the check script (kept here so the check and the data use ONE source). */
export function slipChecks(g: RingTapGeometry): { name: string; ok: boolean; detail: string }[] {
  const p = g.params; const res: { name: string; ok: boolean; detail: string }[] = [];
  const Rmin = (V: number): number => (V * V) / (127 * (CRITERIA.emax + 0.23));
  for (const s of g.slips) {
    const mr = pathMinRadius(s.pts, 12);
    res.push({ name: `${s.id}: minimum path radius >= min R at ${p.vSlip} km/h (${Rmin(p.vSlip).toFixed(1)} m)`, ok: mr >= Rmin(p.vSlip) - 0.5, detail: `${mr.toFixed(1)} m` });
    let maxJump = 0, maxDk = 0; let prevK = 0;
    for (let i = 2; i < s.pts.length; i++) {
      const a = s.pts[i - 2], b = s.pts[i - 1], c = s.pts[i];
      let d = Math.atan2(c.v - b.v, c.u - b.u) - Math.atan2(b.v - a.v, b.u - a.u); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      const k = d / Math.hypot(c.u - b.u, c.v - b.v); maxJump = Math.max(maxJump, Math.abs(d) * 180 / Math.PI); if (i > 2) maxDk = Math.max(maxDk, Math.abs(k - prevK)); prevK = k;
    }
    res.push({ name: `${s.id}: no kink (heading change per 1 m step <= 1.5 deg)`, ok: maxJump <= 1.5, detail: `${maxJump.toFixed(2)} deg` });
    res.push({ name: `${s.id}: curvature changes only through spirals (|dk| per 1 m <= 1.5 / (R Ls))`, ok: maxDk <= 1.5 / (p.R * s.arc.Ls) + 1e-6, detail: `${maxDk.toExponential(2)} (limit ${(1.5 / (p.R * s.arc.Ls)).toExponential(2)})` });
    const last = s.pts[s.pts.length - 1];
    const T = s.terminal;
    if (T.kind === 'exit') {
      res.push({ name: `M1: ends on the stem outbound outer lane (u = ${(-g.uOuter).toFixed(2)}), heading +v`, ok: Math.abs(last.u + g.uOuter) < 0.05, detail: `u ${last.u.toFixed(3)}` });
      res.push({ name: 'M1: decel lane >= speedChangeLength(100 -> slip speed)', ok: T.auxLen >= speedChangeLength(p.vRing, p.vSlip, CRITERIA.aDecel) - 0.5, detail: `${T.auxLen.toFixed(1)} m` });
    } else {
      const arcEnd = s.pts.find((q, i) => i > 0 && Math.abs(q.v - g.vAux) < 0.02 && q.u > p.stemMedianHalf + 10);
      res.push({ name: 'M2: turn ends exactly on the aux lane centre (v = vAux)', ok: !!arcEnd, detail: arcEnd ? `u ${arcEnd.u.toFixed(1)}` : 'not found' });
      res.push({ name: 'M2: accel lane >= speedChangeLength(slip speed -> 100)', ok: T.auxLen >= speedChangeLength(p.vSlip, p.vRing, CRITERIA.aAccel) - 0.5, detail: `${T.auxLen.toFixed(1)} m` });
    }
    res.push({ name: `${s.id}: taper 1:${T.kind === 'exit' ? p.exitTaper : p.entryTaper} over one lane width`, ok: Math.abs(T.taperLen - p.ringLaneW * (T.kind === 'exit' ? p.exitTaper : p.entryTaper)) < 1e-6, detail: `${T.taperLen.toFixed(1)} m` });
  }
  const m1 = g.slips[0].pts, m2 = g.slips[1].pts;
  let dmin = 1e9; for (const a of m1) for (const b of m2) dmin = Math.min(dmin, Math.hypot(a.u - b.u, a.v - b.v));
  res.push({ name: 'M1 and M2 never come closer than the stem width', ok: dmin >= 2 * g.uOuter - 1, detail: `${dmin.toFixed(1)} m` });
  let vmin = 1e9; for (const s of g.slips) for (const a of s.pts) vmin = Math.min(vmin, a.v);
  res.push({ name: 'slip centrelines stay outside the ring pavement (v >= ring half width + a lane)', ok: vmin >= p.ringHalfW - p.ringShy + p.ringLaneW / 2 - 0.05, detail: `min v ${vmin.toFixed(2)} (ring edge ${p.ringHalfW})` });
  res.push({ name: `stopping sight at ${p.vSlip} km/h is shorter than the arc length`, ok: stoppingSight(p.vSlip) <= g.slips[0].arc.R * (g.slips[0].arc.arcAngleDeg * Math.PI / 180) + 2 * g.slips[0].arc.Ls, detail: `sight ${stoppingSight(p.vSlip).toFixed(0)} m, spiral-arc-spiral ${(g.slips[0].arc.R * (g.slips[0].arc.arcAngleDeg * Math.PI / 180) + 2 * g.slips[0].arc.Ls).toFixed(0)} m` });
  return res;
}
