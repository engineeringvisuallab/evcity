// 5 city flyover prototypes. Along +x from 0 to L, centred on z = 0; the city road underneath is part of the prototype.
import * as THREE from 'three';
import { ProtoBuilder, type V3, v3, line, profileY, arc, turtle } from './ProtoKit';
import { roadDeck, supportPath, groundRoad, reqWidth } from './Elements';
import type { ProtoDef, ProtoInfo } from './Types';
import { easeClimb, STD } from './Eng';

const LV = 7.5;
const CLIMB = 110; // ramp length (m) from grade to the flyover level (~6.5 % grade)

function finish(b: ProtoBuilder, id: string, L: number, width: number): THREE.Group {
  const g = b.build(id);
  const info: ProtoInfo = { id, length: L, deckY: 0.12, width };
  g.userData.proto = info;
  return g;
}

/** Grade -> h -> grade along a path. */
function upDown(path: V3[], h: number, _climb = CLIMB, y0 = 0.14): V3[] {
  void _climb;
  return profileY(path, (s, T) => Math.min(h, y0 + easeClimb(s, h - y0, STD.gradeFlyover), y0 + easeClimb(T - s, h - y0, STD.gradeFlyover)));
}

/** City crossing road along z at x, plus a few kerb islands. */
function crossStreet(b: ProtoBuilder, x: number, len: number, width = 16): void {
  groundRoad(b, line(v3(x, 0, -len / 2), v3(x, 0, len / 2), 4), width, 2);
}

function f01(L: number): THREE.Group {
  // Straight 4-lane flyover over a busy junction, single-column hammer piers, at-grade service roads both sides
  const b = new ProtoBuilder();
  const W = reqWidth({ lanesEach: 2, median: 0.8 });
  const p = upDown(line(v3(0, 0, 0), v3(L, 0, 0), 4), LV);
  roadDeck(b, p, { width: W, lanesEach: 2, median: 0.8, parapet: 'jersey', lamps: 36, medianLamps: true, kind: 'flyover', speed: 50 });
  supportPath(b, p, W, 30, 'hammer');
  for (const z of [-1, 1]) groundRoad(b, line(v3(0, 0, z * (W / 2 + 7.5)), v3(L, 0, z * (W / 2 + 7.5)), 4), 12, 1);
  crossStreet(b, L / 2, 220, 18);
  return finish(b, 'flyover-01', L, W);
}

function f02(L: number): THREE.Group {
  // Curved S flyover following a bending street, portal piers
  const b = new ProtoBuilder();
  // reverse S on exact arcs, R = 150 m (>= 80 m for 50 km/h at e = 8 %), lateral shift 2 x 18 m
  const W = reqWidth({ lanesEach: 2 }), R = 150, th = 26;
  const mid = turtle(0, 0, 0, [[R, -th], 20, [R, 2 * th], 20, [R, -th]]);
  const a = Math.max(20, (L - mid[mid.length - 1].x) / 2);
  const plan = turtle(0, 0, 0, [a, [R, -th], 20, [R, 2 * th], 20, [R, -th], a], 4);
  const p = upDown(plan, LV);
  roadDeck(b, p, { width: W, lanesEach: 2, parapet: 'steel', parapetMat: 'steelBlue', lamps: 34, kind: 'flyover', speed: 50 });
  supportPath(b, p, W, 28, 'portal');
  // the city street below runs as two carriageways outside the flyover footprint (service roads)
  for (const sd of [-1, 1]) groundRoad(b, plan.map((q, i) => { const n = plan[Math.min(i + 1, plan.length - 1)], pv = plan[Math.max(i - 1, 0)]; const tx = n.x - pv.x, tz = n.z - pv.z, l = Math.hypot(tx, tz) || 1; const o = sd * (W / 2 + 7); return v3(q.x - (tz / l) * o, 0, q.z + (tx / l) * o); }), 11, 1);
  crossStreet(b, L * 0.5, 200);
  return finish(b, 'flyover-02', L, W);
}

function f03(L: number): THREE.Group {
  // Double-decker flyover: lower deck over the first junction, upper deck over both (two junctions + rail line)
  const b = new ProtoBuilder();
  const lower = upDown(line(v3(0, 0, -9), v3(L, 0, -9), 4), LV, 100);
  const upper = upDown(line(v3(L * 0.05, 0, 9), v3(L * 0.95, 0, 9), 4), LV * 2, 160);
  roadDeck(b, lower, { width: 12, oneWayLanes: 2, lanesEach: 0, parapet: 'jersey', lamps: 40, kind: 'flyover', speed: 50 });
  roadDeck(b, upper, { width: 12, oneWayLanes: 2, lanesEach: 0, parapet: 'glass', lamps: 40, kind: 'flyover', speed: 50 });
  supportPath(b, lower, 12, 30, 'round');
  supportPath(b, upper, 12, 30, 'Y');
  for (const z of [-25.5, 25.5]) groundRoad(b, line(v3(0, 0, z), v3(L, 0, z), 4), 19.2, 2); // service roads outside the decks
  crossStreet(b, L * 0.35, 200);
  crossStreet(b, L * 0.65, 200);
  return finish(b, 'flyover-03', L, 30);
}

function f04(L: number): THREE.Group {
  // Y-split flyover: one trunk rises, splits into a straight arm and a 45-degree arm
  const b = new ProtoBuilder();
  const xs = L * 0.45;
  const trunk = profileY(line(v3(0, 0, 0), v3(xs, 0, 0), 4), (s) => 0.14 + easeClimb(s, LV - 0.14, STD.gradeFlyover));
  roadDeck(b, trunk, { width: reqWidth({ oneWayLanes: 4 }), lanesEach: 0, oneWayLanes: 4, parapet: 'jersey', lamps: 36, kind: 'flyover', speed: 50 });
  supportPath(b, trunk, 17, 30, 'hammer');
  // arms: straight one, and a 45-degree one on an R = 120 m arc; both stay at LV and come down at <= 5 % at their ends
  const down = (pl: V3[]) => profileY(pl, (s, T) => Math.min(LV, 0.14 + easeClimb(T - s, LV - 0.14, STD.gradeFlyover)));
  const arm1 = down(line(v3(xs, 0, -4.25), v3(L, 0, -4.25), 4));
  const rest = L - xs - 40 - 120 * Math.sin(Math.PI / 4);
  const arm2 = down(turtle(xs, 4.75, 0, [40, [120, 45], Math.max(60, rest / Math.SQRT1_2)], 4));
  for (const arm of [arm1, arm2]) {
    roadDeck(b, arm, { width: 9, lanesEach: 0, oneWayLanes: 2, parapet: 'jersey', lamps: 36, kind: 'flyover', speed: 50 });
    supportPath(b, arm, 9, 28, 'round');
  }
  groundRoad(b, line(v3(0, 0, -16), v3(L, 0, -16), 4), 12, 1);
  crossStreet(b, xs + 90, 260);
  return finish(b, 'flyover-04', L, 17);
}

function f05(L: number): THREE.Group {
  // U-turn loop flyover: lets traffic turn back over the road without a signal
  const b = new ProtoBuilder();
  const road = line(v3(0, 0, 0), v3(L, 0, 0), 4);
  groundRoad(b, road, 26, 3, 3);
  const r = 26, cx = L * 0.62;
  const up = line(v3(L * 0.12, 0, 19), v3(cx, 0, 19), 4);
  const loop = arc(cx, -8, 27, Math.PI / 2, -Math.PI / 2, 0, 0, 3);
  const down = line(v3(cx, 0, -35), v3(L * 0.12, 0, -35), 4);
  const all = [...up, ...loop.slice(1), ...down.slice(1)];
  const p = upDown(all, LV, 120);
  roadDeck(b, p, { width: 9, oneWayLanes: 2, lanesEach: 0, parapet: 'jersey', lamps: 30, kind: 'flyover', speed: 30 });
  supportPath(b, p, 9, 24, 'round');
  // a small park in the loop
  b.column('grass', cx, -8, 0, 0.2, r - 8, 32);
  return finish(b, 'flyover-05', L, 26);
}

const def = (n: number, name: string, bn: string, about: string, build: (L: number) => THREE.Group, d = 520, min = 260, max = 3000): ProtoDef => ({
  id: `flyover-${String(n).padStart(2, '0')}`, category: 'flyover', name, bn, material: 'concrete', about, build, defaultLength: d, minLength: min, maxLength: max,
});

export const FLYOVERS: ProtoDef[] = [
  def(1, 'Straight junction flyover', 'সোজা ফ্লাইওভার', '4 lanes over a junction, service roads below', f01),
  def(2, 'Curved S flyover', 'বাঁকা (S) ফ্লাইওভার', 'Follows a bending street on portal piers', f02, 600, 300),
  def(3, 'Double-decker flyover', 'ডাবল-ডেকার ফ্লাইওভার', 'Two levels: lower and upper decks over two junctions', f03, 700, 400),
  def(4, 'Y-split flyover', 'ওয়াই-স্প্লিট ফ্লাইওভার', 'One trunk splits into a straight and a turning arm', f04, 560, 420),
  def(5, 'U-turn loop flyover', 'ইউ-টার্ন লুপ ফ্লাইওভার', 'Turn back over the road without a signal', f05, 420, 300, 1200),
];
