// FISHING (real): the fight between the fish and the angler. Pure (no three.js): Fishing.ts draws it, scripts/fishing-test.ts tunes it.
//
// The fish alternates RUN (it pulls hard and takes line) and REST (it hangs, tired). The angler holds K to wind in and lets go to give line:
//   - winding in while the fish runs = high line tension: above 1.0 for half a second and the line snaps (fish + bait lost)
//   - letting go while the fish runs = it takes line (it can strip the spool: lost) but wins no ground
//   - winding in while it rests = the fish comes closer and tires (stamina falls); a tired fish pulls weakly
//   - a slack line for too long and the fish shakes the hook off
// A heavy fish on a light rod (power = kg / rod.maxKg above 1) pulls much harder, so a bamboo rod really cannot land a 12 kg boal.

export type FightPhase = 'run' | 'rest';
export interface FightState { stamina: number; dist: number; phase: FightPhase; phaseT: number; tension: number; over: number; slack: number; maxDist: number }
export interface FightParams { strength: number; power: number; reelSpeed: number }
export type FightResult = 'on' | 'landed' | 'snapped' | 'lost';

export const LAND_DIST = 1.3;

export function newFight(dist: number, rnd: () => number): FightState {
  return { stamina: 1, dist, phase: 'rest', phaseT: 0.6 + rnd() * 0.8, tension: 0.2, over: 0, slack: 0, maxDist: dist * 1.7 + 8 };
}

/** Line load (0..1+, 1 = the line breaks) the fish puts on the line right now. */
export function fishPull(s: FightState, p: FightParams): number {
  const w = 0.55 + 0.45 * Math.min(5, p.power);
  const run = (0.35 + 0.35 * p.strength) * w * (0.45 + 0.55 * s.stamina);
  return s.phase === 'run' ? run : run * 0.25;
}

export function fightStep(s: FightState, p: FightParams, held: boolean, dt: number, rnd: () => number): FightResult {
  // phases
  s.phaseT -= dt;
  if (s.phaseT <= 0) {
    if (s.phase === 'rest') { s.phase = 'run'; s.phaseT = 1.0 + rnd() * 1.6; }
    else { s.phase = 'rest'; s.phaseT = (1.6 + rnd() * 1.8) * (1.3 - 0.5 * p.strength) * (0.7 + 0.5 * s.stamina); }
  }
  const pull = fishPull(s, p);
  const w = 0.55 + 0.45 * Math.min(5, p.power);
  const target = held ? pull + 0.28 * w : pull * 0.6;
  s.tension += (target - s.tension) * Math.min(1, dt * 6);
  // the line
  if (s.tension > 1.0) s.over += dt; else s.over = Math.max(0, s.over - dt * 1.5);
  if (s.over > 0.5) return 'snapped';
  if (held) {
    s.slack = 0;
    if (s.tension <= 0.98) s.dist -= p.reelSpeed * dt * (s.phase === 'run' ? 0.35 : 1);
    s.stamina = Math.max(0, s.stamina - dt * (0.045 + 0.06 * s.tension));
  } else {
    s.slack += dt;
    if (s.phase === 'run') s.dist += (1.0 + 1.8 * p.strength) * dt * (0.4 + 0.6 * s.stamina);
    s.stamina = Math.min(1, s.stamina + dt * 0.02);
    if (s.slack > 4.2) return 'lost';
  }
  if (s.dist > s.maxDist) return 'lost';
  if (s.dist <= LAND_DIST) return 'landed';
  return 'on';
}

/** The fight numbers of a fish (strength from the species, power from its weight and the rod). */
export function fightParams(speciesFight: number, kg: number, speciesKgMax: number, rodMaxKg: number, rodReel: number): FightParams {
  const strength = Math.min(1.2, speciesFight * (0.6 + 0.8 * Math.min(1, kg / speciesKgMax)));
  return { strength, power: kg / rodMaxKg, reelSpeed: rodReel };
}
