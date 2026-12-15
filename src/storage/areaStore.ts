import type { GeoData } from '../game/terrain';
import { AREA_STORE, db } from './saveStore';

/** N4/N6: Overpass results are kept in IndexedDB, so loaded areas stay playable offline. */
export interface StoredArea {
  fetchedAt: number;
  geo: GeoData;
}

export async function loadArea(key: string): Promise<StoredArea | null> {
  try {
    const d = await db();
    return await new Promise((resolve, reject) => {
      const req = d.transaction(AREA_STORE, 'readonly').objectStore(AREA_STORE).get(key);
      req.onsuccess = () => resolve((req.result as StoredArea | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Could not read area', key, err);
    return null;
  }
}

export async function storeArea(key: string, area: StoredArea): Promise<void> {
  try {
    const d = await db();
    await new Promise<void>((resolve, reject) => {
      const tx = d.transaction(AREA_STORE, 'readwrite');
      tx.objectStore(AREA_STORE).put(area, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Could not store area', key, err);
  }
}
