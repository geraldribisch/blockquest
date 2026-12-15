import { expect, type BrowserContext, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

/** Augarten, Vienna – the default test location. */
export const AUGARTEN = { latitude: 48.2262, longitude: 16.3755 };

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buf) {
    let c = (crc ^ byte) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

/** A fake 256 px map tile: park green with a light path, so screenshots look like a map without network access. */
function fakeTile(): Buffer {
  const size = 256;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const path = Math.abs(x - y) < 10 || Math.abs(x - 128) < 7;
      const building = x > 170 && x < 240 && y > 20 && y < 90;
      const [r, g, b] = building ? [217, 208, 201] : path ? [247, 250, 191] : [200, 250, 204];
      const o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = r;
      raw[o + 1] = g;
      raw[o + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const TILE = fakeTile();

/** Self-made Overpass answer for the Augarten area (tests/fixtures). */
export const FIXTURE = readFileSync(new URL('../fixtures/augarten.json', import.meta.url), 'utf8');

export const OVERPASS_HOSTS = ['overpass-api.de', 'overpass.private.coffee'];

export interface NetLog {
  blocked: string[];
  overpass: { host: string; time: number; body: string }[];
}

/**
 * Tests never call network services: tiles are faked, Overpass answers come from the fixture
 * (or from `overpass` if given, e.g. to simulate HTTP 429), every other external request is blocked.
 */
export async function isolateNetwork(
  page: Page | BrowserContext,
  overpass: (n: number) => { status: number; body?: string } = () => ({ status: 200, body: FIXTURE }),
): Promise<NetLog> {
  const log: NetLog = { blocked: [], overpass: [] };
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === 'localhost' || url.protocol === 'data:') return route.continue();
    if (url.hostname === 'tile.openstreetmap.org') {
      return route.fulfill({ status: 200, contentType: 'image/png', body: TILE, headers: { 'Access-Control-Allow-Origin': '*' } });
    }
    if (OVERPASS_HOSTS.includes(url.hostname)) {
      log.overpass.push({ host: url.hostname, time: Date.now(), body: route.request().postData() ?? '' });
      const r = overpass(log.overpass.length);
      return route.fulfill({
        status: r.status,
        contentType: 'application/json',
        body: r.body ?? '{}',
        headers: { 'Access-Control-Allow-Origin': '*' },
      });
    }
    log.blocked.push(url.href);
    return route.abort();
  });
  return log;
}

/** Opens the app and taps the play button. */
export async function startGame(page: Page, log?: Promise<NetLog>): Promise<void> {
  await (log ?? isolateNetwork(page));
  await page.goto('./');
  await page.getByRole('button', { name: 'Spielen' }).click();
  await expect(page.getByTestId('map')).toBeVisible();
}

export async function playerPosition(page: Page): Promise<{ lat: number; lng: number }> {
  const map = page.getByTestId('map');
  return {
    lat: Number(await map.getAttribute('data-player-lat')),
    lng: Number(await map.getAttribute('data-player-lng')),
  };
}

/** Distance in metres (haversine). */
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6_371_008.8;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Moves a coordinate north by the given metres. */
export function north(p: { latitude: number; longitude: number }, metres: number) {
  return { latitude: p.latitude + metres / 111_195, longitude: p.longitude };
}

/** Opens the parents' area by solving the math task shown on screen. */
export async function openSettings(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Elternbereich' }).click();
  const q = await page.getByTestId('gate-question').textContent();
  const m = q?.match(/(\d+)\s*×\s*(\d+)/);
  if (!m) throw new Error(`No task found in "${q}"`);
  for (const digit of String(Number(m[1]) * Number(m[2]))) {
    await page.getByTestId('parent-gate').getByRole('button', { name: digit, exact: true }).click();
  }
  await page.getByRole('button', { name: 'Bestätigen' }).click();
  await expect(page.getByTestId('settings')).toBeVisible();
}

/** Writes a save game into IndexedDB before the app starts (e.g. a full backpack). */
export async function seedSave(page: Page, save: unknown): Promise<void> {
  await page.evaluate(async (s) => {
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('blockquest', 2);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('save')) db.createObjectStore('save');
        if (!db.objectStoreNames.contains('areas')) db.createObjectStore('areas');
      };
      req.onsuccess = () => {
        const tx = req.result.transaction('save', 'readwrite');
        tx.objectStore('save').put(s, 'main');
        tx.oncomplete = () => {
          req.result.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
      req.onerror = () => reject(req.error);
    });
  }, save);
}

/** Reads the stored save game. */
export async function readSave(page: Page): Promise<any> {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('blockquest');
        req.onsuccess = () => {
          const get = req.result.transaction('save', 'readonly').objectStore('save').get('main');
          get.onsuccess = () => {
            req.result.close();
            resolve(get.result);
          };
          get.onerror = () => reject(get.error);
        };
        req.onerror = () => reject(req.error);
      }),
  );
}

/** A resource marker on the map by its cell key. */
export const marker = (page: Page, key: string) => page.locator(`.resource-marker[data-key="${key}"]`);

/** Taps the mining target until the block breaks. */
export async function mine(page: Page): Promise<void> {
  const target = page.getByTestId('mine-target');
  await expect(target).toBeVisible();
  const total = Number(await target.getAttribute('data-total'));
  const done = Number(await target.getAttribute('data-taps'));
  for (let i = done; i < total; i++) await target.click();
  await expect(page.getByTestId('mining')).toHaveCount(0);
}

/** Records spoken texts (speech synthesis is replaced by a recorder). */
export async function recordSpeech(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __spoken: string[]; __langs: string[] };
    w.__spoken = [];
    w.__langs = [];
    const fake = {
      speak: (u: SpeechSynthesisUtterance) => {
        w.__spoken.push(u.text);
        w.__langs.push(u.lang);
      },
      cancel: () => undefined,
      getVoices: () => [],
    };
    Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  });
}

export async function spoken(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken);
}
