import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { FIGURE } from '../assets/figure';
import { spriteUrl } from '../assets/pixelart';
import { MAP_ZOOM, RECENTER_DELAY_MS, shouldFollow } from '../game/follow';
import type { LatLng } from '../game/geo';

/**
 * K1/K2: Leaflet map with a fixed street-level zoom, pixel look and the
 * figure always in the centre. Swiping moves the map only for 3 seconds.
 */
export class GameMap {
  readonly map: L.Map;
  private player: L.Marker;
  private lastUserPanAt: number | null = null;
  private recenterTimer: number | null = null;
  private position: LatLng;

  constructor(private el: HTMLElement, start: LatLng) {
    this.position = start;
    this.map = L.map(el, {
      center: [start.lat, start.lng],
      zoom: MAP_ZOOM,
      minZoom: MAP_ZOOM,
      maxZoom: MAP_ZOOM,
      zoomControl: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      touchZoom: false,
      boxZoom: false,
      keyboard: false,
      inertia: false,
      attributionControl: false,
    });

    L.control.attribution({ position: 'bottomright', prefix: false }).addTo(this.map);

    // Zoom-17 tiles shown at double size: chunky pixels (pixel look) and half the data (N3).
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      tileSize: 512,
      zoomOffset: -1,
      minZoom: MAP_ZOOM,
      maxZoom: MAP_ZOOM,
      crossOrigin: true,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap-Mitwirkende</a>',
    }).addTo(this.map);

    const size = 64; // 16 px sprite at 4× – crisp pixels
    this.player = L.marker([start.lat, start.lng], {
      icon: L.divIcon({
        className: 'player-marker',
        html: `<div class="player-shadow"></div><img class="player-sprite pixelated" alt="" src="${spriteUrl(FIGURE)}" width="${size}" height="${size}">`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size - 4],
      }),
      interactive: false,
      keyboard: false,
      zIndexOffset: 1000,
    }).addTo(this.map);

    this.map.on('dragstart drag', () => this.userPanned());
    this.map.on('dragend', () => this.userPanned());
    this.writeDebug();
  }

  /** K1: moves the figure; the map follows unless the child just swiped (K2). */
  setPlayer(p: LatLng, facingLeft?: boolean): void {
    this.position = p;
    this.player.setLatLng([p.lat, p.lng]);
    const el = this.player.getElement();
    if (el && facingLeft !== undefined) el.classList.toggle('facing-left', facingLeft);
    if (el) {
      el.classList.add('walking');
      window.clearTimeout(Number(el.dataset.walkTimer));
      el.dataset.walkTimer = String(window.setTimeout(() => el.classList.remove('walking'), 1200));
    }
    if (shouldFollow(Date.now(), this.lastUserPanAt)) this.recenter(true);
    this.writeDebug();
  }

  setSearching(searching: boolean): void {
    this.player.getElement()?.classList.toggle('searching', searching);
  }

  recenter(animate: boolean): void {
    this.lastUserPanAt = null;
    this.map.setView([this.position.lat, this.position.lng], MAP_ZOOM, {
      animate,
      duration: 0.5,
      easeLinearity: 0.5,
    } as L.ZoomPanOptions);
  }

  invalidateSize(): void {
    this.map.invalidateSize();
    this.recenter(false);
  }

  private userPanned(): void {
    this.lastUserPanAt = Date.now();
    if (this.recenterTimer !== null) clearTimeout(this.recenterTimer);
    this.recenterTimer = window.setTimeout(() => {
      this.recenterTimer = null;
      this.recenter(true);
    }, RECENTER_DELAY_MS);
  }

  /** Exposes the figure position as data attributes for automatic tests. */
  private writeDebug(): void {
    this.el.dataset.playerLat = this.position.lat.toFixed(7);
    this.el.dataset.playerLng = this.position.lng.toFixed(7);
  }
}
