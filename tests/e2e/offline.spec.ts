import { expect, test } from '@playwright/test';
import { isolateNetwork } from './helpers';

// N4 needs the real service worker (blocked in all other tests).
test.use({ serviceWorkers: 'allow' });

test('N4: App startet ohne Netz, schon geladene Gegend bleibt spielbar', async ({ page, context }) => {
  // context.route also sees requests made by the service worker
  const log = await isolateNetwork(context);
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.getByRole('button', { name: 'Spielen' }).click();
  await expect(page.locator('.resource-marker').first()).toBeVisible();
  const before = await page.locator('.resource-marker').count();
  await page.waitForTimeout(1500); // tiles land in the service worker cache
  expect(log.overpass.length).toBe(1);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Spielen' })).toBeVisible();
  await page.getByRole('button', { name: 'Spielen' }).click();
  await expect(page.getByTestId('map')).toBeVisible();
  await expect(page.locator('.resource-marker').first()).toBeVisible();
  expect(await page.locator('.resource-marker').count()).toBe(before);
  await expect(page.locator('.leaflet-tile-loaded').first()).toBeVisible();
  await expect(page.getByTestId('area-status')).toBeHidden();
  expect(log.overpass.length).toBe(1);
});
