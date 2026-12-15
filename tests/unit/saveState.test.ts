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

  it('migrates a version-1 save (stage 1) without losing anything', () => {
    const v1 = { version: 1, createdAt: 7, updatedAt: 8, settings: { testMode: true }, player: { position: { lat: 48.2, lng: 16.3 } } };
    const s = migrate(v1, 99);
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.createdAt).toBe(7);
    expect(s.settings.testMode).toBe(true);
    expect(s.player.position).toEqual({ lat: 48.2, lng: 16.3 });
    expect(s.inventory).toHaveLength(36);
    expect(s.placed).toEqual({});
  });

  it('keeps inventory, discoveries, exhausted cells, buildings and chests', () => {
    const s = createSave(1);
    s.inventory[0] = { id: 'dirt', count: 5 };
    s.inventory[12] = { id: 'wood_pickaxe', count: 1, dur: 33 };
    s.selected = 4;
    s.discovered = ['dirt', 'log'];
    s.depleted = { '10:20': 1234 };
    s.placed = { '100:200': { blocks: ['dirt', 'chest'], placedAt: 5, label: 'Augarten' } };
    s.chests = { '100:200': Array.from({ length: 27 }, (_, i) => (i === 3 ? { id: 'sand', count: 9 } : null)) };
    expect(migrate(JSON.parse(JSON.stringify(s)), 2)).toEqual(s);
  });

  it('drops unknown items and broken keys from stored data', () => {
    const s = migrate(
      {
        version: 2,
        inventory: [{ id: 'unobtainium', count: 1 }],
        selected: 42,
        discovered: ['dirt', 'nope', 'dirt'],
        depleted: { bad: 1, '1:1': 'x', '2:2': 5 },
        placed: { '1:1': { blocks: ['stick', 'dirt'], placedAt: 3 }, '2:2': { blocks: ['apple'] }, x: { blocks: ['dirt'] } },
      },
      9,
    );
    expect(s.inventory.every((x) => x === null)).toBe(true);
    expect(s.selected).toBe(0);
    expect(s.discovered).toEqual(['dirt']);
    expect(s.depleted).toEqual({ '2:2': 5 });
    expect(s.placed).toEqual({ '1:1': { blocks: ['dirt'], placedAt: 3 } });
  });

  it('refuses saves from a newer app version so they are not overwritten', () => {
    expect(() => migrate({ version: SAVE_VERSION + 1 }, 5)).toThrow(SaveVersionError);
  });
});
