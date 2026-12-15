import fixture from '../fixtures/augarten.json' with { type: 'json' };
import { distanceM, offsetM, type LatLng } from '../../src/game/geo';
import { resourceCellsIn } from '../../src/game/grid';
import { dayKey, rollResource, type Resource } from '../../src/game/spawn';
import { parseOverpass } from '../../src/game/terrain';

/**
 * Test planning in Node with the same pure game logic as the app:
 * finds a calendar day on which the Augarten fixture has the wanted resources,
 * so E2E tests do not depend on the day they run.
 */
export const START: LatLng = { lat: 48.2262, lng: 16.3755 };
const geo = parseOverpass(fixture);

export function resourcesOn(time: number, around: LatLng = START, radiusM = 150): Resource[] {
  const n = offsetM(around, radiusM, radiusM);
  const s = offsetM(around, -radiusM, -radiusM);
  return resourceCellsIn({ south: s.lat, west: s.lng, north: n.lat, east: n.lng })
    .map((c) => rollResource(c, dayKey(time), geo))
    .filter((r): r is Resource => r !== null);
}

/** Screen offset (CSS px, zoom 18) of a resource relative to the figure. */
export function screenOffset(r: Resource, from: LatLng = START): { dx: number; dy: number } {
  const mpp = (156_543.033_92 * Math.cos((from.lat * Math.PI) / 180)) / 2 ** 18;
  const east = distanceM(from, { lat: from.lat, lng: r.pos.lng }) * Math.sign(r.pos.lng - from.lng);
  const north = distanceM(from, { lat: r.pos.lat, lng: from.lng }) * Math.sign(r.pos.lat - from.lat);
  return { dx: east / mpp, dy: -north / mpp };
}

/** Not hidden under the HUD (right buttons, hotbar) on a Pixel 7 and not under the figure. */
export function tappable(r: Resource, from: LatLng = START): boolean {
  const { dx, dy } = screenOffset(r, from);
  return dx > -170 && dx < 90 && dy > -170 && dy < 170 && Math.hypot(dx, dy + 30) > 45;
}

/** Noon of the first day (from 2026-01-01) for which `ok` holds. */
export function findDay<T>(ok: (time: number) => T | null | undefined | false): { time: number; value: T } {
  for (let d = 0; d < 400; d++) {
    const time = new Date(2026, 0, 1 + d, 12, 0, 0).getTime();
    const value = ok(time);
    if (value) return { time, value };
  }
  throw new Error('No suitable day found');
}

export const inReach = (r: Resource, from: LatLng = START) => distanceM(from, r.pos) <= 30;
export const farAway = (r: Resource, from: LatLng = START) => distanceM(from, r.pos) >= 45;
