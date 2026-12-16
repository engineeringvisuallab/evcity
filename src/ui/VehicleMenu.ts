import { VehicleViewer, type ViewerItem } from './VehicleViewer';

/**
 * "N" key: opens the 3D showroom straight away. Pick a vehicle there, then `onChoose(id)` brings it to the player.
 * `onChoose` returns null when it worked (the showroom closes) or a Bangla message when it could not (it stays open and shows it).
 * The UI owns no game logic.
 */
export class VehicleMenu {
  private viewer: VehicleViewer;

  constructor(
    parent: HTMLElement,
    items: ViewerItem[],
    private onChoose: (id: string) => string | null,
    /** The canvas: pointer lock is requested again on it after a pick, so the game goes on without an extra click. */
    private lockTarget?: HTMLElement,
    /** While this returns true the N key is left to the game (the Suprim uses N for flight mode). */
    private blocked: () => boolean = () => false,
  ) {
    this.viewer = new VehicleViewer(
      parent,
      items,
      (id) => {
        const err = this.onChoose(id);
        if (err) this.viewer.showNote(err);
        else this.close(true);
      },
      () => this.close(true),
    );
    // capture phase: while the showroom is open the game must not see the digit keys (weapon switch) or Escape
    window.addEventListener('keydown', this.onKey, true);
  }

  get isOpen(): boolean {
    return this.viewer.isOpen;
  }

  open(): void {
    if (document.pointerLockElement) document.exitPointerLock(); // the mouse is needed for the buttons
    this.viewer.open();
  }

  close(relock = false): void {
    this.viewer.close();
    if (relock) this.relock();
  }

  /** Body colour chosen in the showroom for this vehicle id. */
  paintOf(id: string): number | undefined {
    return this.viewer.paintOf(id);
  }

  private relock(): void {
    try {
      const p = (this.lockTarget as (HTMLElement & { requestPointerLock(): Promise<void> | void }) | undefined)?.requestPointerLock();
      if (p && typeof (p as Promise<void>).catch === 'function') (p as Promise<void>).catch(() => undefined);
    } catch {
      /* the browser refused (e.g. the lock was just released): the first click on the game locks it again */
    }
  }

  private onKey = (e: KeyboardEvent): void => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.code === 'KeyN') {
      if (this.blocked() && !this.isOpen) return;
      if (e.repeat) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (this.isOpen) this.close(true);
      else this.open();
      return;
    }
    if (!this.isOpen) return;
    e.stopImmediatePropagation();
    if (e.code === 'Tab' || e.code === 'Space') return; // button focus
    e.preventDefault();
    if (e.code === 'Escape') this.close();
    else if (e.code === 'ArrowLeft') this.viewer.step(-1);
    else if (e.code === 'ArrowRight') this.viewer.step(1);
    else if (e.code === 'Enter' && !e.repeat) this.viewer.call();
  };

  dispose(): void {
    window.removeEventListener('keydown', this.onKey, true);
    this.viewer.dispose();
  }
}
