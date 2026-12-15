import { describe, expect, it } from 'vitest';
import { DEFAULT_POSITION, offsetM, type Fix } from '../../src/game/geo';
import { filterFix, initialGpsFilterState } from '../../src/game/gpsFilter';

const fix = (northM: number, time: number, accuracy = 10): Fix => ({
  ...offsetM(DEFAULT_POSITION, northM, 0),
  accuracy,
  time,
});

describe('K3 GPS filter', () => {
  it('starts in "searching" state', () => {
    expect(initialGpsFilterState.status).toBe('searching');
  });

  it('accepts the first accurate fix', () => {
    const r = filterFix(initialGpsFilterState, fix(0, 0));
    expect(r.verdict).toBe('accepted');
    expect(r.state.status).toBe('ok');
  });

  it('shows "searching" for accuracy worse than 40 m and keeps the old position', () => {
    const a = filterFix(initialGpsFilterState, fix(0, 0)).state;
    const r = filterFix(a, fix(5, 1000, 41));
    expect(r.verdict).toBe('inaccurate');
    expect(r.state.status).toBe('searching');
    expect(r.state.last).toEqual(a.last);
  });

  it('accepts accuracy of exactly 40 m', () => {
    expect(filterFix(initialGpsFilterState, fix(0, 0, 40)).verdict).toBe('accepted');
  });

  it('ignores a jump over 50 m within less than 3 s', () => {
    const a = filterFix(initialGpsFilterState, fix(0, 0)).state;
    const r = filterFix(a, fix(60, 2000));
    expect(r.verdict).toBe('jump');
    expect(r.state.last).toEqual(a.last);
  });

  it('accepts normal walking (about 1.5 m/s)', () => {
    let s = filterFix(initialGpsFilterState, fix(0, 0)).state;
    for (let t = 1; t <= 10; t++) {
      const r = filterFix(s, fix(t * 1.5, t * 1000));
      expect(r.verdict).toBe('accepted');
      s = r.state;
    }
  });

  it('accepts a large move once 3 s have passed (e.g. after a tunnel)', () => {
    const a = filterFix(initialGpsFilterState, fix(0, 0)).state;
    expect(filterFix(a, fix(60, 3000)).verdict).toBe('accepted');
  });

  it('recovers from "searching" when accuracy gets good again', () => {
    const a = filterFix(initialGpsFilterState, fix(0, 0)).state;
    const b = filterFix(a, fix(1, 1000, 80)).state;
    const c = filterFix(b, fix(2, 2000, 10));
    expect(c.verdict).toBe('accepted');
    expect(c.state.status).toBe('ok');
  });
});
