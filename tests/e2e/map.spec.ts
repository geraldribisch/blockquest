import { expect, test } from '@playwright/test';
import { AUGARTEN, distanceM, north, playerPosition, startGame } from './helpers';

const asLatLng = (p: { latitude: number; longitude: number }) => ({ lat: p.latitude, lng: p.longitude });

test.describe('Karte und Standort', () => {
  test('K1: Figur steht am GPS-Standort und folgt innerhalb von 2 s', async ({ page, context }) => {
    await context.setGeolocation({ ...AUGARTEN, accuracy: 8 });
    await startGame(page);
    await expect.poll(async () => distanceM(await playerPosition(page), asLatLng(AUGARTEN))).toBeLessThan(1);
    await expect(page.getByTestId('gps-status')).toBeHidden();

    const target = north(AUGARTEN, 15);
    await context.setGeolocation({ ...target, accuracy: 8 });
    await expect
      .poll(async () => distanceM(await playerPosition(page), asLatLng(target)), { timeout: 2000 })
      .toBeLessThan(1);

    // The figure is in the middle of the screen (the map follows).
    await page.waitForTimeout(700);
    const box = await page.locator('.player-marker').boundingBox();
    const vp = page.viewportSize()!;
    expect(Math.abs(box!.x + box!.width / 2 - vp.width / 2)).toBeLessThan(10);
  });

  test('K1: Quellenhinweis OpenStreetMap ist sichtbar', async ({ page }) => {
    await startGame(page);
    await expect(page.getByText('OpenStreetMap-Mitwirkende')).toBeVisible();
  });

  test('K2: Wischen verschiebt die Karte nur kurz, nach 3 s springt sie zurück', async ({ page }) => {
    await startGame(page);
    await page.waitForTimeout(800);
    const marker = page.locator('.player-marker');
    const before = (await marker.boundingBox())!;

    const vp = page.viewportSize()!;
    await page.mouse.move(vp.width / 2, vp.height / 2 + 100);
    await page.mouse.down();
    await page.mouse.move(vp.width / 2 - 120, vp.height / 2 + 20, { steps: 8 });
    await page.mouse.up();
    const moved = (await marker.boundingBox())!;
    expect(Math.abs(moved.x - before.x)).toBeGreaterThan(60);

    await page.waitForTimeout(3800);
    const after = (await marker.boundingBox())!;
    expect(Math.abs(after.x - before.x)).toBeLessThan(5);
    expect(Math.abs(after.y - before.y)).toBeLessThan(5);
  });

  test('K2: Zoom ist fixiert (kein Zoom-Knopf, Doppeltipp zoomt nicht)', async ({ page }) => {
    await startGame(page);
    await expect(page.locator('.leaflet-control-zoom')).toHaveCount(0);
    const tile = page.locator('.leaflet-tile').first();
    await expect(tile).toBeVisible();
    const src = await tile.getAttribute('src');
    await page.mouse.dblclick(100, 400);
    await page.waitForTimeout(600);
    expect(await page.locator('.leaflet-tile').first().getAttribute('src')).toBe(src);
    expect(src).toMatch(/\/17\//); // zoom-17 tiles shown at double size (fixed street level)
  });

  test('K3: GPS-Sprung über 50 m in unter 3 s wird ignoriert', async ({ page, context }) => {
    await context.setGeolocation({ ...AUGARTEN, accuracy: 8 });
    await startGame(page);
    await expect.poll(async () => distanceM(await playerPosition(page), asLatLng(AUGARTEN))).toBeLessThan(1);

    await context.setGeolocation({ ...north(AUGARTEN, 120), accuracy: 8 });
    await page.waitForTimeout(1500);
    expect(distanceM(await playerPosition(page), asLatLng(AUGARTEN))).toBeLessThan(1);
  });

  test('K3: Bei Genauigkeit schlechter als 40 m erscheint „Suche GPS …“', async ({ page, context }) => {
    await context.setGeolocation({ ...AUGARTEN, accuracy: 8 });
    await startGame(page);
    await expect(page.getByTestId('gps-status')).toBeHidden();
    await context.setGeolocation({ ...north(AUGARTEN, 5), accuracy: 80 });
    await expect(page.getByTestId('gps-status')).toHaveText('Suche GPS …');
    await context.setGeolocation({ ...north(AUGARTEN, 6), accuracy: 10 });
    await expect(page.getByTestId('gps-status')).toBeHidden();
  });

  test('K4: Bildschirm-Wachhalten wird angefordert', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __wakeLockRequests: number }).__wakeLockRequests = 0;
      const fake = {
        request: async () => {
          (window as unknown as { __wakeLockRequests: number }).__wakeLockRequests++;
          const target = new EventTarget();
          return Object.assign(target, { released: false, type: 'screen', release: async () => undefined });
        },
      };
      Object.defineProperty(navigator, 'wakeLock', { value: fake, configurable: true });
    });
    await startGame(page);
    await expect(page.locator('html')).toHaveAttribute('data-wake-lock', 'on');
    expect(await page.evaluate(() => (window as unknown as { __wakeLockRequests: number }).__wakeLockRequests)).toBe(1);
  });
});
