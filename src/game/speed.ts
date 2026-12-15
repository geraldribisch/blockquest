import { distanceM, type LatLng } from './geo';

/** R8: mining is locked above 10 km/h, averaged over 10 s. */
export const SPEED_LIMIT_KMH = 10;
export const SPEED_WINDOW_MS = 10_000;

export interface TimedPos extends LatLng {
  time: number;
}

/** Keeps only samples needed for the speed window. */
export function trimSamples(samples: TimedPos[], now: number, windowMs = SPEED_WINDOW_MS): TimedPos[] {
  return samples.filter((s) => now - s.time <= windowMs);
}

/**
 * Average speed over the last `windowMs`: straight-line distance between the oldest
 * sample in the window and the newest, divided by the full window. Using the displacement
 * (not the path length) keeps GPS jitter while standing still from counting as speed.
 */
export function averageSpeedKmh(samples: TimedPos[], now: number, windowMs = SPEED_WINDOW_MS): number {
  const inWindow = trimSamples(samples, now, windowMs);
  if (inWindow.length < 2) return 0;
  const first = inWindow[0];
  const last = inWindow[inWindow.length - 1];
  return (distanceM(first, last) / (windowMs / 1000)) * 3.6;
}

export function tooFast(samples: TimedPos[], now: number): boolean {
  return averageSpeedKmh(samples, now) > SPEED_LIMIT_KMH;
}
