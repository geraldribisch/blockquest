import { describe, expect, it } from 'vitest';
import {
  canPlaceAt, chestIsEmpty, MAX_STACK_HEIGHT, placeBlock, stationsNear, structures, takeTopBlock, topBlock, type Placed,
} from '../../src/game/building';
import { buildCellCenter, buildCellOf, cellKey } from '../../src/game/grid';
import { offsetM } from '../../src/game/geo';

const ME = { lat: 48.2262, lng: 16.3755 };
const cell = buildCellOf(ME);

describe('B1 placing', () => {
  it('only within 35 m of the figure', () => {
    expect(canPlaceAt({}, ME, offsetM(ME, 30, 0))).toBe(true);
    expect(canPlaceAt({}, ME, offsetM(ME, 40, 0))).toBe(false);
  });

  it('snaps to the 3 m grid and stacks', () => {
    let p: Placed = {};
    p = placeBlock(p, cell, 'dirt', 100, 'Augarten');
    p = placeBlock(p, buildCellOf(buildCellCenter(cell)), 'stone', 200);
    expect(p[cellKey(cell)]).toEqual({ blocks: ['dirt', 'stone'], placedAt: 100, label: 'Augarten' });
    expect(topBlock(p, cell)).toBe('stone');
  });

  it('stacks are limited and a chest stays on top', () => {
    let p: Placed = {};
    for (let i = 0; i < MAX_STACK_HEIGHT; i++) p = placeBlock(p, cell, 'dirt', 1);
    expect(canPlaceAt(p, ME, ME)).toBe(false);
    const q = placeBlock({}, cell, 'chest', 1);
    expect(canPlaceAt(q, ME, ME)).toBe(false);
  });
});

describe('B3 taking blocks back', () => {
  it('takes the top block, removes empty stacks', () => {
    let p = placeBlock(placeBlock({}, cell, 'dirt', 1), cell, 'glass', 2);
    let r = takeTopBlock(p, cell)!;
    expect(r.item).toBe('glass');
    p = r.placed;
    r = takeTopBlock(p, cell)!;
    expect(r.item).toBe('dirt');
    expect(r.placed).toEqual({});
    expect(takeTopBlock({}, cell)).toBeNull();
  });
});

describe('stations (C1 "Braucht")', () => {
  it('a placed workbench within 35 m counts, further away not', () => {
    const near = placeBlock({}, buildCellOf(offsetM(ME, 20, 0)), 'workbench', 1);
    expect(stationsNear(near, ME).has('workbench')).toBe(true);
    const far = placeBlock({}, buildCellOf(offsetM(ME, 60, 0)), 'furnace', 1);
    expect(stationsNear(far, ME).size).toBe(0);
  });
});

describe('B4 structures', () => {
  it('touching stacks form one structure, others are separate; newest first', () => {
    let p: Placed = {};
    p = placeBlock(p, cell, 'dirt', 100, 'Augarten');
    p = placeBlock(p, { x: cell.x + 1, y: cell.y + 1 }, 'stone', 300);
    p = placeBlock(p, { x: cell.x + 1, y: cell.y + 1 }, 'stone', 300);
    p = placeBlock(p, { x: cell.x + 10, y: cell.y }, 'glass', 500);
    const s = structures(p);
    expect(s).toHaveLength(2);
    expect(s[0].blocks).toBe(1);
    expect(s[0].createdAt).toBe(500);
    expect(s[1].blocks).toBe(3);
    expect(s[1].createdAt).toBe(100);
    expect(s[1].label).toBe('Augarten');
  });

  it('chestIsEmpty', () => {
    expect(chestIsEmpty(undefined)).toBe(true);
    expect(chestIsEmpty([null, null])).toBe(true);
    expect(chestIsEmpty([null, { id: 'dirt', count: 1 }])).toBe(false);
  });
});
