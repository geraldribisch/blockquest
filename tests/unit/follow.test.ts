import { describe, expect, it } from 'vitest';
import { MAP_ZOOM, RECENTER_DELAY_MS, shouldFollow, visibleWidthM } from '../../src/game/follow';

describe('K2 follow / recenter', () => {
  it('follows when the child never swiped', () => {
    expect(shouldFollow(1000, null)).toBe(true);
  });

  it('does not follow within 3 s after a swipe', () => {
    expect(shouldFollow(10_000 + RECENTER_DELAY_MS - 1, 10_000)).toBe(false);
  });

  it('follows again 3 s after a swipe', () => {
    expect(shouldFollow(10_000 + RECENTER_DELAY_MS, 10_000)).toBe(true);
  });

  it('fixed zoom shows roughly 150 m on a Pixel 7 in Vienna', () => {
    const w = visibleWidthM(MAP_ZOOM, 48.2, 412);
    expect(w).toBeGreaterThan(130);
    expect(w).toBeLessThan(180);
  });
});
