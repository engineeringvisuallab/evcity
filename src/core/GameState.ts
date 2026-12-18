/** True once main.ts says the first terrain is in (the loading screen is gone). False while booting and in headless tests (no `window`). */
export function gameIsUp(): boolean {
  return typeof window !== 'undefined' && (window as unknown as { __evBooted?: boolean }).__evBooted === true;
}
