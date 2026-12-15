import { describe, expect, it } from 'vitest';
import { addItem, emptyInventory } from '../../src/game/inventory';
import { bestToolSlot, crackStage, tapsNeeded } from '../../src/game/mining';

describe('R5 mining taps', () => {
  it('dirt 3 taps, stone 8 by hand and 3 with a pickaxe (Pflichtenheft)', () => {
    expect(tapsNeeded('dirt', null)).toBe(3);
    expect(tapsNeeded('stone', null)).toBe(8);
    expect(tapsNeeded('stone', 'wood_pickaxe')).toBe(3);
  });

  it('better tools need fewer taps, never less than 1', () => {
    expect(tapsNeeded('stone', 'stone_pickaxe')).toBeLessThanOrEqual(3);
    expect(tapsNeeded('stone', 'iron_pickaxe')).toBeLessThanOrEqual(2);
    expect(tapsNeeded('diamond', 'diamond_pickaxe')).toBeGreaterThanOrEqual(1);
    expect(tapsNeeded('sapling', 'wood_axe')).toBe(1);
  });

  it('the wrong tool does not help (C3)', () => {
    expect(tapsNeeded('stone', 'wood_axe')).toBe(8);
    expect(tapsNeeded('log', 'wood_axe')).toBeLessThan(tapsNeeded('log', null));
    expect(tapsNeeded('dirt', 'wood_shovel')).toBeLessThan(tapsNeeded('dirt', null));
  });

  it('crack stages grow with the taps', () => {
    expect(crackStage(0, 8)).toBe(0);
    expect(crackStage(1, 8)).toBe(1);
    expect(crackStage(8, 8)).toBe(5);
    expect(crackStage(4, 8)).toBe(3);
  });
});

describe('C3 automatic tool choice', () => {
  it('picks the best matching tool from the inventory', () => {
    let { inv } = addItem(emptyInventory(), 'wood_axe', 1);
    ({ inv } = addItem(inv, 'wood_pickaxe', 1));
    ({ inv } = addItem(inv, 'stone_pickaxe', 1));
    expect(bestToolSlot(inv, 'stone')).toBe(2);
    expect(bestToolSlot(inv, 'log')).toBe(0);
    expect(bestToolSlot(inv, 'dirt')).toBeNull();
    expect(bestToolSlot(inv, 'apple')).toBeNull();
  });
});
