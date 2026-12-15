import { describe, expect, it } from 'vitest';
import { DEFAULT_POSITION } from '../../src/game/geo';
import { createSave, migrate, SAVE_VERSION, SaveVersionError } from '../../src/game/saveState';

describe('N5 save state', () => {
  it('new saves carry the current version number', () => {
    const s = createSave(1000);
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.createdAt).toBe(1000);
    expect(s.player.position).toEqual(DEFAULT_POSITION);
  });

  it('a save survives a JSON round trip unchanged', () => {
    const s = createSave(1000);
    s.settings.testMode = true;
    s.player.position = { lat: 48.2, lng: 16.37 };
    expect(migrate(JSON.parse(JSON.stringify(s)), 2000)).toEqual(s);
  });

  it('garbage falls back to defaults instead of crashing', () => {
    for (const raw of [null, undefined, 42, 'x', [], { settings: 'nope', player: { position: { lat: 'a' } } }]) {
      const s = migrate(raw, 5);
      expect(s.version).toBe(SAVE_VERSION);
      expect(s.settings.monstersEnabled).toBe(false);
      expect(s.player.position).toEqual(DEFAULT_POSITION);
    }
  });

  it('fills in missing settings from defaults (older save without fields)', () => {
    const s = migrate({ version: 1, settings: { testMode: true } }, 5);
    expect(s.settings).toEqual({ monstersEnabled: false, testMode: true, sound: true, speech: true });
  });

  it('rejects out-of-range positions', () => {
    const s = migrate({ version: 1, player: { position: { lat: 123, lng: 16 } } }, 5);
    expect(s.player.position).toEqual(DEFAULT_POSITION);
  });

  it('refuses saves from a newer app version so they are not overwritten', () => {
    expect(() => migrate({ version: SAVE_VERSION + 1 }, 5)).toThrow(SaveVersionError);
  });
});
