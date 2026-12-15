import { createSave, migrate, SaveVersionError, type SaveState } from '../game/saveState';

/** N5: the save game lives in IndexedDB, written after every change. */
const DB_NAME = 'blockquest';
const DB_VERSION = 2;
const STORE = 'save';
/** N6: Overpass results per area (cached 7 days). */
export const AREA_STORE = 'areas';
const KEY = 'main';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      if (!db.objectStoreNames.contains(AREA_STORE)) db.createObjectStore(AREA_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

let dbPromise: Promise<IDBDatabase> | null = null;
export const db = (): Promise<IDBDatabase> => (dbPromise ??= openDb());

export async function loadSave(): Promise<SaveState> {
  const now = Date.now();
  try {
    const d = await db();
    const raw = await new Promise<unknown>((resolve, reject) => {
      const req = d.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return migrate(raw, now);
  } catch (err) {
    if (err instanceof SaveVersionError) throw err;
    console.warn('Could not load save, starting fresh', err);
    return createSave(now);
  }
}

export async function writeSave(state: SaveState): Promise<void> {
  const d = await db();
  await new Promise<void>((resolve, reject) => {
    const tx = d.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(state, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** Asks the browser not to evict our data when storage runs low. */
export async function requestPersistence(): Promise<void> {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    /* not supported – fine */
  }
}

/**
 * Keeps the in-memory save and writes it after every change.
 * Writes are serialised so an older state never overwrites a newer one.
 */
export class SaveManager {
  private queue: Promise<void> = Promise.resolve();
  private listeners = new Set<(s: SaveState) => void>();

  /** readOnly: never write (used when the stored save is from a newer app version). */
  constructor(
    public state: SaveState,
    private readonly readOnly = false,
  ) {}

  /** E4: replaces the whole save (import / reset). */
  replace(next: SaveState): void {
    this.state = next;
    this.update(() => undefined);
  }

  update(mutate: (s: SaveState) => void): void {
    mutate(this.state);
    this.state.updatedAt = Date.now();
    const snapshot = structuredClone(this.state);
    if (!this.readOnly) this.queue = this.queue.then(() => writeSave(snapshot)).catch((err) => console.error('Save failed', err));
    for (const l of this.listeners) l(this.state);
  }

  onChange(l: (s: SaveState) => void): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  /** Resolves when all pending writes are done (used by tests and before page hide). */
  flush(): Promise<void> {
    return this.queue;
  }
}
