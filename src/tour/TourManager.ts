import type { InfraManager } from '../engineering/InfraManager';
import type { LazyInfra } from '../engineering/LazyInfra';
import { TourUI } from '../ui/TourUI';
import { bn } from '../i18n';

export interface TourManagerDeps {
  container: HTMLElement;
  /** LazyInfra until the engineering code has arrived (same calls). */
  infra: InfraManager | LazyInfra;
}

/**
 * The Tour button = Engineering Tour. Click it, pick an engineering site, and that site's guided tour starts by itself
 * (the camera cuts to the site and the narrated stops run one after another). While a tour runs the button stops it.
 * The tour itself is owned by InfraManager (same tour as pressing Y next to a site).
 */
export class TourManager {
  private readonly ui: TourUI;

  constructor(private readonly d: TourManagerDeps) {
    this.ui = new TourUI(d.container, () => this.onButton(), (id) => this.choose(id));
  }

  /** Called by the engine when a site tour starts / ends. */
  setTouring(active: boolean): void {
    this.ui.setTouring(active);
    if (active) {
      this.ui.hideSites();
      this.ui.hideStatus();
    }
  }

  /**
   * Opens the engineering site list by itself (used by the "Real Site Visit" buttons of the 0-key box: the player has just arrived at a site).
   * `firstId` = the site just visited: it is put at the top of the list, so its tour is one click away. Does nothing while a tour runs.
   */
  openMenu(firstId?: string): void {
    if (this.d.infra.touring) return;
    const list = this.d.infra.listTours().slice();
    if (firstId) list.sort((a, b) => Number(b.id === firstId) - Number(a.id === firstId));
    this.ui.showSites(list);
  }

  private onButton(): void {
    if (this.d.infra.touring) {
      this.d.infra.stopTour();
      return;
    }
    if (this.ui.isOpen) this.ui.hideSites();
    else this.ui.showSites(this.d.infra.listTours());
  }

  private choose(id: string): void {
    const result = this.d.infra.startById(id);
    if (result === 'blocked') this.ui.showStatus(bn.tour.blocked, 7);
  }

  dispose(): void {
    this.ui.dispose();
  }
}
