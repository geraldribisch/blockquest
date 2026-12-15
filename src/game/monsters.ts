import type { LatLng } from './geo';
import type { Settings } from './saveState';

/**
 * Monster support is prepared for version 2 only (E2, M1).
 * In version 1 the feature is not available, so nothing is ever spawned.
 */
export const MONSTERS_AVAILABLE = false;

export interface Monster {
  id: string;
  kind: string;
  position: LatLng;
}

export interface SpawnContext {
  position: LatLng;
  time: number;
}

/** Produces monsters around the player. Implemented in version 2. */
export interface MonsterSpawner {
  spawn(ctx: SpawnContext): Monster[];
}

/** Spawner that never creates anything. */
export const noMonsters: MonsterSpawner = { spawn: () => [] };

/** True only if the feature exists AND the parent switched it on. */
export function monstersActive(settings: Pick<Settings, 'monstersEnabled'>): boolean {
  return MONSTERS_AVAILABLE && settings.monstersEnabled === true;
}

/** Returns the spawner for the given settings. With monsters off it never spawns anything (M1). */
export function createMonsterSpawner(settings: Pick<Settings, 'monstersEnabled'>): MonsterSpawner {
  if (!monstersActive(settings)) return noMonsters;
  // Version 2 plugs the real spawner in here.
  return noMonsters;
}
