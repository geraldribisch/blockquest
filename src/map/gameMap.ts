import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { FIGURE } from '../assets/figure';
import { spriteUrl } from '../assets/pixelart';
import { BUILD_ZOOM, MAP_ZOOM, RECENTER_DELAY_MS, shouldFollow } from '../game/follow';
import { offsetM, type LatLng } from '../game/geo';

const LONG_PRESS_MS = 600;
const LONG_PRESS_SLOP_PX = 12;

export interface MapCallbacks {
  onTap?(p: LatLng): void;
  onLongPress?(p: LatLng): void;
  onViewChange?(): void;
}

/**
 * K1/K2: Leaflet map with a fixed street-level zoom, pixel look and the
 * figure always in the centre. Swiping moves the map only for 3 seconds.
 * B1: build mode zooms in so the 3 m build grid is big enough for a child's finger.
 */
export class GameMap {
  readonly map: L.Map;
  private player: L.Marker;
  private lastUserPanAt: number | null = null;
  private recenterTimer: number | null = null;
  private position: LatLng;
  private buildMode = false;
  /** B4: while showing a far away structure the map does not follow the figure. */
  private showing: L.Marker | null = null;
  private reach: L.Circle;
  private suppressClick = false;

  constructor(
    private el: HTMLElement,
    start: LatLng,
    private cb: MapCallbacks = {},
  ) {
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
    // In build mode the same tiles are simply scaled up further – no extra downloads.
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      tileSize: 512,
      zoomOffset: -1,
      minZoom: MAP_ZOOM,
      maxZoom: BUILD_ZOOM,
      maxNativeZoom: MAP_ZOOM,
      crossOrigin: true,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap-Mitwirkende</a>',
    }).addTo(this.map);

    this.reach = L.circle([start.lat, start.lng], {
      radius: 35,
      interactive: false,
      color: '#ffe14d',
      weight: 3,
      dashArray: '6 6',
      fill: false,
    });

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

    this.map.on('dragstart drag dragend', () => this.userPanned());
    this.map.on('moveend', () => this.cb.onViewChange?.());
    this.map.on('click', (e: L.LeafletMouseEvent) => {
      if (this.suppressClick) {
        this.suppressClick = false;
        return;
      }
      this.cb.onTap?.({ lat: e.latlng.lat, lng: e.latlng.lng });
    });
    this.setupLongPress();
    this.writeDebug();
  }

  get isBuildMode(): boolean {
    return this.buildMode;
  }

  /** K1: moves the figure; the map follows unless the child just swiped (K2). */
  setPlayer(p: LatLng, facingLeft?: boolean): void {
    this.position = p;
    this.player.setLatLng([p.lat, p.lng]);
    this.reach.setLatLng([p.lat, p.lng]);
    const el = this.player.getElement();
    if (el && facingLeft !== undefined) el.classList.toggle('facing-left', facingLeft);
    if (el) {
      el.classList.add('walking');
      window.clearTimeout(Number(el.dataset.walkTimer));
      el.dataset.walkTimer = String(window.setTimeout(() => el.classList.remove('walking'), 1200));
    }
    if (this.buildMode) this.map.setMaxBounds(this.buildBounds());
    if (!this.showing && !this.buildMode && shouldFollow(Date.now(), this.lastUserPanAt)) this.recenter(true);
    if (this.buildMode && !this.lastUserPanAt) this.recenter(false);
    this.writeDebug();
  }

  setSearching(searching: boolean): void {
    this.player.getElement()?.classList.toggle('searching', searching);
  }

  recenter(animate: boolean): void {
    this.lastUserPanAt = null;
    this.map.setView([this.position.lat, this.position.lng], this.buildMode ? BUILD_ZOOM : MAP_ZOOM, {
      animate,
      duration: 0.5,
      easeLinearity: 0.5,
    } as L.ZoomPanOptions);
  }

  invalidateSize(): void {
    this.map.invalidateSize();
    this.recenter(false);
  }

  /** B1: build mode – zoom in to the 3 m grid, panning limited to the 35 m reach. */
  setBuildMode(on: boolean): void {
    if (on === this.buildMode) return;
    this.stopShowing();
    this.buildMode = on;
    this.lastUserPanAt = null;
    if (this.recenterTimer !== null) clearTimeout(this.recenterTimer);
    this.recenterTimer = null;
    document.documentElement.dataset.build = on ? 'on' : 'off';
    if (on) {
      this.map.setMaxZoom(BUILD_ZOOM);
      this.map.setMinZoom(BUILD_ZOOM);
      this.map.setView([this.position.lat, this.position.lng], BUILD_ZOOM, { animate: false });
      this.map.setMaxBounds(this.buildBounds());
      this.reach.addTo(this.map);
    } else {
      this.map.setMaxBounds(undefined as unknown as L.LatLngBoundsExpression);
      this.map.setMinZoom(MAP_ZOOM);
      this.map.setView([this.position.lat, this.position.lng], MAP_ZOOM, { animate: false });
      this.map.setMaxZoom(MAP_ZOOM);
      this.reach.remove();
    }
  }

  /** B4: shows a place on the map (e.g. a structure) until stopShowing() is called. */
  showPlace(p: LatLng): void {
    this.setBuildMode(false);
    this.stopShowing();
    this.showing = L.marker([p.lat, p.lng], {
      icon: L.divIcon({ className: 'show-marker', html: '<div class="show-ring"></div>', iconSize: [72, 72], iconAnchor: [36, 36] }),
      interactive: false,
      keyboard: false,
    }).addTo(this.map);
    this.map.setView([p.lat, p.lng], MAP_ZOOM, { animate: false });
  }

  get isShowing(): boolean {
    return this.showing !== null;
  }

  stopShowing(): void {
    if (!this.showing) return;
    this.showing.remove();
    this.showing = null;
    this.recenter(false);
  }

  /** Visible bounds with a margin (for resource cells). */
  viewBounds(padRatio = 0.15): { south: number; west: number; north: number; east: number } {
    const b = this.map.getBounds().pad(padRatio);
    return { south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() };
  }

  /** Metres per CSS pixel at the current zoom. */
  metresPerPixel(): number {
    const c = this.map.getCenter();
    const a = this.map.latLngToContainerPoint(c);
    const b = this.map.containerPointToLatLng(a.add([100, 0]));
    return c.distanceTo(b) / 100;
  }

  private buildBounds(): L.LatLngBounds {
    const sw = offsetM(this.position, -40, -40);
    const ne = offsetM(this.position, 40, 40);
    return L.latLngBounds([sw.lat, sw.lng], [ne.lat, ne.lng]);
  }

  private userPanned(): void {
    this.lastUserPanAt = Date.now();
    if (this.buildMode || this.showing) return; // B1/B4: no jump back while building or looking at a structure
    if (this.recenterTimer !== null) clearTimeout(this.recenterTimer);
    this.recenterTimer = window.setTimeout(() => {
      this.recenterTimer = null;
      if (!this.buildMode && !this.showing) this.recenter(true);
    }, RECENTER_DELAY_MS);
  }

  /** B3: long press anywhere on the map. */
  private setupLongPress(): void {
    const c = this.map.getContainer();
    let timer: number | null = null;
    let start: { x: number; y: number } | null = null;
    const cancel = () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      start = null;
    };
    c.addEventListener('pointerdown', (e) => {
      if (e.isPrimary === false || (e.target as HTMLElement).closest('.leaflet-marker-icon')) return;
      cancel();
      start = { x: e.clientX, y: e.clientY };
      const rect = c.getBoundingClientRect();
      const pt = L.point(e.clientX - rect.left, e.clientY - rect.top);
      timer = window.setTimeout(() => {
        timer = null;
        this.suppressClick = true;
        window.setTimeout(() => (this.suppressClick = false), 800);
        const ll = this.map.containerPointToLatLng(pt);
        this.cb.onLongPress?.({ lat: ll.lat, lng: ll.lng });
      }, LONG_PRESS_MS);
    });
    c.addEventListener('pointermove', (e) => {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > LONG_PRESS_SLOP_PX) cancel();
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(ev, cancel);
    c.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** Exposes the figure position as data attributes for automatic tests. */
  private writeDebug(): void {
    this.el.dataset.playerLat = this.position.lat.toFixed(7);
    this.el.dataset.playerLng = this.position.lng.toFixed(7);
  }
}
