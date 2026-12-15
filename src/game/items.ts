import itemsConfig from '../config/items.json' with { type: 'json' };

/** Item catalogue (blocks, materials, tools) from src/config/items.json. */

export type ToolType = 'pickaxe' | 'axe' | 'shovel';
export type ToolTier = 'wood' | 'stone' | 'iron' | 'diamond';

export interface BlockDef {
  id: string;
  name: string;
  /** R5: taps needed by hand. */
  taps: number;
  /** C3: tool type that makes mining faster ('none' = no tool helps). */
  tool: ToolType | 'none';
  /** B1: can be built on the map. */
  placeable: boolean;
  kind: 'block';
}

export interface ToolDef {
  id: string;
  name: string;
  toolType: ToolType;
  tier: ToolTier;
  kind: 'tool';
}

export type ItemDef = BlockDef | ToolDef;
export type ItemId = string;

interface RawItem {
  name: string;
  taps?: number;
  tool?: string;
  placeable?: boolean;
  toolType?: string;
  tier?: string;
}

function build(): Record<ItemId, ItemDef> {
  const out: Record<ItemId, ItemDef> = {};
  for (const [id, raw] of Object.entries(itemsConfig.items as Record<string, RawItem>)) {
    if (raw.toolType) {
      out[id] = { id, name: raw.name, toolType: raw.toolType as ToolType, tier: raw.tier as ToolTier, kind: 'tool' };
    } else {
      out[id] = {
        id,
        name: raw.name,
        taps: raw.taps ?? 1,
        tool: (raw.tool ?? 'none') as ToolType | 'none',
        placeable: raw.placeable === true,
        kind: 'block',
      };
    }
  }
  return out;
}

export const ITEMS: Readonly<Record<ItemId, ItemDef>> = build();
export const TIER_FACTOR: Readonly<Record<ToolTier, number>> = itemsConfig.tiers;
export const TOOL_DURABILITY: number = itemsConfig.toolDurability;
export const STACK_SIZE: number = itemsConfig.stackSize;

export function isItem(id: unknown): id is ItemId {
  return typeof id === 'string' && Object.hasOwn(ITEMS, id);
}

export function itemName(id: ItemId): string {
  return ITEMS[id]?.name ?? id;
}

export function isTool(id: ItemId): boolean {
  return ITEMS[id]?.kind === 'tool';
}

export function isPlaceable(id: ItemId): boolean {
  const d = ITEMS[id];
  return d?.kind === 'block' && d.placeable;
}

/** I1: blocks stack to 64, tools do not stack. */
export function maxStack(id: ItemId): number {
  return isTool(id) ? 1 : STACK_SIZE;
}
