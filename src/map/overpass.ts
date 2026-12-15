import { areaBounds, areasBounds, cellKey, groupAreas, type Cell } from '../game/grid';
import {
  buildQuery, canQuery, classifyStatus, finishQuery, initialPolicy, isFresh, OVERPASS_SERVERS, QUERY_MARGIN_M,
  startQuery, type PolicyState, type QueryOutcome,
} from '../game/overpassPolicy';
import { clipGeo, parseOverpass, type GeoData } from '../game/terrain';
import { loadArea, storeArea } from '../storage/areaStore';

const POLICY_KEY = 'blockquest.overpassPolicy';
const FETCH_TIMEOUT_MS = 30_000;

export type AreaStatus = 'ready' | 'loading' | 'failed';

/**
 * N6: loads OpenStreetMap data per area (about 480 × 480 m) from Overpass.
 * - memory -> IndexedDB (7 days) -> network, one query at a time, at most one per 30 s
 * - the query timing survives reloads (localStorage), so restarting the app cannot flood the server
 * - stale data is still used while it is refreshed and when offline (N4)
 */
export class AreaLoader {
  private mem = new Map<string, { geo: GeoData; fetchedAt: number }>();
  private queue: Cell[] = [];
  private checking = new Set<string>();
  private failed = new Set<string>();
  private busy = false;
  private timer: number | null = null;
  private policy: PolicyState;

  constructor(private onLoaded: (areaKey: string) => void) {
    this.policy = this.readPolicy();
    window.addEventListener('online', () => this.pump());
  }

  get(areaKey: string): GeoData | null {
    return this.mem.get(areaKey)?.geo ?? null;
  }

  status(areaKey: string): AreaStatus {
    if (this.mem.has(areaKey)) return 'ready';
    return this.failed.has(areaKey) ? 'failed' : 'loading';
  }

  /** Requests areas, most important first. Already known areas are skipped. */
  need(areas: Cell[]): void {
    const now = Date.now();
    const unknown: Cell[] = [];
    const stale: Cell[] = [];
    for (const a of areas) {
      const key = cellKey(a);
      if (this.checking.has(key)) continue;
      const m = this.mem.get(key);
      if (!m) unknown.push(a);
      else if (!isFresh(m.fetchedAt, now)) stale.push(a);
    }
    this.enqueue(stale);
    if (!unknown.length) return;
    for (const a of unknown) this.checking.add(cellKey(a));
    // Read all from IndexedDB first, then queue the missing ones together (one combined query).
    void Promise.all(unknown.map((a) => loadArea(cellKey(a)))).then((stored) => {
      const missing: Cell[] = [];
      stored.forEach((entry, i) => {
        const a = unknown[i];
        const key = cellKey(a);
        this.checking.delete(key);
        if (entry) {
          this.mem.set(key, entry);
          this.onLoaded(key);
        }
        if (!entry || !isFresh(entry.fetchedAt, Date.now())) missing.push(a);
      });
      this.enqueue(missing);
    });
  }

  private enqueue(areas: Cell[]): void {
    if (!areas.length) return;
    const keys = new Set(areas.map(cellKey));
    this.queue = [...areas, ...this.queue.filter((q) => !keys.has(cellKey(q)))].slice(0, 9);
    this.pump();
  }

  private pump(): void {
    if (this.busy || !this.queue.length) return;
    if (!navigator.onLine) {
      for (const a of this.queue) if (!this.mem.has(cellKey(a))) this.markFailed(cellKey(a));
      return;
    }
    const now = Date.now();
    if (!canQuery(this.policy, now)) {
      if (this.timer === null)
        this.timer = window.setTimeout(() => {
          this.timer = null;
          this.pump();
        }, this.policy.nextAllowedAt - now + 50);
      return;
    }
    const stale = (a: Cell) => {
      const m = this.mem.get(cellKey(a));
      return !m || !isFresh(m.fetchedAt, now);
    };
    this.queue = this.queue.filter(stale);
    if (!this.queue.length) return;
    const group = groupAreas(this.queue[0], this.queue.slice(1));
    const keys = new Set(group.map(cellKey));
    this.queue = this.queue.filter((q) => !keys.has(cellKey(q)));
    void this.fetchAreas(group);
  }

  /** One Overpass query for up to 2 × 2 areas; the answer is split per area. */
  private async fetchAreas(group: Cell[]): Promise<void> {
    this.busy = true;
    this.setPolicy(startQuery(this.policy, Date.now()));
    const server = OVERPASS_SERVERS[this.policy.server];
    let outcome: QueryOutcome = 'error';
    try {
      const ctrl = new AbortController();
      const t = window.setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
      const res = await fetch(server, {
        method: 'POST',
        body: new URLSearchParams({ data: buildQuery(areasBounds(group)) }),
        signal: ctrl.signal,
      });
      clearTimeout(t);
      outcome = classifyStatus(res.status);
      if (outcome === 'ok') {
        const all = parseOverpass(await res.json());
        const fetchedAt = Date.now();
        for (const area of group) {
          const key = cellKey(area);
          const entry = { geo: clipGeo(all, areaBounds(area), QUERY_MARGIN_M), fetchedAt };
          this.mem.set(key, entry);
          this.failed.delete(key);
          void storeArea(key, entry);
          this.onLoaded(key);
        }
      }
    } catch (err) {
      console.warn('Overpass query failed', err);
      outcome = 'error';
    }
    this.setPolicy(finishQuery(this.policy, Date.now(), outcome));
    if (outcome !== 'ok') {
      for (const area of group) {
        if (!this.mem.has(cellKey(area))) this.markFailed(cellKey(area));
        // try again later (after the pause), behind other wanted areas
        this.queue.push(area);
      }
    }
    this.busy = false;
    this.pump();
  }

  private markFailed(key: string): void {
    if (this.failed.has(key)) return;
    this.failed.add(key);
    this.onLoaded(key);
  }

  private readPolicy(): PolicyState {
    try {
      const raw = JSON.parse(localStorage.getItem(POLICY_KEY) ?? 'null') as PolicyState | null;
      if (raw && typeof raw.server === 'number' && typeof raw.nextAllowedAt === 'number') {
        // a clock change must not block the app for long
        return { server: raw.server % OVERPASS_SERVERS.length, nextAllowedAt: Math.min(raw.nextAllowedAt, Date.now() + 120_000) };
      }
    } catch {
      /* ignore */
    }
    return initialPolicy;
  }

  private setPolicy(p: PolicyState): void {
    this.policy = p;
    try {
      localStorage.setItem(POLICY_KEY, JSON.stringify(p));
    } catch {
      /* ignore */
    }
  }
}
