import { describe, expect, it } from 'vitest';
import terrain from '../../src/config/terrain.json' with { type: 'json' };
import { ITEMS, isItem, isPlaceable, isTool, itemName, maxStack } from '../../src/game/items';

describe('item catalogue', () => {
  it('every resource in terrain.json is a known item', () => {
    for (const t of Object.values(terrain.terrain)) for (const id of Object.keys(t.resources)) expect(isItem(id), id).toBe(true);
    for (const id of Object.keys(terrain.rare)) expect(isItem(id)).toBe(true);
  });

  it('every terrain table adds up to 100 %', () => {
    for (const [k, t] of Object.entries(terrain.terrain))
      expect(Object.values(t.resources).reduce((a, b) => a + b, 0), k).toBe(100);
  });

  it('has German names, tools do not stack', () => {
    expect(itemName('log')).toBe('Holzstamm');
    expect(itemName('diamond_pickaxe')).toBe('Diamantspitzhacke');
    expect(isTool('wood_axe')).toBe(true);
    expect(maxStack('wood_axe')).toBe(1);
    expect(maxStack('dirt')).toBe(64);
    expect(isPlaceable('dirt')).toBe(true);
    expect(isPlaceable('stick')).toBe(false);
    expect(isPlaceable('wood_axe')).toBe(false);
    expect(Object.keys(ITEMS).length).toBe(36);
  });
});
