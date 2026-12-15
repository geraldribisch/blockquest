import type { Fix } from '../game/geo';

export type GpsError = 'denied' | 'unavailable' | 'unsupported';

export interface GpsCallbacks {
  onFix(fix: Fix): void;
  onError(err: GpsError): void;
}

/** N2: GPS fixes are processed at most once per second. */
export const GPS_MIN_INTERVAL_MS = 1000;

/** Wraps navigator.geolocation.watchPosition, throttled to 1 fix per second. */
export class GpsSource {
  private watchId: number | null = null;
  private lastEmit = 0;
  private pending: Fix | null = null;
  private timer: number | null = null;

  constructor(private cb: GpsCallbacks) {}

  start(): void {
    if (this.watchId !== null) return;
    if (!('geolocation' in navigator)) {
      this.cb.onError('unsupported');
      return;
    }
    this.watchId = navigator.geolocation.watchPosition(
      (pos) =>
        this.push({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          time: Date.now(),
        }),
      (err) => this.cb.onError(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: true, maximumAge: GPS_MIN_INTERVAL_MS, timeout: 20_000 },
    );
  }

  stop(): void {
    if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId);
    this.watchId = null;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.pending = null;
  }

  private push(fix: Fix): void {
    const wait = this.lastEmit + GPS_MIN_INTERVAL_MS - Date.now();
    if (wait <= 0) {
      this.emit(fix);
      return;
    }
    this.pending = fix;
    this.timer ??= window.setTimeout(() => {
      this.timer = null;
      if (this.pending) this.emit(this.pending);
    }, wait);
  }

  private emit(fix: Fix): void {
    this.pending = null;
    this.lastEmit = Date.now();
    this.cb.onFix(fix);
  }
}
