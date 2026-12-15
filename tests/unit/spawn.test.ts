import { describe, expect, it } from 'vitest';
import fixture from '../fixtures/augarten.json' with { type: 'json' };
import { resourceCellOf, resourceCellsIn, type Cell } from '../../src/game/grid';
import {
  dayKey, isDepleted, pickWeighted, pruneDepleted, RESPAWN_MS, rollRare, rollResource,
} from '../../src/game/spawn';
import { nearRoad, parseOverpass } from '../../src/game/terrain';
import { distanceM } from '../../src/game/geo';

const geo = parseOverpass(fixture);
const DAY = '2026-12-15';

function cellsAround(lat: number, lng: number, halfDeg = 0.0012): Cell[] {
  return resourceCellsIn({ south: lat - halfDeg, west: lng - halfDeg, north: lat + halfDeg, east: lng + halfDeg });
}

function share(items: string[], wanted: string[]): number {
  return items.filter((i) => wanted.includes(i)).length / items.length;
}

describe('R2 grid and date', () => {
  it('same place and day -> same resource; next day -> newly distributed', () => {
    const cells = cellsAround(48.2262, 16.3755);
    const a = cells.map((c) => rollResource(c, DAY, geo));
    const b = cells.map((c) => rollResource(c, DAY, geo));
    expect(b).toEqual(a);
    const next = cells.map((c) => rollResource(c, '2026-12-16', geo));
    const changed = next.filter((r, i) => JSON.stringify(r) !== JSON.stringify(a[i])).length;
    expect(changed).toBeGreaterThan(cells.length * 0.8);
  });

  it('the resource lies inside its own cell', () => {
    for (const c of cellsAround(48.2262, 16.3755)) {
      const r = rollResource(c, DAY, geo);
      if (r) expect(resourceCellOf(r.pos)).toEqual(c);
    }
  });

  it('dayKey uses the local calendar day', () => {
    expect(dayKey(new Date(2026, 11, 15, 23, 59).getTime())).toBe('2026-12-15');
    expect(dayKey(new Date(2026, 11, 16, 0, 1).getTime())).toBe('2026-12-16');
  });

  it('nothing appears before the area is loaded, except in fallback mode (map data failed)', () => {
    const c = resourceCellOf({ lat: 48.2262, lng: 16.3755 });
    expect(rollResource(c, DAY, null)).toBeNull();
    expect(rollResource(c, DAY, null, true)?.terrain).toBe('other');
  });
});

describe('R1 terrain decides the resource', () => {
  const days = ['2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'];
  const collect = (cells: Cell[], terrain: string) =>
    days.flatMap((d) => cells.map((c) => rollResource(c, d, geo))).filter((r) => r && r.terrain === terrain && !r.rare).map((r) => r!.item);

  it('in the park mostly dirt, grass, leaves, logs', () => {
    const items = collect(cellsAround(48.2255, 16.3770, 0.0015), 'park');
    expect(items.length).toBeGreaterThan(30);
    expect(share(items, ['dirt', 'grass', 'leaves', 'log'])).toBe(1);
    expect(share(items, ['dirt'])).toBeGreaterThan(0.3);
  });

  it('at buildings mostly stone', () => {
    const items = collect(cellsAround(48.2260, 16.3672, 0.003), 'building');
    expect(items.length).toBeGreaterThan(20);
    expect(share(items, ['stone', 'cobblestone'])).toBeGreaterThan(0.7);
  });

  it('pickWeighted follows the percentages', () => {
    const t = { a: 45, b: 25, c: 15, d: 15 };
    const counts: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 };
    for (let i = 0; i < 1000; i++) counts[pickWeighted(t, i / 1000)]++;
    expect(counts).toEqual({ a: 450, b: 250, c: 150, d: 150 });
  });
});

describe('R3 no resources on roads', () => {
  it('no resource is closer than 8 m to a car road (many days, whole fixture)', () => {
    const cells = cellsAround(48.2260, 16.3735, 0.006);
    let count = 0;
    for (let d = 1; d <= 10; d++) {
      for (const c of cells) {
        const r = rollResource(c, `2026-12-${String(d).padStart(2, '0')}`, geo);
        if (!r) continue;
        count++;
        expect(nearRoad(geo, r.pos)).toBe(false);
      }
    }
    expect(count).toBeGreaterThan(1000);
  });

  it('cells right on a road stay empty or move their block away from it', () => {
    const road = { lat: 48.2250, lng: 16.3680 };
    const r = rollResource(resourceCellOf(road), DAY, geo);
    if (r) expect(distanceM(r.pos, road)).toBeGreaterThan(8);
  });
});

describe('R7 rare finds', () => {
  it('about 3 % rare, diamond 0.5 %', () => {
    const n = 100_000;
    let rare = 0;
    let diamond = 0;
    for (let i = 0; i < n; i++) {
      const r = rollRare(i / n);
      if (r) rare++;
      if (r === 'diamond') diamond++;
    }
    expect(rare / n).toBeCloseTo(0.03, 3);
    expect(diamond / n).toBeCloseTo(0.005, 3);
  });

  it('rare finds happen in real cells and are marked', () => {
    const cells = cellsAround(48.2260, 16.3735, 0.006);
    const all = [1, 2, 3, 4, 5, 6].flatMap((d) => cells.map((c) => rollResource(c, `2026-11-0${d}`, geo))).filter(Boolean);
    const rare = all.filter((r) => r!.rare);
    expect(rare.length / all.length).toBeGreaterThan(0.015);
    expect(rare.length / all.length).toBeLessThan(0.05);
    for (const r of rare) expect(['iron', 'coal', 'diamond']).toContain(r!.item);
  });
});

describe('R6 exhaustion', () => {
  it('a mined spot is empty for 30 minutes', () => {
    const t = 1_000_000;
    const d = { '1:2': t };
    expect(isDepleted(d, '1:2', t + 1)).toBe(true);
    expect(isDepleted(d, '1:2', t + RESPAWN_MS - 1)).toBe(true);
    expect(isDepleted(d, '1:2', t + RESPAWN_MS)).toBe(false);
    expect(isDepleted(d, '9:9', t)).toBe(false);
    expect(RESPAWN_MS).toBe(30 * 60 * 1000);
  });

  it('old entries are pruned', () => {
    expect(pruneDepleted({ a: 0, b: 100 }, RESPAWN_MS + 50)).toEqual({ b: 100 });
  });
});
