import type { LatLng } from '../game/geo';
import { areaBounds, areaOf } from '../game/grid';
import { buildQuery, OVERPASS_SERVERS } from '../game/overpassPolicy';
import { judgeStep, miniQuery, type ProbeStep } from '../game/overpassProbe';

const MINI_TIMEOUT_MS = 20_000;
const AREA_TIMEOUT_MS = 60_000;

/** One request exactly like the game sends it (POST, form data, the page as referrer). */
async function request(server: string, kind: ProbeStep['kind'], query: string, timeoutMs: number): Promise<ProbeStep> {
  const host = new URL(server).hostname;
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  const t0 = performance.now();
  try {
    const res = await fetch(server, { method: 'POST', body: new URLSearchParams({ data: query }), signal: ctrl.signal });
    const body = await res.text();
    return { host, kind, status: res.status, ms: performance.now() - t0, bytes: new Blob([body]).size, body, timedOut: false };
  } catch {
    return { host, kind, status: null, ms: performance.now() - t0, bytes: 0, body: '', timedOut: ctrl.signal.aborted };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Parents' map-service test. One request at a time (fair use): per server a tiny request,
 * and only if that works the real query for the area the figure stands in.
 */
export async function runProbe(position: LatLng, onLine: (line: string) => void): Promise<void> {
  const dLat = 100 / 111_195;
  const dLng = 100 / (111_195 * Math.cos((position.lat * Math.PI) / 180));
  const mini = miniQuery({ south: position.lat, west: position.lng, north: position.lat + dLat, east: position.lng + dLng });
  const area = buildQuery(areaBounds(areaOf(position)));
  for (const server of OVERPASS_SERVERS) {
    const first = judgeStep(await request(server, 'mini', mini, MINI_TIMEOUT_MS));
    onLine(first.line);
    if (first.ok) onLine(judgeStep(await request(server, 'area', area, AREA_TIMEOUT_MS)).line);
  }
}

/** Header of the report: when, which network, which page (= referrer the server sees). */
export function probeHeader(appVersion: string): string {
  const now = new Date();
  const conn = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection?.effectiveType;
  return [
    `Test ${now.toLocaleDateString('de-AT')} ${now.toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' })}`,
    navigator.onLine ? `online${conn ? ` (${conn})` : ''}` : 'offline',
    `Seite ${location.origin}`,
    `Version ${appVersion}`,
  ].join(' · ');
}
