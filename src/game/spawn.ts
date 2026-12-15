import { mulberry32, hashString, type Rng } from './random';
import { cellKey, pointInResourceCell, type Cell } from './grid';
import type { LatLng } from './geo';
import { CELL_CHANCE, classify, nearRoad, RARE_TABLE, TERRAIN_TABLE, type GeoData, type TerrainKind } from './terrain';
import type { ItemId } from './items';

/** R6: a mined spot comes back after 30 minutes. */
export const RESPAWN_MS = 30 * 60 * 1000;

/** R3: candidate positions tried per cell before the cell stays empty. */
const POSITION_TRIES = 3;

export interface Resource {
  cell: Cell;
  key: string;
  pos: LatLng;
  item: ItemId;
  terrain: TerrainKind;
  /** R7: rare find (iron, coal, diamond from the 3 % roll). */
  rare: boolean;
}

/** R2: local calendar day as YYYY-MM-DD – resources are re-rolled every day. */
export function dayKey(time: number): string {
  const d = new Date(time);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Weighted pick from a percentage table (weights need not add up to 100). */
export function pickWeighted(table: Record<string, number>, r: number): string {
  const entries = Object.entries(table).filter(([, w]) => w > 0);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let x = r * total;
  for (const [id, w] of entries) {
    if (x < w) return id;
    x -= w;
  }
  return entries[entries.length - 1][0];
}

/** R7: about 3 % rare finds (diamond 0.5 %). Returns null if the roll is not rare. */
export function rollRare(r: number): ItemId | null {
  let x = r * 100;
  for (const [id, pct] of Object.entries(RARE_TABLE)) {
    if (x < pct) return id;
    x -= pct;
  }
  return null;
}

export function cellRng(cell: Cell, day: string): Rng {
  return mulberry32(hashString(`${day}|${cell.x}|${cell.y}`));
}

/**
 * R1–R3, R7: the resource of a cell on a given day.
 * - geo === null: area not loaded yet. Then nothing appears, unless `fallback` is set
 *   (map data could not be loaded) – fallback uses the "Alles andere" table.
 * - About 60 % of the cells carry a resource (terrain.json, cellChance), so the map is not crowded.
 * - The position inside the cell comes from cell + day (R2).
 * - Positions closer than 8 m to a road are skipped (R3); if all tries fail the cell stays empty.
 */
export function rollResource(cell: Cell, day: string, geo: GeoData | null, fallback = false): Resource | null {
  if (!geo && !fallback) return null;
  const rng = cellRng(cell, day);
  // Always draw the same number of values, so results do not depend on the road check.
  const candidates: LatLng[] = [];
  for (let i = 0; i < POSITION_TRIES; i++) candidates.push(pointInResourceCell(cell, 0.15 + 0.7 * rng(), 0.15 + 0.7 * rng()));
  const rareRoll = rng();
  const tableRoll = rng();
  const chanceRoll = rng();
  if (chanceRoll * 100 >= CELL_CHANCE) return null;

  const pos = geo ? candidates.find((c) => !nearRoad(geo, c)) : candidates[0];
  if (!pos) return null;
  const terrain: TerrainKind = geo ? classify(geo, pos) : 'other';
  const rare = rollRare(rareRoll);
  const item = rare ?? pickWeighted(TERRAIN_TABLE[terrain].resources, tableRoll);
  return { cell, key: cellKey(cell), pos, item, terrain, rare: rare !== null };
}

/** R6: true while a mined cell is still exhausted. */
export function isDepleted(depleted: Record<string, number>, key: string, now: number): boolean {
  const t = depleted[key];
  return typeof t === 'number' && now - t < RESPAWN_MS;
}

/** Drops expired exhaustion entries so the save does not grow forever. */
export function pruneDepleted(depleted: Record<string, number>, now: number): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, t] of Object.entries(depleted)) if (now - t < RESPAWN_MS) out[k] = t;
  return out;
}
