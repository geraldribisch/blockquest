/** Geographic helpers. Pure functions, no browser dependencies. */

export interface LatLng {
  lat: number;
  lng: number;
}

/** A position fix as delivered by GPS (or the test-mode d-pad). */
export interface Fix extends LatLng {
  /** Accuracy radius in metres. */
  accuracy: number;
  /** Timestamp in milliseconds. */
  time: number;
}

const EARTH_RADIUS_M = 6_371_008.8;
const toRad = (deg: number): number => (deg * Math.PI) / 180;

/** Great-circle distance in metres (haversine). */
export function distanceM(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** Moves a position by the given metres to the north and east (flat-earth approximation, fine below ~10 km). */
export function offsetM(p: LatLng, northM: number, eastM: number): LatLng {
  const dLat = northM / EARTH_RADIUS_M;
  const dLng = eastM / (EARTH_RADIUS_M * Math.cos(toRad(p.lat)));
  return { lat: p.lat + (dLat * 180) / Math.PI, lng: p.lng + (dLng * 180) / Math.PI };
}

/** Default start position: Augarten, Vienna. Used before the first GPS fix. */
export const DEFAULT_POSITION: LatLng = { lat: 48.2262, lng: 16.3755 };
