import { expect, test } from '@playwright/test';
import { isolateNetwork, openSettings } from './helpers';

/** Phone-format screenshots for visual review (written to screenshots/, not committed). */
test('Screenshots im Handy-Format', async ({ page }) => {
  await isolateNetwork(page);
  await page.goto('./');
  await page.screenshot({ path: 'screenshots/01-start.png' });
  await page.getByRole('button', { name: 'Spielen' }).click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'screenshots/02-map.png' });

  await page.getByRole('button', { name: 'Elternbereich' }).click();
  await page.screenshot({ path: 'screenshots/03-gate.png' });
  await page.getByTestId('parent-gate').getByRole('button', { name: 'Schließen' }).click();

  await openSettings(page);
  await page.screenshot({ path: 'screenshots/04-settings.png' });
  await page.getByTestId('setting-testmode').click();
  await page.getByTestId('settings').getByRole('button', { name: 'Schließen' }).click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'screenshots/05-testmode.png' });
  await expect(page.getByTestId('dpad')).toBeVisible();
});

test('Screenshot „Suche GPS …“', async ({ page, context }) => {
  await context.setGeolocation({ latitude: 48.2262, longitude: 16.3755, accuracy: 120 });
  await isolateNetwork(page);
  await page.goto('./');
  await page.getByRole('button', { name: 'Spielen' }).click();
  await expect(page.getByTestId('gps-status')).toHaveText('Suche GPS …');
  await page.screenshot({ path: 'screenshots/06-searching.png' });
});
