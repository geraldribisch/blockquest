import { describe, expect, it } from 'vitest';
import { DEFAULT_POSITION } from '../../src/game/geo';
import { createMonsterSpawner, MONSTERS_AVAILABLE, monstersActive } from '../../src/game/monsters';
import { createSave } from '../../src/game/saveState';

describe('E2 / M1 monster switch (prepared for version 2)', () => {
  it('monstersEnabled defaults to false', () => {
    expect(createSave(0).settings.monstersEnabled).toBe(false);
  });

  it('spawns nothing when monstersEnabled is false', () => {
    const spawner = createMonsterSpawner({ monstersEnabled: false });
    for (let h = 0; h < 24; h++) {
      expect(spawner.spawn({ position: DEFAULT_POSITION, time: h * 3_600_000 })).toEqual([]);
    }
    expect(monstersActive({ monstersEnabled: false })).toBe(false);
  });

  it('is not available in version 1, so even "true" spawns nothing', () => {
    expect(MONSTERS_AVAILABLE).toBe(false);
    expect(createMonsterSpawner({ monstersEnabled: true }).spawn({ position: DEFAULT_POSITION, time: 0 })).toEqual([]);
  });
});
