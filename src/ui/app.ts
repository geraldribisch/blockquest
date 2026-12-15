import { ICON_GEAR, ICON_PIN } from '../assets/icons';
import type { Fix, LatLng } from '../game/geo';
import { filterFix, initialGpsFilterState, type GpsFilterState } from '../game/gpsFilter';
import { step, virtualFix, type Direction } from '../game/movement';
import { GameMap } from '../map/gameMap';
import { GpsSource, type GpsError } from '../map/gps';
import { ScreenKeeper } from '../map/wakeLock';
import type { SaveManager } from '../storage/saveStore';
import { createDpad } from './dpad';
import { h, icon, iconButton } from './dom';
import { showParentGate } from './parentGate';
import { showSettings } from './settingsScreen';

type Mode = 'gps' | 'test';

/** Wires map, GPS, test mode and the parents' area together. */
export class App {
  private map!: GameMap;
  private gps: GpsSource;
  private keeper = new ScreenKeeper();
  private filter: GpsFilterState = initialGpsFilterState;
  private gpsError: GpsError | null = null;
  private mode: Mode | null = null;
  private position: LatLng;

  private statusChip = h('div', { class: 'status-chip', role: 'status', 'data-testid': 'gps-status', hidden: true });
  private testBadge = h('div', { class: 'test-badge', 'data-testid': 'test-badge', hidden: true }, 'TEST');
  private dpad: HTMLElement;

  constructor(
    private root: HTMLElement,
    private save: SaveManager,
    private appVersion: string,
  ) {
    this.position = { ...save.state.player.position };
    this.gps = new GpsSource({ onFix: (f) => this.onGpsFix(f), onError: (e) => this.onGpsError(e) });
    this.dpad = createDpad((d) => this.onDpad(d));
  }

  start(): void {
    const mapEl = h('div', { id: 'map', 'data-testid': 'map' });
    const gear = iconButton(ICON_GEAR, 'Elternbereich', 'btn-parents');
    gear.addEventListener('click', () =>
      showParentGate(this.root, () => showSettings(this.root, this.save, this.appVersion)),
    );
    const hud = h(
      'div',
      { class: 'hud' },
      h('div', { class: 'hud-top' }, h('div', { class: 'hud-left' }, this.statusChip, this.testBadge), gear),
      h('div', { class: 'hud-bottom' }, this.dpad),
    );
    this.root.append(mapEl, hud);

    this.map = new GameMap(mapEl, this.position);
    window.addEventListener('resize', () => this.map.invalidateSize());
    void this.keeper.enable(); // K4

    this.save.onChange((s) => this.applyMode(s.settings.testMode ? 'test' : 'gps'));
    this.applyMode(this.save.state.settings.testMode ? 'test' : 'gps');

    const flush = () => void this.save.flush();
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
    window.addEventListener('pagehide', flush);
  }

  private applyMode(mode: Mode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    document.documentElement.dataset.mode = mode;
    this.dpad.hidden = mode !== 'test';
    this.testBadge.hidden = mode !== 'test';
    if (mode === 'test') {
      this.gps.stop();
      this.gpsError = null;
      this.map.setSearching(false);
    } else {
      this.filter = initialGpsFilterState;
      this.gps.start();
    }
    this.renderStatus();
  }

  private onGpsFix(fix: Fix): void {
    if (this.mode !== 'gps') return;
    this.gpsError = null;
    const r = filterFix(this.filter, fix);
    this.filter = r.state;
    if (r.verdict === 'accepted') this.moveTo(fix);
    this.renderStatus();
  }

  private onGpsError(err: GpsError): void {
    if (this.mode !== 'gps') return;
    // Timeouts/"unavailable" are normal while searching; only show real blockers.
    this.gpsError = err === 'unavailable' ? null : err;
    this.renderStatus();
  }

  private onDpad(dir: Direction): void {
    if (this.mode !== 'test') return;
    this.moveTo(virtualFix(step(this.position, dir), Date.now()));
  }

  private moveTo(p: LatLng): void {
    const facingLeft = p.lng < this.position.lng ? true : p.lng > this.position.lng ? false : undefined;
    this.position = { lat: p.lat, lng: p.lng };
    this.map.setPlayer(this.position, facingLeft);
    this.save.update((s) => (s.player.position = { ...this.position }));
  }

  /** K3: "Suche GPS …" while there is no accurate fix. */
  private renderStatus(): void {
    const chip = this.statusChip;
    let text: string | null = null;
    if (this.mode === 'gps') {
      if (this.gpsError === 'denied') text = 'Standort nicht erlaubt';
      else if (this.gpsError === 'unsupported') text = 'Kein GPS verfügbar';
      else if (this.filter.status === 'searching') text = 'Suche GPS …';
    }
    chip.hidden = text === null;
    chip.replaceChildren(...(text ? [icon(ICON_PIN, 24, 'pulse'), h('span', {}, text)] : []));
    document.documentElement.dataset.gps = this.mode === 'gps' ? (text ? 'searching' : 'ok') : 'off';
    this.map.setSearching(this.mode === 'gps' && text !== null);
  }
}
