import { ITEMS, TIER_FACTOR, type ItemId, type ToolDef } from './items';
import type { Inventory } from './inventory';

/**
 * R5/C3: number of taps needed to mine a block.
 * By hand: `taps` from items.json (dirt 3, stone 8). With a matching tool the taps
 * are multiplied by the tool tier factor and rounded up (stone + wooden pickaxe = 3).
 */
export function tapsNeeded(item: ItemId, toolId: ItemId | null): number {
  const def = ITEMS[item];
  if (!def || def.kind !== 'block') return 1;
  const tool = toolId ? ITEMS[toolId] : undefined;
  if (tool?.kind === 'tool' && tool.toolType === def.tool) return Math.max(1, Math.ceil(def.taps * TIER_FACTOR[tool.tier]));
  return def.taps;
}

/**
 * C3: the best matching tool in the inventory is used automatically
 * (a 6-year-old does not have to pick the right tool first). Returns the slot index or null.
 */
export function bestToolSlot(inv: Inventory, item: ItemId): number | null {
  const def = ITEMS[item];
  if (!def || def.kind !== 'block' || def.tool === 'none') return null;
  let best: { i: number; f: number } | null = null;
  inv.forEach((s, i) => {
    const t = s ? ITEMS[s.id] : undefined;
    if (t?.kind !== 'tool' || (t as ToolDef).toolType !== def.tool) return;
    const f = TIER_FACTOR[(t as ToolDef).tier];
    if (!best || f < best.f) best = { i, f };
  });
  return best === null ? null : (best as { i: number }).i;
}

/** Crack stage (0 = none … 5 = almost broken) for the mining mini game. */
export function crackStage(tapsDone: number, tapsTotal: number, stages = 5): number {
  if (tapsDone <= 0) return 0;
  return Math.min(stages, Math.ceil((tapsDone / tapsTotal) * stages));
}
