import { readResponse } from './overpassPolicy';

/**
 * Parents' map-service test: what one request to an Overpass server returned (pure, no network).
 * status === null means the browser could not read any answer: no connection, or the server
 * refused without a CORS header (Overpass bans answer 406 like that), so the page cannot tell.
 */
export interface ProbeStep {
  host: string;
  kind: 'mini' | 'area';
  status: number | null;
  ms: number;
  bytes: number;
  body: string;
  timedOut: boolean;
}

export interface ProbeVerdict {
  ok: boolean;
  line: string;
}

/** Small request: only checks that the server answers this phone at all. */
export function miniQuery(b: { south: number; west: number; north: number; east: number }): string {
  const f = (v: number) => v.toFixed(5);
  return `[out:json][timeout:10];way(${f(b.south)},${f(b.west)},${f(b.north)},${f(b.east)})[highway];out ids 3;`;
}

/** First readable words of an error page (tags removed), for the report. */
export function snippet(body: string, max = 90): string {
  const text = body
    .replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/The data included in this document is from www\.openstreetmap\.org\. The data is made available under ODbL\./g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;
const size = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

export function judgeStep(s: ProbeStep): ProbeVerdict {
  const head = `${s.host} · ${s.kind === 'mini' ? 'Mini' : 'Gebiet'}: `;
  if (s.timedOut) return { ok: false, line: `${head}keine Antwort in ${seconds(s.ms)} (Zeitüberschreitung)` };
  if (s.status === null)
    return {
      ok: false,
      line: `${head}Antwort nicht lesbar nach ${seconds(s.ms)} – Server lehnt ab ohne Freigabe (oft 406/Sperre) oder keine Verbindung`,
    };
  const r = readResponse(s.status, s.body);
  if (r.outcome === 'ok') {
    const n = (r.data as { elements: unknown[] }).elements.length;
    return { ok: true, line: `${head}OK (HTTP ${s.status}, ${n} Elemente, ${size(s.bytes)}, ${seconds(s.ms)})` };
  }
  const why = s.status === 406 ? 'Server lehnt ab (Regeln/Sperre)' : r.reason;
  const text = snippet(s.body);
  return { ok: false, line: `${head}${why} (HTTP ${s.status}, ${seconds(s.ms)})${text ? ` – „${text}“` : ''}` };
}
