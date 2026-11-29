// RING U-TURN, STEP 3 (2026-11-29, decision A): geometry of ONE U-turn unit on the 8-lane ring M8, as PURE DATA (no three.js, no game imports except pure standards). NOT wired into the game (no Config switch, no mesh).
// LOCAL FRAME: s = along the ring (increasing station), v = LEFT of s (RoadSpec left normal), origin = middle of the unit on the ring centreline. Left-hand traffic: carriageway A (increasing s) is on v > 0, B on v < 0.
// ONE UNIT = two U-turns (one per direction) with a 6 m ring median island between them. A car turns from the AUX lane (centre v = +-6.4 m) through the median to the opposite aux lane.
//   LEFT turn (centre s = -XC):  A decelerates in a decel aux lane (s < -XC), turns, B accelerates in an accel aux lane (s < -XC).
//   RIGHT turn (centre s = +XC): B decelerates (s > +XC), turns, A accelerates (s > +XC).
// To make room for the aux lane (3.5 m) between the inner shoulder and lane 1, BOTH carriageways move OUT by SHIFT = 3.65 m over the whole unit (taper 1:50 at each end).
// ASSUMED (not from a standard): turn speed 11 km/h (the limit of the 6.4 m path, friction 0.15), aux width 3.5 m, tapers 1:25 (exit) / 1:50 (entry), the 1:50 shift taper. Lengths of the speed change come from Standards.ts (aDecel / aAccel).
import { CRITERIA, speedChangeLength } from '../standards/Criteria';

export type V2 = [number, number];

export const RU = {
  /** M8 section (SectionTable.ts SECTION_M8): median half, inner shoulder, lane, lanes per direction, outer shoulder */
  medianHalf: 3.0, shoulderIn: 1.5, laneW: 3.65, lanes: 4, shoulderOut: 3.0,
  /** design speeds (km/h) */
  vRing: 100, vTurn: 11, // vTurn = what the 6.4 m centre path allows at side friction 0.15 on the flat (sqrt(9.81 * 0.15 * 6.4) = 3.07 m/s)
  /** P car (AASHTO) as in src/roads/UTurnUnits.ts */
  rc: 6.4, rOuter: 7.3, rHollow: 8.0,
  /** aux lane */
  auxW: 3.5, exitTaperSlope: 25, entryTaperSlope: 50, shiftTaperSlope: 50,
  /** distance from the unit middle to the island horn */
  horn: 15.0,
};
/** inner paved shoulder left between the median and the aux lane: the aux centre must be at rc */
export const RU_AUX_IN = RU.rc - RU.auxW / 2; // 4.65 (aux lane inner edge)
export const RU_AUX_OUT = RU.rc + RU.auxW / 2; // 8.15 (aux lane outer edge = new inner edge of lane 1)
export const RU_SHIFT = RU_AUX_OUT - (RU.medianHalf + RU.shoulderIn); // 3.65: how far the main lanes move out
export const RU_DX = Math.sqrt(RU.rHollow * RU.rHollow - RU.medianHalf * RU.medianHalf); // horn distance from the turning centre along s
export const RU_XC = RU.horn + RU_DX; // turning centres at +-RU_XC
export const RU_NOSE = RU_XC + 3.0; // median ends here (round nose R 3.0 = half median)
export const RU_LDECEL = speedChangeLength(RU.vRing, RU.vTurn, CRITERIA.aDecel); // about 153 m
export const RU_LACCEL = speedChangeLength(RU.vTurn, 0.85 * RU.vRing, CRITERIA.aAccel); // about 228 m
export const RU_TEXIT = RU.auxW * RU.exitTaperSlope; // 87.5 m
export const RU_TENTRY = RU.auxW * RU.entryTaperSlope; // 175 m
export const RU_TSHIFT = RU_SHIFT * RU.shiftTaperSlope; // 182.5 m
/** from the turning centre to the outer end of the aux lanes (the longer of decel + exit taper, accel + entry taper) */
export const RU_AUXLEN = Math.max(RU_LDECEL + RU_TEXIT, RU_LACCEL + RU_TENTRY);
export const RU_FULL = RU_XC + RU_AUXLEN; // full shift to here
export const RU_HALF = RU_FULL + RU_TSHIFT; // half length of the whole unit
export const RU_LENGTH = 2 * RU_HALF;

/** how far the main lanes are moved out at s (m from the unit middle) */
export const ruShift = (s: number): number => { const a = Math.abs(s); return a <= RU_FULL ? RU_SHIFT : a >= RU_HALF ? 0 : RU_SHIFT * (1 - (a - RU_FULL) / RU_TSHIFT); };
/** decel / accel aux lane width at distance d (m) from the turning centre, outward (d < 0 = on the island side: no aux lane) */
export const auxDecelW = (d: number): number => (d < 0 ? 0 : d <= RU_LDECEL ? RU.auxW : d < RU_LDECEL + RU_TEXIT ? RU.auxW * (1 - (d - RU_LDECEL) / RU_TEXIT) : 0);
export const auxAccelW = (d: number): number => (d < 0 ? 0 : d <= RU_LACCEL ? RU.auxW : d < RU_LACCEL + RU_TENTRY ? RU.auxW * (1 - (d - RU_LACCEL) / RU_TENTRY) : 0);

export interface AuxLane { id: string; kind: 'decel' | 'accel'; carriageway: 'A' | 'B'; turn: 'left' | 'right'; poly: V2[]; fullLen: number; taperLen: number }
export interface RingUTurnUnit {
  island: V2[];
  /** median pieces beyond the noses (left and right), with round noses */
  thin: V2[][];
  aux: AuxLane[];
  /** inner / outer edge of the A (v > 0) and B (v < 0) main carriageway pavement, polylines every 5 m */
  edges: { aInner: V2[]; aOuter: V2[]; bInner: V2[]; bOuter: V2[] };
  /** car centre path of each U-turn (half circle, 25 points) */
  turns: Array<{ id: 'left' | 'right'; from: 'A' | 'B'; centre: V2; path: V2[] }>;
  halfLength: number;
}

const rng = (a: number, b: number, step: number): number[] => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)); const out: number[] = []; for (let k = 0; k <= n; k++) out.push(a + ((b - a) * k) / n); return out; };

/** one aux lane polygon: turn = left (outward = -s) or right (outward = +s); side +1 = v > 0 (A), -1 = v < 0 (B) */
function auxPoly(turn: 'left' | 'right', side: 1 | -1, w: (d: number) => number, total: number): V2[] {
  const dir = turn === 'left' ? -1 : 1; const c = turn === 'left' ? -RU_XC : RU_XC;
  const ds = rng(0, total, 5);
  const inner: V2[] = ds.map((d) => [c + dir * d, side * RU_AUX_IN]);
  const outer: V2[] = ds.map((d) => [c + dir * d, side * (RU_AUX_IN + w(d))]);
  return [...inner, ...outer.reverse()];
}

export function ringUTurnUnit(): RingUTurnUnit {
  const th = Math.asin(RU.medianHalf / RU.rHollow);
  const lArc: V2[] = [], rArc: V2[] = [];
  for (let k = 0; k <= 20; k++) { const a = -th + (2 * th * k) / 20; lArc.push([-RU_XC + RU.rHollow * Math.cos(a), RU.rHollow * Math.sin(a)]); rArc.push([RU_XC - RU.rHollow * Math.cos(a), RU.rHollow * Math.sin(a)]); }
  const island: V2[] = [lArc[lArc.length - 1], ...rArc.slice().reverse(), ...lArc.slice(0, lArc.length - 1)];
  const thinPiece = (side: -1 | 1): V2[] => {
    const tip = side * RU_NOSE, c = tip + side * RU.medianHalf, far = side * RU_HALF;
    const edge = (v: number): V2[] => rng(c, far, 5).map((s) => [s, v] as V2);
    const cap: V2[] = []; for (let k = 0; k <= 20; k++) { const a = (Math.PI * k) / 20; cap.push([c - side * RU.medianHalf * Math.sin(a), RU.medianHalf * Math.cos(a)]); }
    return [...edge(RU.medianHalf), ...edge(-RU.medianHalf).reverse(), ...cap.reverse()];
  };
  const decelTotal = RU_LDECEL + RU_TEXIT, accelTotal = RU_LACCEL + RU_TENTRY;
  const aux: AuxLane[] = [
    { id: 'L-A-decel', kind: 'decel', carriageway: 'A', turn: 'left', poly: auxPoly('left', 1, auxDecelW, decelTotal), fullLen: RU_LDECEL, taperLen: RU_TEXIT },
    { id: 'L-B-accel', kind: 'accel', carriageway: 'B', turn: 'left', poly: auxPoly('left', -1, auxAccelW, accelTotal), fullLen: RU_LACCEL, taperLen: RU_TENTRY },
    { id: 'R-B-decel', kind: 'decel', carriageway: 'B', turn: 'right', poly: auxPoly('right', -1, auxDecelW, decelTotal), fullLen: RU_LDECEL, taperLen: RU_TEXIT },
    { id: 'R-A-accel', kind: 'accel', carriageway: 'A', turn: 'right', poly: auxPoly('right', 1, auxAccelW, accelTotal), fullLen: RU_LACCEL, taperLen: RU_TENTRY },
  ];
  const ss = rng(-RU_HALF, RU_HALF, 5);
  const inner0 = RU.medianHalf + RU.shoulderIn, outer0 = inner0 + RU.lanes * RU.laneW;
  const edges = {
    aInner: ss.map((s) => [s, inner0 + ruShift(s)] as V2), aOuter: ss.map((s) => [s, outer0 + ruShift(s)] as V2),
    bInner: ss.map((s) => [s, -(inner0 + ruShift(s))] as V2), bOuter: ss.map((s) => [s, -(outer0 + ruShift(s))] as V2),
  };
  const pathL: V2[] = [], pathR: V2[] = [];
  for (let k = 0; k <= 24; k++) { const t = (Math.PI * k) / 24; pathL.push([-RU_XC + RU.rc * Math.sin(t), RU.rc * Math.cos(t)]); pathR.push([RU_XC - RU.rc * Math.sin(t), -RU.rc * Math.cos(t)]); }
  return {
    island, thin: [thinPiece(-1), thinPiece(1)], aux, edges,
    turns: [{ id: 'left', from: 'A', centre: [-RU_XC, 0], path: pathL }, { id: 'right', from: 'B', centre: [RU_XC, 0], path: pathR }],
    halfLength: RU_HALF,
  };
}
