import { describe, expect, it } from 'vitest';
import { offsetM } from '../../src/game/geo';
import { averageSpeedKmh, tooFast, trimSamples, type TimedPos } from '../../src/game/speed';

const START = { lat: 48.2262, lng: 16.3755 };

/** Samples once per second moving north at the given speed. */
function track(kmh: number, seconds: number, t0 = 0): TimedPos[] {
  const out: TimedPos[] = [];
  for (let s = 0; s <= seconds; s++) out.push({ ...offsetM(START, (kmh / 3.6) * s, 0), time: t0 + s * 1000 });
  return out;
}

describe('R8 speed lock', () => {
  it('walking (5 km/h) is fine', () => {
    const t = track(5, 20);
    expect(averageSpeedKmh(t, 20_000)).toBeCloseTo(4.5, 0);
    expect(tooFast(t, 20_000)).toBe(false);
  });

  it('a tram (25 km/h) locks mining', () => {
    const t = track(25, 20);
    expect(averageSpeedKmh(t, 20_000)).toBeGreaterThan(20);
    expect(tooFast(t, 20_000)).toBe(true);
  });

  it('is averaged over 10 s: a short sprint does not lock', () => {
    const t = [...track(0, 10), ...track(30, 1, 11_000)];
    expect(tooFast(t, 12_000)).toBe(false);
  });

  it('unlocks again 10 s after stopping', () => {
    const moving = track(30, 10);
    const stop = moving[moving.length - 1];
    const standing = [...moving, ...Array.from({ length: 11 }, (_, i) => ({ ...stop, time: 11_000 + i * 1000 }))];
    expect(tooFast(standing, 11_000)).toBe(true);
    expect(tooFast(standing, 21_000)).toBe(false);
  });

  it('GPS jitter while standing still does not count as speed', () => {
    const jitter = Array.from({ length: 11 }, (_, i) => ({ ...offsetM(START, i % 2 ? 6 : -6, i % 3 ? 4 : -4), time: i * 1000 }));
    expect(tooFast(jitter, 10_000)).toBe(false);
  });

  it('needs at least two samples', () => {
    expect(averageSpeedKmh([], 0)).toBe(0);
    expect(averageSpeedKmh([{ ...START, time: 0 }], 0)).toBe(0);
    expect(trimSamples(track(5, 30), 30_000)).toHaveLength(11);
  });
});
