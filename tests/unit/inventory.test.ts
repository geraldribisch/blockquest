import { describe, expect, it } from 'vitest';
import {
  addItem, BACKPACK_SIZE, canAdd, countItem, emptyInventory, HOTBAR_SIZE, INVENTORY_SIZE, isFullFor, moveSlot,
  removeItem, sanitizeInventory, transfer, wearTool, type Inventory,
} from '../../src/game/inventory';
import { TOOL_DURABILITY } from '../../src/game/items';

describe('I1/I2 inventory', () => {
  it('has a 9-slot hotbar and a 27-slot backpack', () => {
    expect(HOTBAR_SIZE).toBe(9);
    expect(BACKPACK_SIZE).toBe(27);
    expect(emptyInventory()).toHaveLength(INVENTORY_SIZE);
  });

  it('stacks up to 64, then opens a new slot', () => {
    let inv = emptyInventory();
    ({ inv } = addItem(inv, 'dirt', 60));
    ({ inv } = addItem(inv, 'dirt', 10));
    expect(inv[0]).toEqual({ id: 'dirt', count: 64 });
    expect(inv[1]).toEqual({ id: 'dirt', count: 6 });
    expect(countItem(inv, 'dirt')).toBe(70);
  });

  it('new finds go to the hotbar first', () => {
    const { inv } = addItem(emptyInventory(), 'stone', 1);
    expect(inv[0]?.id).toBe('stone');
  });

  it('tools do not stack and start with 60 uses', () => {
    const { inv } = addItem(emptyInventory(), 'wood_pickaxe', 2);
    expect(inv[0]).toEqual({ id: 'wood_pickaxe', count: 1, dur: TOOL_DURABILITY });
    expect(inv[1]).toEqual({ id: 'wood_pickaxe', count: 1, dur: TOOL_DURABILITY });
  });

  it('does not change the input (pure)', () => {
    const inv = emptyInventory();
    addItem(inv, 'dirt', 3);
    expect(inv.every((s) => s === null)).toBe(true);
  });

  it('removes items from the backpack end first', () => {
    let { inv } = addItem(emptyInventory(), 'planks', 64 + 10);
    inv = removeItem(inv, 'planks', 12)!;
    expect(countItem(inv, 'planks')).toBe(62);
    expect(inv[0]?.count).toBe(62);
    expect(removeItem(inv, 'planks', 100)).toBeNull();
  });

  it('moving merges equal stacks, otherwise swaps', () => {
    let inv: Inventory = emptyInventory();
    inv[0] = { id: 'dirt', count: 60 };
    inv[1] = { id: 'dirt', count: 10 };
    inv[2] = { id: 'sand', count: 3 };
    inv = moveSlot(inv, 1, 0);
    expect(inv[0]).toEqual({ id: 'dirt', count: 64 });
    expect(inv[1]).toEqual({ id: 'dirt', count: 6 });
    inv = moveSlot(inv, 2, 0);
    expect(inv[0]).toEqual({ id: 'sand', count: 3 });
    expect(inv[2]).toEqual({ id: 'dirt', count: 64 });
    inv = moveSlot(inv, 2, 20);
    expect(inv[20]?.id).toBe('dirt');
    expect(inv[2]).toBeNull();
  });
});

describe('I3 full backpack', () => {
  const full = (): Inventory => Array.from({ length: INVENTORY_SIZE }, () => ({ id: 'stone', count: 64 }));

  it('reports what did not fit instead of dropping it', () => {
    const { inv, rest } = addItem(full(), 'dirt', 1);
    expect(rest).toBe(1);
    expect(countItem(inv, 'dirt')).toBe(0);
    expect(isFullFor(full(), 'dirt')).toBe(true);
    expect(canAdd(full(), 'dirt', 1)).toBe(false);
  });

  it('a full backpack still takes items that fit onto a stack', () => {
    const inv = full();
    inv[5] = { id: 'dirt', count: 63 };
    expect(canAdd(inv, 'dirt', 1)).toBe(true);
    expect(canAdd(inv, 'dirt', 2)).toBe(false);
  });
});

describe('chest transfer', () => {
  it('moves a whole stack and keeps what does not fit', () => {
    const src = emptyInventory(3);
    src[0] = { id: 'dirt', count: 40 };
    const dst: Inventory = [{ id: 'dirt', count: 50 }, { id: 'sand', count: 1 }];
    const r = transfer(src, 0, dst);
    expect(r.dst[0]).toEqual({ id: 'dirt', count: 64 });
    expect(r.src[0]).toEqual({ id: 'dirt', count: 26 });
  });

  it('moves tools with their durability', () => {
    const src: Inventory = [{ id: 'wood_axe', count: 1, dur: 12 }];
    const r = transfer(src, 0, emptyInventory(2));
    expect(r.dst[0]).toEqual({ id: 'wood_axe', count: 1, dur: 12 });
    expect(r.src[0]).toBeNull();
    const blocked = transfer(src, 0, [{ id: 'dirt', count: 1 }]);
    expect(blocked.src[0]).toEqual(src[0]);
  });
});

describe('C3 tool wear', () => {
  it('a tool lasts 60 uses', () => {
    let { inv } = addItem(emptyInventory(), 'stone_axe', 1);
    let broke = false;
    let uses = 0;
    while (!broke) {
      ({ inv, broke } = wearTool(inv, 0));
      uses++;
    }
    expect(uses).toBe(60);
    expect(inv[0]).toBeNull();
  });

  it('wearing a non-tool does nothing', () => {
    const { inv } = addItem(emptyInventory(), 'dirt', 1);
    expect(wearTool(inv, 0).inv).toBe(inv);
  });
});

describe('sanitizeInventory', () => {
  it('repairs bad stored data', () => {
    const inv = sanitizeInventory([{ id: 'dirt', count: 99 }, { id: 'nope', count: 1 }, { id: 'stone', count: -1 }, { id: 'wood_axe', count: 5, dur: 999 }], 5);
    expect(inv).toEqual([{ id: 'dirt', count: 64 }, null, null, { id: 'wood_axe', count: 1, dur: 60 }, null]);
    expect(sanitizeInventory('x', 2)).toEqual([null, null]);
  });
});
