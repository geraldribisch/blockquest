/**
 * N6: fair use of the public Overpass servers (pure rules, no network here).
 * - at most 1 query per 30 s
 * - results are cached for 7 days
 * - after HTTP 429 pause at least 60 s, then use the other server
 */
export const OVERPASS_SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
] as const;

export const MIN_INTERVAL_MS = 30_000;
export const PAUSE_429_MS = 60_000;
export const CACHE_MS = 7 * 24 * 60 * 60 * 1000;
/** Extra margin around an area so roads/buildings just outside still count (R3, R1). */
export const QUERY_MARGIN_M = 40;

export interface PolicyState {
  server: number;
  nextAllowedAt: number;
}

export const initialPolicy: PolicyState = { server: 0, nextAllowedAt: 0 };

export type QueryOutcome = 'ok' | 'rate-limited' | 'error';

export function canQuery(s: PolicyState, now: number): boolean {
  return now >= s.nextAllowedAt;
}

/** Call right before a query is sent: blocks further queries for 30 s. */
export function startQuery(s: PolicyState, now: number): PolicyState {
  return { ...s, nextAllowedAt: Math.max(s.nextAllowedAt, now + MIN_INTERVAL_MS) };
}

export function finishQuery(s: PolicyState, now: number, outcome: QueryOutcome): PolicyState {
  if (outcome === 'ok') return s;
  const next = (s.server + 1) % OVERPASS_SERVERS.length;
  const pause = outcome === 'rate-limited' ? PAUSE_429_MS : MIN_INTERVAL_MS;
  return { server: next, nextAllowedAt: Math.max(s.nextAllowedAt, now + pause) };
}

export function classifyStatus(status: number): QueryOutcome {
  if (status >= 200 && status < 300) return 'ok';
  if (status === 429) return 'rate-limited';
  return 'error';
}

export interface QueryResult {
  outcome: QueryOutcome;
  /** Short German reason for the parents' area (empty when ok). */
  reason: string;
  data?: unknown;
}

/**
 * Reads an Overpass answer. Some servers answer errors with HTTP 200 and an HTML page,
 * and a query that runs out of time or memory returns HTTP 200 JSON with a "remark" and
 * incomplete elements: both count as errors, so incomplete data is never cached for 7 days.
 */
export function readResponse(status: number, body: string): QueryResult {
  const outcome = classifyStatus(status);
  if (outcome === 'rate-limited') return { outcome, reason: 'Server überlastet (HTTP 429)' };
  if (outcome === 'error') return { outcome, reason: `Server-Fehler (HTTP ${status})` };
  let data: { elements?: unknown; remark?: unknown };
  try {
    data = JSON.parse(body) as typeof data;
  } catch {
    return { outcome: 'error', reason: 'Server-Fehler (keine Kartendaten)' };
  }
  if (!data || typeof data !== 'object' || !Array.isArray(data.elements))
    return { outcome: 'error', reason: 'Server-Fehler (keine Kartendaten)' };
  if (typeof data.remark === 'string' && /error/i.test(data.remark))
    return { outcome: 'error', reason: /timed out|timeout/i.test(data.remark) ? 'Server-Zeitlimit' : 'Server-Fehler (unvollständig)' };
  return { outcome: 'ok', reason: '', data };
}

export function isFresh(fetchedAt: number, now: number): boolean {
  return now - fetchedAt < CACHE_MS;
}

/** Overpass QL for one area: only the features the game needs, with geometry. */
export function buildQuery(b: { south: number; west: number; north: number; east: number }, marginM = QUERY_MARGIN_M): string {
  const dLat = marginM / 111_195;
  const dLng = marginM / (111_195 * Math.cos((((b.south + b.north) / 2) * Math.PI) / 180));
  const f = (v: number) => v.toFixed(6);
  const bbox = `${f(b.south - dLat)},${f(b.west - dLng)},${f(b.north + dLat)},${f(b.east + dLng)}`;
  return [
    `[out:json][timeout:25][bbox:${bbox}];`,
    '(',
    '  way[highway];',
    '  way[railway~"^(rail|light_rail|tram)$"];',
    '  nwr[building];',
    '  nwr[leisure~"^(park|garden|playground)$"];',
    '  nwr[landuse~"^(grass|meadow|village_green|forest|vineyard|farmland|construction)$"];',
    '  nwr[natural~"^(wood|water)$"];',
    '  way[waterway~"^(river|canal|riverbank)$"];',
    '  nwr[place=square];',
    '  node[natural=tree];',
    ');',
    'out geom qt;',
  ].join('\n');
}
