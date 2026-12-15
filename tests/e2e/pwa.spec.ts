import { expect, test } from '@playwright/test';
import { isolateNetwork } from './helpers';

test('PWA: Manifest mit Hochformat und Icons ist eingebunden', async ({ page, request }) => {
  await isolateNetwork(page);
  await page.goto('./');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();
  const manifest = await (await request.get(new URL(href!, page.url()).href)).json();
  expect(manifest.orientation).toBe('portrait');
  expect(manifest.display).toBe('standalone');
  expect(manifest.start_url).toBe('/blockquest/');
  expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
});

test('Keine externen Anfragen außer Kartenkacheln und OpenStreetMap-Daten', async ({ page }) => {
  const log = await isolateNetwork(page);
  await page.goto('./');
  await page.getByRole('button', { name: 'Spielen' }).click();
  await page.waitForTimeout(1500);
  expect(log.blocked).toEqual([]);
});
