import terrainConfig from '../config/terrain.json' with { type: 'json' };
import type { LatLng } from './geo';

/**
 * R1/R3: terrain from OpenStreetMap data (pure, no browser).
 * Overpass JSON is turned into a compact form that is stored in IndexedDB,
 * then points are classified with simple geometry in metres.
 */

export type TerrainKind =
  | 'park'
  | 'wood'
  | 'building'
  | 'footway'
  | 'water'
  | 'playground'
  | 'farm'
  | 'construction'
  | 'other';

export type AreaKind = Exclude<TerrainKind, 'other'>;
export type LineKind = 'road' | 'rail' | 'footway' | 'water';

type BBox = [south: number, west: number, north: number, east: number];

/** An area (closed way or multipolygon). Parts are polylines as flat [lat, lng, lat, lng, …]. */
export interface GeoArea {
  k: AreaKind;
  b: BBox;
  parts: number[][];
  n?: string;
}

export interface GeoLine {
  k: LineKind;
  b: BBox;
  p: number[];
  /** Half of the carriageway width in metres (roads only). */
  w: number;
  n?: string;
}

export interface GeoData {
  areas: GeoArea[];
  lines: GeoLine[];
  /** Single trees, flat [lat, lng, …]. */
  trees: number[];
}

export const emptyGeo = (): GeoData => ({ areas: [], lines: [], trees: [] });

export const DIST = terrainConfig.distances;

// ---------------------------------------------------------------------------
// Tag rules
// ---------------------------------------------------------------------------

type Tags = Record<string, string | undefined>;

/** Default half widths (m) of roads for cars, used when no lanes/width tag exists. */
const ROAD_HALF_WIDTH: Record<string, number> = {
  motorway: 7.5,
  motorway_link: 4,
  trunk: 7.5,
  trunk_link: 4,
  primary: 6,
  primary_link: 4,
  secondary: 5,
  secondary_link: 4,
  tertiary: 4,
  tertiary_link: 3,
  unclassified: 3,
  residential: 3,
  living_street: 3,
  road: 3,
  busway: 3,
  service: 2,
};

const FOOT_HIGHWAYS = new Set(['footway', 'pedestrian', 'path', 'steps']);

export function areaKindOf(tags: Tags): AreaKind | null {
  const { leisure, landuse, natural, building, place, highway, waterway, area } = tags;
  if (building && building !== 'no') return 'building';
  if (leisure === 'playground') return 'playground';
  if (natural === 'wood' || landuse === 'forest') return 'wood';
  if (leisure === 'park' || leisure === 'garden' || landuse === 'grass' || landuse === 'meadow' || landuse === 'village_green')
    return 'park';
  if (landuse === 'vineyard' || landuse === 'farmland') return 'farm';
  if (landuse === 'construction') return 'construction';
  if (natural === 'water' || waterway === 'riverbank') return 'water';
  if (place === 'square' || (highway === 'pedestrian' && area === 'yes')) return 'footway';
  return null;
}

function halfWidth(tags: Tags, fallback: number): number {
  const width = parseFloat(tags.width ?? '');
  if (Number.isFinite(width) && width > 0) return width / 2;
  const lanes = parseInt(tags.lanes ?? '', 10);
  if (Number.isFinite(lanes) && lanes > 0) return Math.max(fallback, (lanes * 3.25) / 2);
  return fallback;
}

export function lineKindOf(tags: Tags): { k: LineKind; w: number } | null {
  if (tags.tunnel && tags.tunnel !== 'no') return null; // underground: not on the surface
  const hw = tags.highway;
  if (hw && hw in ROAD_HALF_WIDTH) return { k: 'road', w: halfWidth(tags, ROAD_HALF_WIDTH[hw]) };
  if (hw && FOOT_HIGHWAYS.has(hw)) return { k: 'footway', w: 0 };
  const rw = tags.railway;
  if (rw === 'rail' || rw === 'light_rail' || rw === 'tram') return { k: 'rail', w: 2 };
  if (tags.waterway === 'river' || tags.waterway === 'canal') return { k: 'water', w: 0 };
  return null;
}

// ---------------------------------------------------------------------------
// Overpass JSON -> GeoData
// ---------------------------------------------------------------------------

interface OsmPoint {
  lat: number;
  lon: number;
}
interface OsmElement {
  type: 'node' | 'way' | 'relation';
  lat?: number;
  lon?: number;
  tags?: Tags;
  geometry?: (OsmPoint | null)[];
  members?: { type: string; role?: string; geometry?: (OsmPoint | null)[] }[];
}

const round6 = (v: number): number => Math.round(v * 1e6) / 1e6;

/** Splits a geometry at null entries (clipped output) into flat polylines. */
function polylines(geom: (OsmPoint | null)[] | undefined): number[][] {
  const out: number[][] = [];
  let cur: number[] = [];
  for (const pt of geom ?? []) {
    if (!pt || typeof pt.lat !== 'number' || typeof pt.lon !== 'number') {
      if (cur.length >= 4) out.push(cur);
      cur = [];
      continue;
    }
    cur.push(round6(pt.lat), round6(pt.lon));
  }
  if (cur.length >= 4) out.push(cur);
  return out;
}

function bboxOf(parts: number[][]): BBox {
  let s = Infinity;
  let w = Infinity;
  let n = -Infinity;
  let e = -Infinity;
  for (const p of parts)
    for (let i = 0; i < p.length; i += 2) {
      s = Math.min(s, p[i]);
      n = Math.max(n, p[i]);
      w = Math.min(w, p[i + 1]);
      e = Math.max(e, p[i + 1]);
    }
  return [s, w, n, e];
}

function isClosed(p: number[]): boolean {
  return p.length >= 8 && p[0] === p[p.length - 2] && p[1] === p[p.length - 1];
}

/** Converts an Overpass `out geom` JSON answer into compact GeoData. Unknown data is skipped. */
export function parseOverpass(json: unknown): GeoData {
  const geo = emptyGeo();
  const elements = (json as { elements?: unknown })?.elements;
  if (!Array.isArray(elements)) return geo;
  for (const el of elements as OsmElement[]) {
    if (!el || typeof el !== 'object') continue;
    const tags = el.tags ?? {};
    if (el.type === 'node') {
      if (tags.natural === 'tree' && typeof el.lat === 'number' && typeof el.lon === 'number')
        geo.trees.push(round6(el.lat), round6(el.lon));
      continue;
    }
    const name = tags.name;
    if (el.type === 'way') {
      const parts = polylines(el.geometry);
      if (!parts.length) continue;
      const ak = areaKindOf(tags);
      // A way is an area if it is closed and has an area tag (highways only with area=yes, see areaKindOf).
      if (ak && parts.length === 1 && isClosed(parts[0])) {
        geo.areas.push({ k: ak, b: bboxOf(parts), parts, ...(name ? { n: name } : {}) });
        continue;
      }
      const lk = lineKindOf(tags);
      if (lk) for (const p of parts) geo.lines.push({ k: lk.k, w: lk.w, b: bboxOf([p]), p, ...(name ? { n: name } : {}) });
      continue;
    }
    if (el.type === 'relation') {
      const ak = areaKindOf(tags);
      if (!ak) continue;
      const parts = (el.members ?? []).filter((m) => m.type === 'way').flatMap((m) => polylines(m.geometry));
      if (parts.length) geo.areas.push({ k: ak, b: bboxOf(parts), parts, ...(name ? { n: name } : {}) });
    }
  }
  return geo;
}

// ---------------------------------------------------------------------------
// Geometry in metres around a point
// ---------------------------------------------------------------------------

const M_PER_DEG = 111_195;

interface Frame {
  lat: number;
  lng: number;
  kx: number;
}
const frameAt = (p: LatLng): Frame => ({ lat: p.lat, lng: p.lng, kx: M_PER_DEG * Math.cos((p.lat * Math.PI) / 180) });

function inBox(f: Frame, b: BBox, marginM: number): boolean {
  const dLat = marginM / M_PER_DEG;
  const dLng = marginM / f.kx;
  return f.lat >= b[0] - dLat && f.lat <= b[2] + dLat && f.lng >= b[1] - dLng && f.lng <= b[3] + dLng;
}

/** Shortest distance (m) from the frame origin to a polyline. */
function distToPolyline(f: Frame, p: number[]): number {
  let best = Infinity;
  let ax = (p[1] - f.lng) * f.kx;
  let ay = (p[0] - f.lat) * M_PER_DEG;
  if (p.length === 2) return Math.hypot(ax, ay);
  for (let i = 2; i < p.length; i += 2) {
    const bx = (p[i + 1] - f.lng) * f.kx;
    const by = (p[i] - f.lat) * M_PER_DEG;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
    ax = bx;
    ay = by;
  }
  return best;
}

/** Even-odd rule over all parts (holes and multi-way rings work without assembling rings). */
function insideArea(f: Frame, a: GeoArea): boolean {
  if (!inBox(f, a.b, 0)) return false;
  let inside = false;
  for (const p of a.parts) {
    for (let i = 2; i < p.length; i += 2) {
      const y1 = p[i - 2];
      const x1 = p[i - 1];
      const y2 = p[i];
      const x2 = p[i + 1];
      if (y1 > f.lat !== y2 > f.lat) {
        const x = x1 + ((f.lat - y1) / (y2 - y1)) * (x2 - x1);
        if (f.lng < x) inside = !inside;
      }
    }
  }
  return inside;
}

function distToAreaEdge(f: Frame, a: GeoArea, maxM: number): number {
  if (!inBox(f, a.b, maxM)) return Infinity;
  let best = Infinity;
  for (const p of a.parts) best = Math.min(best, distToPolyline(f, p));
  return best;
}

function anyArea(geo: GeoData, f: Frame, k: AreaKind): boolean {
  return geo.areas.some((a) => a.k === k && insideArea(f, a));
}

function nearArea(geo: GeoData, f: Frame, k: AreaKind, maxM: number): boolean {
  return geo.areas.some((a) => a.k === k && (insideArea(f, a) || distToAreaEdge(f, a, maxM) <= maxM));
}

function nearLine(geo: GeoData, f: Frame, k: LineKind, maxM: number): boolean {
  return geo.lines.some((l) => l.k === k && inBox(f, l.b, maxM + l.w) && distToPolyline(f, l.p) <= maxM + l.w);
}

function nearTree(geo: GeoData, f: Frame, maxM: number): boolean {
  const t = geo.trees;
  for (let i = 0; i < t.length; i += 2) {
    const dx = (t[i + 1] - f.lng) * f.kx;
    const dy = (t[i] - f.lat) * M_PER_DEG;
    if (dx * dx + dy * dy <= maxM * maxM) return true;
  }
  return false;
}

/**
 * R1: terrain at a point. Order of rules (first match wins):
 * inside building, playground, wood/tree, park, farm, construction,
 * shore (20 m), building edge (15 m), footway/square, everything else.
 */
export function classify(geo: GeoData, p: LatLng): TerrainKind {
  const f = frameAt(p);
  if (anyArea(geo, f, 'building')) return 'building';
  if (anyArea(geo, f, 'playground')) return 'playground';
  if (anyArea(geo, f, 'wood') || nearTree(geo, f, DIST.treeRadius)) return 'wood';
  if (anyArea(geo, f, 'park')) return 'park';
  if (anyArea(geo, f, 'farm')) return 'farm';
  if (anyArea(geo, f, 'construction')) return 'construction';
  if (nearArea(geo, f, 'water', DIST.waterEdge) || nearLine(geo, f, 'water', DIST.waterEdge)) return 'water';
  if (nearArea(geo, f, 'building', DIST.buildingEdge)) return 'building';
  if (anyArea(geo, f, 'footway') || nearLine(geo, f, 'footway', DIST.footwayRadius)) return 'footway';
  return 'other';
}

/** R3: true if the point is closer than `clearanceM` to the edge of a road for cars (or rails). */
export function nearRoad(geo: GeoData, p: LatLng, clearanceM = DIST.roadClearance): boolean {
  const f = frameAt(p);
  return geo.lines.some(
    (l) => (l.k === 'road' || l.k === 'rail') && inBox(f, l.b, clearanceM + l.w) && distToPolyline(f, l.p) < clearanceM + l.w,
  );
}

/** B4: a human readable place name near p (park it lies in, or nearest named way within 60 m). */
export function placeName(geo: GeoData, p: LatLng): string | null {
  const f = frameAt(p);
  const area = geo.areas.find((a) => a.n && a.k !== 'building' && insideArea(f, a));
  if (area?.n) return area.n;
  let best: { d: number; n: string } | null = null;
  for (const l of geo.lines) {
    if (!l.n || !inBox(f, l.b, 60)) continue;
    const d = distToPolyline(f, l.p);
    if (d <= 60 && (!best || d < best.d)) best = { d, n: l.n };
  }
  return best?.n ?? null;
}

/** Keeps only features that touch the given bounds (plus margin) – used to split a query result into areas. */
export function clipGeo(geo: GeoData, b: { south: number; west: number; north: number; east: number }, marginM: number): GeoData {
  const dLat = marginM / M_PER_DEG;
  const dLng = marginM / (M_PER_DEG * Math.cos((((b.south + b.north) / 2) * Math.PI) / 180));
  const hit = (x: BBox) => x[0] <= b.north + dLat && x[2] >= b.south - dLat && x[1] <= b.east + dLng && x[3] >= b.west - dLng;
  const trees: number[] = [];
  for (let i = 0; i < geo.trees.length; i += 2) {
    const lat = geo.trees[i];
    const lng = geo.trees[i + 1];
    if (hit([lat, lng, lat, lng])) trees.push(lat, lng);
  }
  return { areas: geo.areas.filter((a) => hit(a.b)), lines: geo.lines.filter((l) => hit(l.b)), trees };
}

export const TERRAIN_TABLE: Readonly<Record<TerrainKind, { name: string; resources: Record<string, number> }>> =
  terrainConfig.terrain;
export const RARE_TABLE: Readonly<Record<string, number>> = terrainConfig.rare;
export const CELL_CHANCE: number = terrainConfig.cellChance;
