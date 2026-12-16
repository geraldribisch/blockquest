import { expect, test } from '@playwright/test';
import { AUGARTEN, isolateNetwork, openSettings, readSave, seedSave } from './helpers';

const pos = { lat: AUGARTEN.latitude, lng: AUGARTEN.longitude };

async function startWith(page: import('@playwright/test').Page, inventory: unknown[], extra: object = {}) {
  await isolateNetwork(page);
  await page.goto('./');
  await seedSave(page, { version: 2, settings: {}, player: { position: pos }, inventory, ...extra });
  await page.reload();
  await page.getByRole('button', { name: 'Spielen' }).click();
}

test.describe('Inventar', () => {
  test('I1: Rucksack mit 27 Feldern, Blockbild und Zahl, Stapel bis 64', async ({ page }) => {
    const inv: unknown[] = Array(36).fill(null);
    inv[9] = { id: 'dirt', count: 64 };
    inv[10] = { id: 'dirt', count: 10 };
    inv[11] = { id: 'wood_pickaxe', count: 1, dur: 30 };
    await startWith(page, inv);
    await page.getByRole('button', { name: 'Rucksack' }).click();
    const pack = page.getByTestId('inv-backpack');
    await expect(pack.locator('.slot')).toHaveCount(27);
    await expect(page.getByTestId('inv-hotbar').locator('.slot')).toHaveCount(9);
    await expect(pack.locator('.slot').nth(0)).toHaveAttribute('data-item', 'dirt');
    await expect(pack.locator('.slot').nth(0).locator('.slot-count')).toHaveText('64');
    await expect(pack.locator('.slot').nth(1).locator('.slot-count')).toHaveText('10');
    await expect(pack.locator('.slot').nth(2).locator('.slot-dur')).toBeVisible();
    await expect(pack.locator('.slot').nth(0).locator('img')).toBeVisible();
  });

  test('I1/I2: Gegenstand in die Schnellleiste legen, Feld auswählen, bleibt gespeichert', async ({ page }) => {
    const inv: unknown[] = Array(36).fill(null);
    inv[12] = { id: 'planks', count: 5 };
    await startWith(page, inv);
    await page.getByRole('button', { name: 'Rucksack' }).click();
    await page.getByTestId('inv-backpack').locator('.slot').nth(3).click();
    await expect(page.getByTestId('inv-backpack').locator('.slot').nth(3)).toHaveClass(/picked/);
    await page.getByTestId('inv-hotbar').locator('.slot').nth(2).click();
    await page.getByTestId('inventory').getByRole('button', { name: 'Schließen' }).click();

    const hotbar = page.getByTestId('hotbar');
    await expect(hotbar.locator('.slot')).toHaveCount(9);
    await expect(hotbar.locator('.slot').nth(2)).toHaveAttribute('data-item', 'planks');
    await hotbar.locator('.slot').nth(2).click();
    await expect(hotbar.locator('.slot').nth(2)).toHaveClass(/selected/);
    await expect(hotbar.locator('.slot').nth(0)).not.toHaveClass(/selected/);
    await page.waitForTimeout(300);
    const s = await readSave(page);
    expect(s.selected).toBe(2);
    expect(s.inventory[2]).toEqual({ id: 'planks', count: 5 });
  });
});

test.describe('N6 OpenStreetMap-Daten', () => {
  test('eine Abfrage beim Start, danach aus dem Zwischenspeicher', async ({ page }) => {
    const log = await isolateNetwork(page);
    await page.goto('./');
    await page.getByRole('button', { name: 'Spielen' }).click();
    await expect(page.locator('.resource-marker').first()).toBeVisible();
    await page.waitForTimeout(2000);
    expect(log.overpass).toHaveLength(1);
    expect(log.overpass[0].body).toContain('out%3Ajson'); // form-encoded Overpass QL
    await page.reload();
    await page.getByRole('button', { name: 'Spielen' }).click();
    await expect(page.locator('.resource-marker').first()).toBeVisible();
    await page.waitForTimeout(1500);
    expect(log.overpass).toHaveLength(1); // served from IndexedDB (cached 7 days)
  });

  test('bei 429: mindestens 60 s Pause, dann Ersatz-Server', async ({ page }) => {
    const log = await isolateNetwork(page, () => ({ status: 429 }));
    await page.goto('./');
    const t0 = Date.now();
    await page.getByRole('button', { name: 'Spielen' }).click();
    await expect.poll(() => log.overpass.length).toBe(1);
    expect(log.overpass[0].host).toBe('overpass-api.de');
    await expect(page.getByTestId('area-status')).toBeVisible();
    const policy = await page.evaluate(() => JSON.parse(localStorage.getItem('blockquest.overpassPolicy')!));
    expect(policy.server).toBe(1);
    expect(policy.nextAllowedAt - t0).toBeGreaterThanOrEqual(59_000);
    // a restart does not bypass the pause
    await page.reload();
    await page.getByRole('button', { name: 'Spielen' }).click();
    await page.waitForTimeout(2500);
    expect(log.overpass).toHaveLength(1);
  });
  test('Server liefert Fehlerseite (HTTP 200, HTML): Ersatz-Rohstoffe, Ursache im Elternbereich', async ({ page }) => {
    const log = await isolateNetwork(page, () => ({ status: 200, body: '<html><body>Error: runtime error</body></html>' }));
    await page.goto('./');
    await page.getByRole('button', { name: 'Spielen' }).click();
    await expect.poll(() => log.overpass.length).toBe(1);
    // the game stays playable with standard resources
    await expect(page.locator('.resource-marker').first()).toBeVisible();
    await expect(page.getByTestId('area-status')).toContainText('Ohne Kartendaten');
    await openSettings(page);
    await expect(page.getByTestId('map-info')).toContainText('Server-Fehler (keine Kartendaten)');
    await expect(page.getByTestId('map-info')).toContainText('overpass-api.de');
    await expect(page.getByTestId('map-info')).toContainText('Ersatz-Rohstoffe aktiv');
    // nothing broken was cached: the area is asked for again later
    const stored = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const req = indexedDB.open('blockquest');
          req.onsuccess = () => {
            const c = req.result.transaction('areas').objectStore('areas').count();
            c.onsuccess = () => resolve(c.result);
          };
        }),
    );
    expect(stored).toBe(0);
  });

  test('ohne Netz und ohne gespeicherte Gegend: Ersatz-Rohstoffe, Hinweis „Kein Netz“', async ({ page, context }) => {
    await isolateNetwork(page);
    await page.goto('./');
    await context.setOffline(true);
    await page.getByRole('button', { name: 'Spielen' }).click();
    await expect(page.locator('.resource-marker').first()).toBeVisible();
    await expect(page.getByTestId('area-status')).toContainText('Kein Netz');
  });
  test('Kartendienst testen: 406-Sperre und Fehlerseite werden im Elternbereich erklärt', async ({ page }) => {
    await isolateNetwork(page, () => ({ status: 200, body: '<html><body><p>Error: runtime error: open64: 2 No such file</p></body></html>' }));
    // like a ban the page cannot read (refusal without CORS header looks like a failed request)
    await page.route('https://overpass-api.de/**', (route) => route.abort('failed'));
    await page.goto('./');
    await page.getByRole('button', { name: 'Spielen' }).click();
    await openSettings(page);
    await page.getByTestId('btn-probe').click();
    const out = page.getByTestId('probe-out');
    await expect(out).toContainText('Test fertig.');
    await expect(out).toContainText('Seite http://localhost');
    await expect(out).toContainText('overpass-api.de · Mini: Antwort nicht lesbar');
    await expect(out).toContainText('overpass.private.coffee · Mini: Server-Fehler (keine Kartendaten) (HTTP 200');
    await expect(out).toContainText('runtime error: open64');
    await expect(out).not.toContainText('Gebiet:');
    await expect(page.getByTestId('btn-probe')).toBeDisabled(); // fair use: no repeated tapping
  });

  test('Kartendienst testen: funktionierende Server – Mini und Gebiet OK, Ergebnis kopierbar', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const log = await isolateNetwork(page);
    await page.goto('./');
    await page.getByRole('button', { name: 'Spielen' }).click();
    await expect.poll(() => log.overpass.length).toBe(1);
    await openSettings(page);
    await page.getByTestId('btn-probe').click();
    const out = page.getByTestId('probe-out');
    await expect(out).toContainText('Test fertig.');
    await expect(out.locator('li', { hasText: 'Mini: OK (HTTP 200' })).toHaveCount(2);
    await expect(out.locator('li', { hasText: 'Gebiet: OK (HTTP 200' })).toHaveCount(2);
    expect(log.overpass).toHaveLength(5); // 1 game query + 2 × (mini + area), one after another
    expect(log.overpass.slice(1).map((q) => q.host)).toEqual([
      'overpass-api.de', 'overpass-api.de', 'overpass.private.coffee', 'overpass.private.coffee',
    ]);
    await page.getByTestId('btn-probe-copy').click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('overpass-api.de · Gebiet: OK');
  });
});
