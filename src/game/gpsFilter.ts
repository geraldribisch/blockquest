import { distanceM, type Fix } from './geo';

/** K3: thresholds for filtering unreliable GPS fixes. */
export const GPS_RULES = {
  /** Jumps larger than this ... */
  maxJumpM: 50,
  /** ... within less than this time are ignored. */
  jumpWindowMs: 3000,
  /** Fixes with a worse accuracy than this count as "searching". */
  maxAccuracyM: 40,
} as const;

export type GpsStatus = 'searching' | 'ok';

export interface GpsFilterState {
  /** Last accepted fix, or null before the first good fix. */
  last: Fix | null;
  status: GpsStatus;
}

export type FixVerdict = 'accepted' | 'inaccurate' | 'jump';

export interface FilterResult {
  state: GpsFilterState;
  verdict: FixVerdict;
}

export const initialGpsFilterState: GpsFilterState = { last: null, status: 'searching' };

/**
 * K3: decides whether a new fix is used.
 * - accuracy worse than 40 m  -> ignored, status "searching"
 * - jump over 50 m in under 3 s since the last accepted fix -> ignored
 */
export function filterFix(state: GpsFilterState, fix: Fix): FilterResult {
  if (!(fix.accuracy <= GPS_RULES.maxAccuracyM)) {
    return { state: { ...state, status: 'searching' }, verdict: 'inaccurate' };
  }
  const last = state.last;
  if (last) {
    const dt = fix.time - last.time;
    if (dt < GPS_RULES.jumpWindowMs && distanceM(last, fix) > GPS_RULES.maxJumpM) {
      return { state, verdict: 'jump' };
    }
  }
  return { state: { last: fix, status: 'ok' }, verdict: 'accepted' };
}
