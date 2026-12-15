import { DEFAULT_POSITION, type LatLng } from './geo';

/** N5: version of the save format. Increase and add a migration step on every format change. */
export const SAVE_VERSION = 1;

export interface Settings {
  /** E2: prepared for version 2, always false in version 1. */
  monstersEnabled: boolean;
  /** K5: d-pad instead of GPS. */
  testMode: boolean;
  /** E3 (stage 4). */
  sound: boolean;
  /** E3 (stage 4). */
  speech: boolean;
}

export interface SaveState {
  version: number;
  createdAt: number;
  updatedAt: number;
  settings: Settings;
  player: {
    /** Last known position (GPS or test mode). */
    position: LatLng;
  };
}

export function defaultSettings(): Settings {
  return { monstersEnabled: false, testMode: false, sound: true, speech: true };
}

export function createSave(now: number): SaveState {
  return {
    version: SAVE_VERSION,
    createdAt: now,
    updatedAt: now,
    settings: defaultSettings(),
    player: { position: { ...DEFAULT_POSITION } },
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
const num = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

function validPosition(v: unknown): LatLng | null {
  if (!isObj(v)) return null;
  const lat = v.lat;
  const lng = v.lng;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return null;
  return { lat, lng };
}

export class SaveVersionError extends Error {}

/**
 * Turns whatever was stored (older version, missing fields, garbage) into a valid current save.
 * Never throws for missing/invalid data – it falls back to defaults so nothing breaks (U3).
 * Throws SaveVersionError for saves from a NEWER app version, so they are not overwritten.
 */
export function migrate(raw: unknown, now: number): SaveState {
  const base = createSave(now);
  if (!isObj(raw)) return base;
  const version = num(raw.version, 0);
  if (version > SAVE_VERSION) throw new SaveVersionError(`Save version ${version} is newer than ${SAVE_VERSION}`);

  // Version 0 -> 1: no earlier format exists; unknown data is read field by field below.
  const s = isObj(raw.settings) ? raw.settings : {};
  const player = isObj(raw.player) ? raw.player : {};
  const d = defaultSettings();
  return {
    version: SAVE_VERSION,
    createdAt: num(raw.createdAt, now),
    updatedAt: num(raw.updatedAt, now),
    settings: {
      monstersEnabled: bool(s.monstersEnabled, d.monstersEnabled),
      testMode: bool(s.testMode, d.testMode),
      sound: bool(s.sound, d.sound),
      speech: bool(s.speech, d.speech),
    },
    player: { position: validPosition(player.position) ?? base.player.position },
  };
}
