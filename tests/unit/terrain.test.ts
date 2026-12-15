import { describe, expect, it } from 'vitest';
import fixture from '../fixtures/augarten.json' with { type: 'json' };
import { classify, clipGeo, emptyGeo, lineKindOf, nearRoad, parseOverpass, placeName, areaKindOf } from '../../src/game/terrain';

const geo = parseOverpass(fixture);

describe('Overpass parsing', () => {
  it('reads areas, lines and trees from the Augarten fixture', () => {
    expect(geo.areas.some((a) => a.k === 'park' && a.n === 'Augarten')).toBe(true);
    expect(geo.areas.filter((a) => a.k === 'building').length).toBeGreaterThan(10);
    expect(geo.lines.some((l) => l.k === 'road' && l.n === 'Obere Augartenstraße')).toBe(true);
    expect(geo.lines.some((l) => l.k === 'rail')).toBe(true);
    expect(geo.trees.length).toBe(16);
  });

  it('ignores garbage and tunnels', () => {
    expect(parseOverpass(null)).toEqual(emptyGeo());
    expect(parseOverpass({ elements: [null, 5, { type: 'way' }] })).toEqual(emptyGeo());
    expect(lineKindOf({ highway: 'primary', tunnel: 'yes' })).toBeNull();
  });

  it('reads multipolygon relations with holes (even-odd rule)', () => {
    const ring = (s: number, w: number, n: number, e: number) => [
      { lat: s, lon: w }, { lat: s, lon: e }, { lat: n, lon: e }, { lat: n, lon: w }, { lat: s, lon: w },
    ];
    const g = parseOverpass({
      elements: [
        {
          type: 'relation',
          tags: { type: 'multipolygon', leisure: 'park' },
          members: [
            { type: 'way', role: 'outer', geometry: ring(48.0, 16.0, 48.01, 16.01) },
            { type: 'way', role: 'inner', geometry: ring(48.004, 16.004, 48.006, 16.006) },
          ],
        },
      ],
    });
    expect(classify(g, { lat: 48.002, lng: 16.002 })).toBe('park');
    expect(classify(g, { lat: 48.005, lng: 16.005 })).toBe('other');
  });

  it('maps OSM tags to terrain kinds from the Pflichtenheft table', () => {
    expect(areaKindOf({ leisure: 'park' })).toBe('park');
    expect(areaKindOf({ landuse: 'grass' })).toBe('park');
    expect(areaKindOf({ leisure: 'garden' })).toBe('park');
    expect(areaKindOf({ natural: 'wood' })).toBe('wood');
    expect(areaKindOf({ landuse: 'forest' })).toBe('wood');
    expect(areaKindOf({ building: 'yes' })).toBe('building');
    expect(areaKindOf({ building: 'no' })).toBeNull();
    expect(areaKindOf({ place: 'square' })).toBe('footway');
    expect(areaKindOf({ natural: 'water' })).toBe('water');
    expect(areaKindOf({ leisure: 'playground' })).toBe('playground');
    expect(areaKindOf({ landuse: 'vineyard' })).toBe('farm');
    expect(areaKindOf({ landuse: 'farmland' })).toBe('farm');
    expect(areaKindOf({ landuse: 'construction' })).toBe('construction');
    expect(lineKindOf({ highway: 'footway' })?.k).toBe('footway');
    expect(lineKindOf({ highway: 'pedestrian' })?.k).toBe('footway');
    expect(lineKindOf({ highway: 'residential' })?.k).toBe('road');
    expect(lineKindOf({ waterway: 'canal' })?.k).toBe('water');
  });
});

describe('R1 classification (Augarten fixture)', () => {
  it.each([
    [{ lat: 48.2245, lng: 16.3770 }, 'park'],
    [{ lat: 48.2290, lng: 16.3710 }, 'wood'],
    [{ lat: 48.22765, lng: 16.3746 }, 'playground'],
    [{ lat: 48.2228, lng: 16.3727 }, 'building'], // inside the palace
    [{ lat: 48.2250, lng: 16.3673 }, 'building'], // in the row of houses
    [{ lat: 48.21812, lng: 16.3700 }, 'water'], // 13 m from the canal edge
    [{ lat: 48.2200, lng: 16.3737 }, 'footway'], // square
    [{ lat: 48.2192, lng: 16.3767 }, 'construction'],
    [{ lat: 48.2192, lng: 16.3657 }, 'farm'],
  ])('%o is %s', (p, kind) => {
    expect(classify(geo, p)).toBe(kind);
  });

  it('a single tree makes the spot "wood"', () => {
    expect(classify(geo, { lat: 48.2240, lng: 16.37185 })).toBe('wood');
  });

  it('without data everything is "other"', () => {
    expect(classify(emptyGeo(), { lat: 48.2245, lng: 16.377 })).toBe('other');
  });
});

describe('R3 roads', () => {
  it('points on or next to a car road are blocked, park and footways are not', () => {
    expect(nearRoad(geo, { lat: 48.2250, lng: 16.3680 })).toBe(true); // on the road
    expect(nearRoad(geo, { lat: 48.2250, lng: 16.36792 })).toBe(true); // sidewalk right next to it
    expect(nearRoad(geo, { lat: 48.2250, lng: 16.3700 })).toBe(false); // ~15 m into the park
    expect(nearRoad(geo, { lat: 48.2262, lng: 16.3755 })).toBe(false); // park footway
    expect(nearRoad(geo, { lat: 48.2262, lng: 16.3760 })).toBe(false); // above the tunnel
  });

  it('the clearance is measured from the edge of the road (lanes widen it)', () => {
    // Obere Augartenstraße (secondary): half width 5 m, so 8 m clearance means 13 m from the centre line.
    expect(nearRoad(geo, { lat: 48.2250, lng: 16.3680 + 11 / 74_100 })).toBe(true);
    expect(nearRoad(geo, { lat: 48.2250, lng: 16.3680 + 16 / 74_100 })).toBe(false);
    expect(lineKindOf({ highway: 'residential', lanes: '4' })?.w).toBeCloseTo(6.5);
    expect(lineKindOf({ highway: 'residential', width: '12' })?.w).toBe(6);
  });
});

describe('place names and clipping', () => {
  it('names the park or the nearest street', () => {
    expect(placeName(geo, { lat: 48.2262, lng: 16.3755 })).toBe('Augarten');
    expect(placeName(geo, { lat: 48.2250, lng: 16.3673 })).toBe('Obere Augartenstraße');
    expect(placeName(emptyGeo(), { lat: 48.2250, lng: 16.3673 })).toBeNull();
  });

  it('clipGeo keeps only features near the bounds', () => {
    const small = clipGeo(geo, { south: 48.2270, west: 16.3740, north: 48.2280, east: 16.3750 }, 5);
    expect(small.areas.some((a) => a.k === 'playground')).toBe(true);
    expect(small.areas.some((a) => a.n === 'Donaukanal')).toBe(false);
    expect(small.lines.length).toBeLessThan(geo.lines.length);
  });
});
