import { describe, expect, it } from 'vitest';
import { DEFAULT_POSITION, distanceM, offsetM } from '../../src/game/geo';

describe('geo', () => {
  it('distance between identical points is 0', () => {
    expect(distanceM(DEFAULT_POSITION, DEFAULT_POSITION)).toBe(0);
  });

  it('offsetM moves by the requested metres', () => {
    const north = offsetM(DEFAULT_POSITION, 100, 0);
    const east = offsetM(DEFAULT_POSITION, 0, 100);
    expect(distanceM(DEFAULT_POSITION, north)).toBeCloseTo(100, 0);
    expect(distanceM(DEFAULT_POSITION, east)).toBeCloseTo(100, 0);
    expect(north.lat).toBeGreaterThan(DEFAULT_POSITION.lat);
    expect(east.lng).toBeGreaterThan(DEFAULT_POSITION.lng);
  });

  it('known distance Stephansdom – Augarten is about 2.2 km', () => {
    const stephansdom = { lat: 48.2085, lng: 16.3731 };
    const d = distanceM(stephansdom, DEFAULT_POSITION);
    expect(d).toBeGreaterThan(1900);
    expect(d).toBeLessThan(2100);
  });
});
