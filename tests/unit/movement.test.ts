import { describe, expect, it } from 'vitest';
import { DEFAULT_POSITION, distanceM } from '../../src/game/geo';
import { DPAD_STEP_M, step, virtualFix } from '../../src/game/movement';

describe('K5 test-mode movement', () => {
  it('each direction moves exactly one step', () => {
    for (const dir of ['up', 'down', 'left', 'right'] as const) {
      expect(distanceM(DEFAULT_POSITION, step(DEFAULT_POSITION, dir))).toBeCloseTo(DPAD_STEP_M, 1);
    }
  });

  it('directions point the right way', () => {
    expect(step(DEFAULT_POSITION, 'up').lat).toBeGreaterThan(DEFAULT_POSITION.lat);
    expect(step(DEFAULT_POSITION, 'down').lat).toBeLessThan(DEFAULT_POSITION.lat);
    expect(step(DEFAULT_POSITION, 'right').lng).toBeGreaterThan(DEFAULT_POSITION.lng);
    expect(step(DEFAULT_POSITION, 'left').lng).toBeLessThan(DEFAULT_POSITION.lng);
  });

  it('up then down returns to the start', () => {
    const back = step(step(DEFAULT_POSITION, 'up'), 'down');
    expect(distanceM(back, DEFAULT_POSITION)).toBeLessThan(0.01);
  });

  it('virtual fixes are always accurate', () => {
    expect(virtualFix(DEFAULT_POSITION, 5).accuracy).toBeLessThanOrEqual(40);
  });
});
