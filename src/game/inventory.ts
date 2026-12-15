import { isItem, isTool, maxStack, TOOL_DURABILITY, type ItemId } from './items';

/**
 * I1–I3: inventory as a fixed list of slots (pure functions, nothing is mutated).
 * Slots 0–8 are the hotbar (I2), slots 9–35 the backpack with 27 fields (I1).
 */
export const HOTBAR_SIZE = 9;
export const BACKPACK_SIZE = 27;
export const INVENTORY_SIZE = HOTBAR_SIZE + BACKPACK_SIZE;
export const CHEST_SIZE = 27;

export interface Slot {
  id: ItemId;
  count: number;
  /** Tools only: remaining uses (C3). */
  dur?: number;
}
export type Inventory = (Slot | null)[];

export const emptyInventory = (size = INVENTORY_SIZE): Inventory => Array.from({ length: size }, () => null);

const newSlot = (id: ItemId, count: number): Slot => (isTool(id) ? { id, count: 1, dur: TOOL_DURABILITY } : { id, count });

export function countItem(inv: Inventory, id: ItemId): number {
  return inv.reduce((n, s) => n + (s?.id === id ? s.count : 0), 0);
}

/** Order in which slots are filled: hotbar first (new finds are at hand), then the backpack. */
function fillOrder(size: number): number[] {
  return Array.from({ length: size }, (_, i) => i);
}

/**
 * Adds items. Returns the new inventory and how many did NOT fit (I3: the caller
 * must keep those, nothing is thrown away).
 */
export function addItem(inv: Inventory, id: ItemId, count: number): { inv: Inventory; rest: number } {
  const out = inv.map((s) => (s ? { ...s } : null));
  let rest = count;
  const max = maxStack(id);
  if (max > 1) {
    for (const i of fillOrder(out.length)) {
      const s = out[i];
      if (rest <= 0) break;
      if (s && s.id === id && s.count < max) {
        const n = Math.min(rest, max - s.count);
        s.count += n;
        rest -= n;
      }
    }
  }
  for (const i of fillOrder(out.length)) {
    if (rest <= 0) break;
    if (out[i] === null) {
      const n = Math.min(rest, max);
      out[i] = newSlot(id, n);
      rest -= n;
    }
  }
  return { inv: out, rest };
}

export function canAdd(inv: Inventory, id: ItemId, count: number): boolean {
  return addItem(inv, id, count).rest === 0;
}

/** I3: true if not even one more item of this kind fits. */
export function isFullFor(inv: Inventory, id: ItemId): boolean {
  return !canAdd(inv, id, 1);
}

/** Removes `count` items (from the backpack end first, so the hotbar stays filled). Returns null if not enough. */
export function removeItem(inv: Inventory, id: ItemId, count: number): Inventory | null {
  if (countItem(inv, id) < count) return null;
  const out = inv.map((s) => (s ? { ...s } : null));
  let rest = count;
  for (let i = out.length - 1; i >= 0 && rest > 0; i--) {
    const s = out[i];
    if (s?.id !== id) continue;
    const n = Math.min(rest, s.count);
    s.count -= n;
    rest -= n;
    if (s.count === 0) out[i] = null;
  }
  return out;
}

/** Moves a slot onto another: merge equal stacks (up to 64), otherwise swap. */
export function moveSlot(inv: Inventory, from: number, to: number): Inventory {
  if (from === to || !inv[from]) return inv;
  const out = inv.map((s) => (s ? { ...s } : null));
  const a = out[from]!;
  const b = out[to];
  if (b && b.id === a.id && maxStack(a.id) > 1) {
    const n = Math.min(a.count, maxStack(a.id) - b.count);
    b.count += n;
    a.count -= n;
    if (a.count === 0) out[from] = null;
    return out;
  }
  out[to] = a;
  out[from] = b;
  return out;
}

/** Moves a whole slot between two inventories (backpack <-> chest). Whatever does not fit stays. */
export function transfer(src: Inventory, index: number, dst: Inventory): { src: Inventory; dst: Inventory } {
  const s = src[index];
  if (!s) return { src, dst };
  let dstOut: Inventory;
  let rest: number;
  if (isTool(s.id)) {
    const free = dst.indexOf(null);
    if (free < 0) return { src, dst };
    dstOut = dst.map((x) => (x ? { ...x } : null));
    dstOut[free] = { ...s };
    rest = 0;
  } else {
    ({ inv: dstOut, rest } = addItem(dst, s.id, s.count));
  }
  const srcOut = src.map((x) => (x ? { ...x } : null));
  srcOut[index] = rest > 0 ? { ...s, count: rest } : null;
  return { src: srcOut, dst: dstOut };
}

/** C3: uses a tool once. At 0 remaining uses the tool is used up. */
export function wearTool(inv: Inventory, index: number): { inv: Inventory; broke: boolean } {
  const s = inv[index];
  if (!s || !isTool(s.id)) return { inv, broke: false };
  const out = inv.map((x) => (x ? { ...x } : null));
  const dur = (s.dur ?? TOOL_DURABILITY) - 1;
  if (dur <= 0) {
    out[index] = null;
    return { inv: out, broke: true };
  }
  out[index] = { ...s, dur };
  return { inv: out, broke: false };
}

/** Repairs whatever was stored (unknown items, bad counts) – used by the save migration. */
export function sanitizeInventory(raw: unknown, size: number): Inventory {
  const out = emptyInventory(size);
  if (!Array.isArray(raw)) return out;
  for (let i = 0; i < size && i < raw.length; i++) {
    const s = raw[i] as Partial<Slot> | null;
    if (!s || !isItem(s.id)) continue;
    const count = Math.floor(Number(s.count));
    if (!(count > 0)) continue;
    const slot: Slot = { id: s.id, count: Math.min(count, maxStack(s.id)) };
    if (isTool(s.id)) slot.dur = Math.max(1, Math.min(TOOL_DURABILITY, Math.floor(Number(s.dur ?? TOOL_DURABILITY)) || TOOL_DURABILITY));
    out[i] = slot;
  }
  return out;
}
