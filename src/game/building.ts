import { buildCellCenter, buildCellOf, cellKey, parseCellKey, type Cell } from './grid';
import { distanceM, type LatLng } from './geo';
import type { Inventory } from './inventory';
import type { ItemId } from './items';
import type { Station } from './crafting';

/** B1–B4: building on the map (pure). */

/** B1 and R4: reach for building, mining and stations. */
export const REACH_M = 35;
export const MAX_STACK_HEIGHT = 64;

export interface PlacedStack {
  /** Blocks from bottom to top. */
  blocks: ItemId[];
  /** Time the first block was placed. */
  placedAt: number;
  /** Place name at the time of building (B4), if known. */
  label?: string;
}

export type Placed = Record<string, PlacedStack>;

export function inReach(player: LatLng, p: LatLng, reachM = REACH_M): boolean {
  return distanceM(player, p) <= reachM;
}

/** B1: can a block be built at p? Within 35 m of the figure; stacks up to 64. */
export function canPlaceAt(placed: Placed, player: LatLng, p: LatLng): boolean {
  const cell = buildCellOf(p);
  if (!inReach(player, buildCellCenter(cell))) return false;
  const s = placed[cellKey(cell)];
  if (s && s.blocks.length >= MAX_STACK_HEIGHT) return false;
  if (s && s.blocks[s.blocks.length - 1] === 'chest') return false; // a chest must stay on top to be opened
  return true;
}

/** B1/B2: places a block (on top of an existing stack). Returns a new map. */
export function placeBlock(placed: Placed, cell: Cell, item: ItemId, now: number, label?: string): Placed {
  const key = cellKey(cell);
  const old = placed[key];
  const stack: PlacedStack = old
    ? { ...old, blocks: [...old.blocks, item] }
    : { blocks: [item], placedAt: now, ...(label ? { label } : {}) };
  return { ...placed, [key]: stack };
}

/** B3: takes the top block of a stack back. Returns null if there is none. */
export function takeTopBlock(placed: Placed, cell: Cell): { placed: Placed; item: ItemId } | null {
  const key = cellKey(cell);
  const old = placed[key];
  if (!old || old.blocks.length === 0) return null;
  const blocks = old.blocks.slice(0, -1);
  const out = { ...placed };
  if (blocks.length) out[key] = { ...old, blocks };
  else delete out[key];
  return { placed: out, item: old.blocks[old.blocks.length - 1] };
}

export function topBlock(placed: Placed, cell: Cell): ItemId | null {
  const s = placed[cellKey(cell)];
  return s?.blocks[s.blocks.length - 1] ?? null;
}

/** C1: stations within reach – workbench/furnace anywhere in a stack within 35 m. */
export function stationsNear(placed: Placed, player: LatLng, reachM = REACH_M): Set<Station> {
  const out = new Set<Station>();
  for (const [key, s] of Object.entries(placed)) {
    const has = (st: Station) => s.blocks.includes(st);
    if (!has('workbench') && !has('furnace')) continue;
    const c = parseCellKey(key);
    if (!c || !inReach(player, buildCellCenter(c), reachM)) continue;
    if (has('workbench')) out.add('workbench');
    if (has('furnace')) out.add('furnace');
  }
  return out;
}

export interface Structure {
  id: string;
  cells: Cell[];
  blocks: number;
  /** Earliest placement (B4 "Datum"). */
  createdAt: number;
  center: LatLng;
  label?: string;
}

/**
 * B4: groups placed stacks into structures: stacks that touch (also diagonally) belong together.
 * Sorted newest first.
 */
export function structures(placed: Placed): Structure[] {
  const keys = Object.keys(placed);
  const seen = new Set<string>();
  const out: Structure[] = [];
  for (const start of keys) {
    if (seen.has(start)) continue;
    const group: string[] = [];
    const queue = [start];
    seen.add(start);
    while (queue.length) {
      const k = queue.pop()!;
      group.push(k);
      const c = parseCellKey(k);
      if (!c) continue;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nk = cellKey({ x: c.x + dx, y: c.y + dy });
          if (!seen.has(nk) && placed[nk]) {
            seen.add(nk);
            queue.push(nk);
          }
        }
    }
    const cells = group.map((k) => parseCellKey(k)).filter((c): c is Cell => c !== null);
    const centers = cells.map(buildCellCenter);
    const stacks = group.map((k) => placed[k]);
    const first = stacks.reduce((a, b) => (b.placedAt < a.placedAt ? b : a));
    const label = first.label ?? stacks.find((s) => s.label)?.label;
    out.push({
      id: group.slice().sort()[0],
      cells,
      blocks: stacks.reduce((n, s) => n + s.blocks.length, 0),
      createdAt: first.placedAt,
      center: {
        lat: centers.reduce((s, p) => s + p.lat, 0) / centers.length,
        lng: centers.reduce((s, p) => s + p.lng, 0) / centers.length,
      },
      ...(label ? { label } : {}),
    });
  }
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

/** Chest contents are stored per build cell; removing a chest needs its content moved first (nothing is lost). */
export function chestIsEmpty(chest: Inventory | undefined): boolean {
  return !chest || chest.every((s) => s === null);
}
