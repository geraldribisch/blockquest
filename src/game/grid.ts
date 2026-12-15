import type { LatLng } from './geo';

/**
 * Fixed world grids (pure). Cells are measured in degrees with a fixed reference
 * latitude (Vienna), so the same place always maps to the same cell.
 * - resource cells: about 30 m (R2)
 * - build cells: about 3 m (B1), 10 × 10 per resource cell
 * - areas: 16 × 16 resource cells (about 480 m) – one Overpass query each (N6)
 */
export const REF_LAT = 48.2;
const M_PER_DEG_LAT = 111_195;
const M_PER_DEG_LNG = M_PER_DEG_LAT * Math.cos((REF_LAT * Math.PI) / 180);

export const RESOURCE_CELL_M = 30;
export const BUILD_PER_RESOURCE = 10;
export const BUILD_CELL_M = RESOURCE_CELL_M / BUILD_PER_RESOURCE;
export const AREA_CELLS = 16;

const RES_DLAT = RESOURCE_CELL_M / M_PER_DEG_LAT;
const RES_DLNG = RESOURCE_CELL_M / M_PER_DEG_LNG;

export interface Cell {
  x: number;
  y: number;
}

function cellOf(p: LatLng, dLat: number, dLng: number): Cell {
  return { x: Math.floor(p.lng / dLng), y: Math.floor(p.lat / dLat) };
}

export function resourceCellOf(p: LatLng): Cell {
  return cellOf(p, RES_DLAT, RES_DLNG);
}

export function buildCellOf(p: LatLng): Cell {
  return cellOf(p, RES_DLAT / BUILD_PER_RESOURCE, RES_DLNG / BUILD_PER_RESOURCE);
}

/** South-west corner and size (degrees) of a resource cell. */
export function resourceCellBounds(c: Cell): { south: number; west: number; north: number; east: number } {
  return { south: c.y * RES_DLAT, west: c.x * RES_DLNG, north: (c.y + 1) * RES_DLAT, east: (c.x + 1) * RES_DLNG };
}

/** Point inside a resource cell; fx/fy in [0,1) from the south-west corner. */
export function pointInResourceCell(c: Cell, fx: number, fy: number): LatLng {
  return { lat: (c.y + fy) * RES_DLAT, lng: (c.x + fx) * RES_DLNG };
}

export function buildCellCenter(c: Cell): LatLng {
  const dLat = RES_DLAT / BUILD_PER_RESOURCE;
  const dLng = RES_DLNG / BUILD_PER_RESOURCE;
  return { lat: (c.y + 0.5) * dLat, lng: (c.x + 0.5) * dLng };
}

export function buildCellBounds(c: Cell): { south: number; west: number; north: number; east: number } {
  const dLat = RES_DLAT / BUILD_PER_RESOURCE;
  const dLng = RES_DLNG / BUILD_PER_RESOURCE;
  return { south: c.y * dLat, west: c.x * dLng, north: (c.y + 1) * dLat, east: (c.x + 1) * dLng };
}

export const cellKey = (c: Cell): string => `${c.x}:${c.y}`;

export function parseCellKey(key: string): Cell | null {
  const m = /^(-?\d+):(-?\d+)$/.exec(key);
  return m ? { x: Number(m[1]), y: Number(m[2]) } : null;
}

/** Area (Overpass query unit) containing a resource cell. */
export function areaOfCell(c: Cell): Cell {
  return { x: Math.floor(c.x / AREA_CELLS), y: Math.floor(c.y / AREA_CELLS) };
}

export function areaOf(p: LatLng): Cell {
  return areaOfCell(resourceCellOf(p));
}

export function areaBounds(a: Cell): { south: number; west: number; north: number; east: number } {
  return {
    south: a.y * AREA_CELLS * RES_DLAT,
    west: a.x * AREA_CELLS * RES_DLNG,
    north: (a.y + 1) * AREA_CELLS * RES_DLAT,
    east: (a.x + 1) * AREA_CELLS * RES_DLNG,
  };
}

/** All resource cells whose cell intersects the given bounds. */
export function resourceCellsIn(b: { south: number; west: number; north: number; east: number }): Cell[] {
  const out: Cell[] = [];
  const x0 = Math.floor(b.west / RES_DLNG);
  const x1 = Math.floor(b.east / RES_DLNG);
  const y0 = Math.floor(b.south / RES_DLAT);
  const y1 = Math.floor(b.north / RES_DLAT);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push({ x, y });
  return out;
}

/**
 * Areas the player needs: the own area plus neighbours whose edge is closer than `marginM`.
 * Sorted: own area first.
 */
export function areasNear(p: LatLng, marginM: number): Cell[] {
  const dLat = marginM / M_PER_DEG_LAT;
  const dLng = marginM / M_PER_DEG_LNG;
  const own = areaOf(p);
  const seen = new Set<string>([cellKey(own)]);
  const out = [own];
  for (const [dy, dx] of [
    [0, 0], [dLat, 0], [-dLat, 0], [0, dLng], [0, -dLng], [dLat, dLng], [dLat, -dLng], [-dLat, dLng], [-dLat, -dLng],
  ]) {
    const a = areaOf({ lat: p.lat + dy, lng: p.lng + dx });
    const k = cellKey(a);
    if (!seen.has(k)) {
      seen.add(k);
      out.push(a);
    }
  }
  return out;
}

/** Bounds covering several areas (for one combined query). */
export function areasBounds(areas: Cell[]): { south: number; west: number; north: number; east: number } {
  const bs = areas.map(areaBounds);
  return {
    south: Math.min(...bs.map((b) => b.south)),
    west: Math.min(...bs.map((b) => b.west)),
    north: Math.max(...bs.map((b) => b.north)),
    east: Math.max(...bs.map((b) => b.east)),
  };
}

/**
 * N6: the first area plus queued neighbours that fit into a 2 × 2 block with it.
 * They are fetched in one query, so the start needs one request instead of up to four.
 */
export function groupAreas(first: Cell, queued: Cell[]): Cell[] {
  const group = [first];
  for (const dx of [-1, 1]) {
    for (const dy of [-1, 1]) {
      const block = queued.filter((q) => (q.x === first.x || q.x === first.x + dx) && (q.y === first.y || q.y === first.y + dy));
      if (block.length + 1 > group.length) group.splice(1, group.length - 1, ...block);
    }
  }
  return group;
}
