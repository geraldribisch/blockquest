import { describe, expect, it } from 'vitest';
import { judgeStep, miniQuery, snippet, type ProbeStep } from '../../src/game/overpassProbe';

const step = (o: Partial<ProbeStep>): ProbeStep => ({
  host: 'overpass-api.de', kind: 'mini', status: 200, ms: 800, bytes: 2048, body: '{"elements":[{"id":1},{"id":2}]}', timedOut: false, ...o,
});

describe('Kartendienst-Test (Elternbereich)', () => {
  it('mini query is small and inside the box', () => {
    const q = miniQuery({ south: 48.2262, west: 16.3755, north: 48.2271, east: 16.3769 });
    expect(q).toBe('[out:json][timeout:10];way(48.22620,16.37550,48.22710,16.37690)[highway];out ids 3;');
  });

  it('OK with element count, size and time', () => {
    expect(judgeStep(step({}))).toEqual({ ok: true, line: 'overpass-api.de · Mini: OK (HTTP 200, 2 Elemente, 2 KB, 0,8 s)' });
    expect(judgeStep(step({ kind: 'area', bytes: 3_500_000, ms: 12_340 })).line).toBe(
      'overpass-api.de · Gebiet: OK (HTTP 200, 2 Elemente, 3,3 MB, 12,3 s)',
    );
  });

  it('readable 406 is shown as refusal with the server text', () => {
    const v = judgeStep(step({ status: 406, body: '<html><body><h1>Not Acceptable</h1></body></html>', ms: 300 }));
    expect(v).toEqual({ ok: false, line: 'overpass-api.de · Mini: Server lehnt ab (Regeln/Sperre) (HTTP 406, 0,3 s) – „Not Acceptable“' });
  });

  it('unreadable answer (blocked by CORS or no connection)', () => {
    expect(judgeStep(step({ status: null, ms: 400 })).line).toBe(
      'overpass-api.de · Mini: Antwort nicht lesbar nach 0,4 s – Server lehnt ab ohne Freigabe (oft 406/Sperre) oder keine Verbindung',
    );
  });

  it('timeout', () => {
    expect(judgeStep(step({ timedOut: true, status: null, ms: 20_000 })).line).toBe(
      'overpass-api.de · Mini: keine Antwort in 20,0 s (Zeitüberschreitung)',
    );
  });

  it('HTML error page with HTTP 200 shows the error text without the licence line', () => {
    const body =
      '<html><head><title>OSM3S Response</title></head><body><p>The data included in this document is from www.openstreetmap.org. The data is made available under ODbL.</p><p>Error: runtime error: open64: 2 No such file</p></body></html>';
    expect(judgeStep(step({ host: 'overpass.private.coffee', body })).line).toBe(
      'overpass.private.coffee · Mini: Server-Fehler (keine Kartendaten) (HTTP 200, 0,8 s) – „Error: runtime error: open64: 2 No such file“',
    );
  });

  it('snippet shortens long texts', () => {
    expect(snippet('x'.repeat(200), 10)).toBe('xxxxxxxxx…');
  });
});
