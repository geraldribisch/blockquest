import { offsetM, type Fix, type LatLng } from './geo';

/** K5: d-pad directions in test mode. */
export type Direction = 'up' | 'down' | 'left' | 'right';

/** Metres moved per d-pad step. */
export const DPAD_STEP_M = 4;

const VECTORS: Record<Direction, [north: number, east: number]> = {
  up: [1, 0],
  down: [-1, 0],
  left: [0, -1],
  right: [0, 1],
};

/** Returns the position after one d-pad step. */
export function step(p: LatLng, dir: Direction, stepM = DPAD_STEP_M): LatLng {
  const [n, e] = VECTORS[dir];
  return offsetM(p, n * stepM, e * stepM);
}

/** Builds a perfectly accurate virtual fix for test mode. */
export function virtualFix(p: LatLng, time: number): Fix {
  return { lat: p.lat, lng: p.lng, accuracy: 1, time };
}
