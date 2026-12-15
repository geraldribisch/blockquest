import { describe, expect, it } from 'vitest';
import { craft, RECIPES, recipeStatus, unlockedRecipes, validateRecipes, type Recipe } from '../../src/game/crafting';
import { addItem, countItem, emptyInventory, INVENTORY_SIZE, type Inventory } from '../../src/game/inventory';

const recipe = (id: string): Recipe => RECIPES.find((r) => r.id === id)!;
const none = new Set<'workbench' | 'furnace'>();

function inv(items: Record<string, number>): Inventory {
  let out = emptyInventory();
  for (const [id, n] of Object.entries(items)) ({ inv: out } = addItem(out, id, n));
  return out;
}

describe('recipe table', () => {
  it('contains all results of the Pflichtenheft and only known items', () => {
    expect(validateRecipes()).toEqual([]);
    expect(RECIPES.length).toBe(20);
    for (const id of ['planks', 'stick', 'workbench', 'wood_pickaxe', 'wood_axe', 'wood_shovel', 'stone_pickaxe', 'stone_axe',
      'stone_shovel', 'furnace', 'torch', 'glass', 'brick', 'stonebrick', 'iron_ingot', 'iron_pickaxe', 'diamond_pickaxe',
      'door', 'chest', 'bread']) expect(RECIPES.some((r) => r.result === id)).toBe(true);
  });
});

describe('C1 recipe status', () => {
  it('marks missing ingredients', () => {
    const s = recipeStatus(recipe('wood_pickaxe'), inv({ planks: 3, stick: 1 }), new Set(['workbench']));
    expect(s.ingredients).toEqual([
      { id: 'planks', need: 3, have: 3, ok: true },
      { id: 'stick', need: 2, have: 1, ok: false },
    ]);
    expect(s.craftable).toBe(false);
  });

  it('marks a missing workbench/furnace', () => {
    const s = recipeStatus(recipe('wood_pickaxe'), inv({ planks: 3, stick: 2 }), none);
    expect(s.stationOk).toBe(false);
    expect(s.craftable).toBe(false);
  });

  it('a workbench in the backpack counts as available', () => {
    const s = recipeStatus(recipe('wood_pickaxe'), inv({ planks: 3, stick: 2, workbench: 1 }), none);
    expect(s.craftable).toBe(true);
  });
});

describe('C2 crafting', () => {
  it('takes the ingredients and adds the result', () => {
    const out = craft(recipe('planks'), inv({ log: 2 }), none)!;
    expect(countItem(out, 'log')).toBe(1);
    expect(countItem(out, 'planks')).toBe(4);
  });

  it('returns null if not possible (nothing changes)', () => {
    expect(craft(recipe('planks'), inv({}), none)).toBeNull();
    expect(craft(recipe('glass'), inv({ sand: 1, coal: 1 }), none)).toBeNull();
    expect(craft(recipe('glass'), inv({ sand: 1, coal: 1 }), new Set(['furnace']))).not.toBeNull();
  });

  it('I3: does not craft if the result would not fit', () => {
    const full: Inventory = Array.from({ length: INVENTORY_SIZE }, () => ({ id: 'stone', count: 64 }));
    full[0] = { id: 'log', count: 1 };
    full[1] = { id: 'planks', count: 63 };
    // log slot frees up, 4 planks: 1 onto the stack, 3 into the freed slot -> fits
    expect(recipeStatus(recipe('planks'), full, none).craftable).toBe(true);
    full[0] = { id: 'log', count: 2 };
    full[1] = { id: 'stone', count: 64 };
    expect(recipeStatus(recipe('planks'), full, none).fits).toBe(false);
  });

  it('full path: log -> planks -> sticks -> workbench -> wooden pickaxe', () => {
    let i = inv({ log: 3 });
    for (let n = 0; n < 3; n++) i = craft(recipe('planks'), i, none)!;
    i = craft(recipe('stick'), i, none)!;
    i = craft(recipe('workbench'), i, none)!;
    i = craft(recipe('wood_pickaxe'), i, none)!;
    expect(countItem(i, 'wood_pickaxe')).toBe(1);
    expect(countItem(i, 'workbench')).toBe(1);
    expect(countItem(i, 'stick')).toBe(2);
    expect(countItem(i, 'planks')).toBe(12 - 2 - 4 - 3);
  });
});

describe('C4 unlocking', () => {
  it('a recipe appears once one ingredient was found', () => {
    expect(unlockedRecipes(new Set())).toEqual([]);
    const ids = unlockedRecipes(new Set(['log'])).map((r) => r.id);
    expect(ids).toEqual(['planks']);
    const withPlanks = unlockedRecipes(new Set(['log', 'planks'])).map((r) => r.id);
    expect(withPlanks).toContain('stick');
    expect(withPlanks).toContain('wood_pickaxe');
    expect(withPlanks).not.toContain('glass');
  });
});
