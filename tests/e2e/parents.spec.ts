import { expect, test } from '@playwright/test';
import { openSettings, playerPosition, startGame } from './helpers';

test.describe('Elternbereich', () => {
  test('E1: falsche Antwort lässt den Elternbereich zu, richtige öffnet ihn', async ({ page }) => {
    await startGame(page);
    await page.getByRole('button', { name: 'Elternbereich' }).click();
    const gate = page.getByTestId('parent-gate');
    await expect(gate).toBeVisible();

    // 1 is never a valid product of two factors 3..9
    await gate.getByRole('button', { name: '1', exact: true }).click();
    await page.getByRole('button', { name: 'Bestätigen' }).click();
    await expect(gate).toBeVisible();
    await expect(page.getByTestId('settings')).toHaveCount(0);
    await expect(page.getByTestId('gate-display')).toHaveText(/^\s*$/);

    await gate.getByRole('button', { name: 'Schließen' }).click();
    await expect(gate).toHaveCount(0);

    await openSettings(page);
  });

  test('E2: Monster-Schalter ist sichtbar, AUS und gesperrt', async ({ page }) => {
    await startGame(page);
    await openSettings(page);
    const sw = page.getByRole('switch', { name: 'Monster' });
    await expect(sw).toBeVisible();
    await expect(sw).not.toBeChecked();
    await expect(sw).toBeDisabled();
    await expect(page.getByTestId('setting-monsters')).toContainText('Version 2');
  });

  test('K5 + N5: Testmodus mit Steuerkreuz, Einstellung und Position überstehen einen Neustart', async ({ page }) => {
    await startGame(page);
    await expect(page.getByTestId('dpad')).toBeHidden();
    await openSettings(page);
    await page.getByTestId('setting-testmode').click();
    await expect(page.getByRole('switch', { name: 'Testmodus' })).toBeChecked();
    await page.getByTestId('settings').getByRole('button', { name: 'Schließen' }).click();

    await expect(page.getByTestId('dpad')).toBeVisible();
    await expect(page.getByTestId('test-badge')).toBeVisible();
    await expect(page.getByTestId('gps-status')).toBeHidden();

    const start = await playerPosition(page);
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Nach oben' }).click();
    await page.getByRole('button', { name: 'Nach rechts' }).click();
    const moved = await playerPosition(page);
    expect(moved.lat).toBeGreaterThan(start.lat);
    expect(moved.lng).toBeGreaterThan(start.lng);

    await page.waitForTimeout(300); // let IndexedDB finish
    await page.reload();
    await page.getByRole('button', { name: 'Spielen' }).click();
    await expect(page.getByTestId('dpad')).toBeVisible();
    const restored = await playerPosition(page);
    expect(restored.lat).toBeCloseTo(moved.lat, 6);
    expect(restored.lng).toBeCloseTo(moved.lng, 6);
  });

  test('U2: Knöpfe sind mindestens 56 × 56 Pixel', async ({ page }) => {
    await startGame(page);
    await openSettings(page);
    await page.getByTestId('setting-testmode').click();
    await page.getByTestId('settings').getByRole('button', { name: 'Schließen' }).click();
    for (const btn of await page.locator('button:visible').all()) {
      const b = (await btn.boundingBox())!;
      expect(b.width, await btn.getAttribute('aria-label') ?? '').toBeGreaterThanOrEqual(56);
      expect(b.height).toBeGreaterThanOrEqual(56);
    }
  });
});
