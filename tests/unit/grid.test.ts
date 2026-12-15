import { describe, expect, it } from 'vitest';
import { distanceM } from '../../src/game/geo';
import {
  areaBounds, areaOf, areasNear, buildCellCenter, buildCellOf, cellKey, parseCellKey,
  pointInResourceCell, resourceCellBounds, resourceCellOf, resourceCellsIn,
} from '../../src/game/grid';

const P = { lat: 48.2262, lng: 16.3755 };

describe('grids (R2, B1)', () => {
  it('resource cells are about 30 m wide and high', () => {
    const b = resourceCellBounds(resourceCellOf(P));
    expect(distanceM({ lat: b.south, lng: b.west }, { lat: b.north, lng: b.west })).toBeCloseTo(30, 0);
    const w = distanceM({ lat: b.south, lng: b.west }, { lat: b.south, lng: b.east });
    expect(w).toBeGreaterThan(29);
    expect(w).toBeLessThan(31);
  });

  it('the same place always gives the same cell', () => {
    expect(resourceCellOf(P)).toEqual(resourceCellOf({ ...P }));
    const c = resourceCellOf(P);
    expect(resourceCellOf(pointInResourceCell(c, 0.5, 0.5))).toEqual(c);
  });

  it('build cells are about 3 m and nest 10×10 into a resource cell', () => {
    const c = buildCellOf(P);
    const a = buildCellCenter(c);
    const b = buildCellCenter({ x: c.x + 1, y: c.y });
    expect(distanceM(a, b)).toBeGreaterThan(2.8);
    expect(distanceM(a, b)).toBeLessThan(3.2);
    expect(buildCellOf(a)).toEqual(c);
    const r = resourceCellOf(P);
    expect(Math.floor(c.x / 10)).toBe(r.x);
    expect(Math.floor(c.y / 10)).toBe(r.y);
  });

  it('cell keys round-trip, also for negative cells', () => {
    for (const c of [{ x: 1, y: 2 }, { x: -5, y: -7 }]) expect(parseCellKey(cellKey(c))).toEqual(c);
    expect(parseCellKey('x:1')).toBeNull();
  });

  it('areas are about 480 m and contain their cells', () => {
    const a = areaOf(P);
    const b = areaBounds(a);
    expect(distanceM({ lat: b.south, lng: b.west }, { lat: b.north, lng: b.west })).toBeCloseTo(480, -1);
    expect(P.lat).toBeGreaterThanOrEqual(b.south);
    expect(P.lat).toBeLessThan(b.north);
  });

  it('areasNear lists the own area first and adds neighbours only near edges', () => {
    const a = areaOf(P);
    const b = areaBounds(a);
    const centre = { lat: (b.south + b.north) / 2, lng: (b.west + b.east) / 2 };
    expect(areasNear(centre, 100)).toEqual([a]);
    const nearEdge = { lat: b.north - 0.0001, lng: centre.lng };
    const list = areasNear(nearEdge, 100);
    expect(list[0]).toEqual(a);
    expect(list).toContainEqual({ x: a.x, y: a.y + 1 });
  });

  it('resourceCellsIn covers a box', () => {
    const c = resourceCellOf(P);
    const b = resourceCellBounds(c);
    expect(resourceCellsIn(b).length).toBeGreaterThanOrEqual(1);
    expect(resourceCellsIn(b)).toContainEqual(c);
  });
});
