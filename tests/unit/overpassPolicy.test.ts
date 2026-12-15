import { describe, expect, it } from 'vitest';
import {
  buildQuery, CACHE_MS, canQuery, classifyStatus, finishQuery, initialPolicy, isFresh, MIN_INTERVAL_MS,
  OVERPASS_SERVERS, PAUSE_429_MS, readResponse, startQuery,
} from '../../src/game/overpassPolicy';

describe('N6 fair use of Overpass', () => {
  it('at most one query per 30 s', () => {
    let s = initialPolicy;
    expect(canQuery(s, 0)).toBe(true);
    s = startQuery(s, 0);
    s = finishQuery(s, 500, 'ok');
    expect(canQuery(s, MIN_INTERVAL_MS - 1)).toBe(false);
    expect(canQuery(s, MIN_INTERVAL_MS)).toBe(true);
    expect(MIN_INTERVAL_MS).toBe(30_000);
  });

  it('after 429: at least 60 s pause, then the other server', () => {
    let s = startQuery(initialPolicy, 0);
    s = finishQuery(s, 1000, 'rate-limited');
    expect(s.server).toBe(1);
    expect(canQuery(s, 1000 + PAUSE_429_MS - 1)).toBe(false);
    expect(canQuery(s, 1000 + PAUSE_429_MS)).toBe(true);
    expect(PAUSE_429_MS).toBeGreaterThanOrEqual(60_000);
    expect(OVERPASS_SERVERS[s.server]).not.toBe(OVERPASS_SERVERS[0]);
  });

  it('other errors also switch the server and wait', () => {
    const s = finishQuery(startQuery(initialPolicy, 0), 10, 'error');
    expect(s.server).toBe(1);
    expect(canQuery(s, 10 + MIN_INTERVAL_MS - 1)).toBe(false);
    expect(finishQuery(s, 20, 'error').server).toBe(0);
  });

  it('maps HTTP status codes', () => {
    expect(classifyStatus(200)).toBe('ok');
    expect(classifyStatus(429)).toBe('rate-limited');
    expect(classifyStatus(504)).toBe('error');
  });

  it('results are cached 7 days', () => {
    expect(CACHE_MS).toBe(7 * 24 * 3600 * 1000);
    expect(isFresh(0, CACHE_MS - 1)).toBe(true);
    expect(isFresh(0, CACHE_MS)).toBe(false);
  });

  it('the query covers the area plus a margin and asks only for needed features', () => {
    const q = buildQuery({ south: 48.22, west: 16.37, north: 48.224, east: 16.376 });
    expect(q).toMatch(/^\[out:json\]\[timeout:25\]\[bbox:48\.2196\d*,16\.3694\d*,48\.2243\d*,16\.3765\d*\];/);
    for (const k of ['highway', 'building', 'leisure', 'landuse', 'natural', 'waterway', 'place=square', 'out geom'])
      expect(q).toContain(k);
  });
});

describe('readResponse: only complete answers are used and cached', () => {
  it('accepts JSON with elements', () => {
    const r = readResponse(200, '{"elements":[{"type":"node","id":1}]}');
    expect(r.outcome).toBe('ok');
    expect(r.data).toEqual({ elements: [{ type: 'node', id: 1 }] });
  });
  it('HTML error page with HTTP 200 is an error', () => {
    const r = readResponse(200, '<html><body>Error: runtime error: open64: 2 No such file</body></html>');
    expect(r).toEqual({ outcome: 'error', reason: 'Server-Fehler (keine Kartendaten)' });
  });
  it('runtime error remark (timeout, memory) is an error', () => {
    expect(readResponse(200, '{"elements":[],"remark":"runtime error: Query timed out in \\"query\\" at line 3 after 26 seconds."}'))
      .toEqual({ outcome: 'error', reason: 'Server-Zeitlimit' });
    expect(readResponse(200, '{"elements":[],"remark":"runtime error: Query run out of memory using about 2048 MB of RAM."}').outcome)
      .toBe('error');
  });
  it('JSON without elements is an error', () => {
    expect(readResponse(200, '{}').outcome).toBe('error');
  });
  it('HTTP errors keep their kind', () => {
    expect(readResponse(429, '')).toEqual({ outcome: 'rate-limited', reason: 'Server überlastet (HTTP 429)' });
    expect(readResponse(504, '')).toEqual({ outcome: 'error', reason: 'Server-Fehler (HTTP 504)' });
  });
});
