/**
 * Shared plant state as pure functions of the plant clock t (seconds), so the reactor, the control room and the tests all agree without sharing objects.
 * Rods: a slow 16 s power manoeuvre. Every 90 s (first one at t = 60 s) a SCRAM demonstration: all rods drop in about 1.5 s, stay down 7 s, then come back in 4 s.
 */
export const SCRAM_PERIOD = 90;
export const SCRAM_FIRST = 60;

/** 0 = normal, 1 = rods fully dropped by a scram */
export function scramLevel(t: number): number {
  if (t < SCRAM_FIRST) return 0;
  const u = (t - SCRAM_FIRST) % SCRAM_PERIOD;
  if (u < 1.5) return u / 1.5;
  if (u < 8.5) return 1;
  if (u < 12.5) return 1 - (u - 8.5) / 4;
  return 0;
}
/** 0 = control rods inserted, 1 = fully withdrawn (normal manoeuvre only) */
export function rodUp(t: number): number {
  return 0.5 - 0.5 * Math.cos((t / 16) * Math.PI * 2);
}
/** rod position after a possible scram, 0..1 */
export function rodPos(t: number): number {
  return rodUp(t) * (1 - scramLevel(t));
}
/** relative reactor power 0.15 .. 1 (follows the rods) */
export function power(t: number): number {
  return 0.15 + 0.85 * rodPos(t);
}
