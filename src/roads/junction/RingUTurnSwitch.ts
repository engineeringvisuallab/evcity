// RING U-TURN (Step 5 / 6): ONE switch for the ring U-turn units (Config flag or URL ?ringuturn=1, same rule as J300Switch). No three.js, safe for headless scripts (no location there = Config flag only).
import { Config } from '../../core/Config';

export function ringUTurnOn(): boolean {
  if (Config.roads.ringUTurn.enabled) return true;
  try { return typeof location !== 'undefined' && new URLSearchParams(location.search).get('ringuturn') === '1'; } catch { return false; }
}
