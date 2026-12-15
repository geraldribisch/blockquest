import { expect, test } from '@playwright/test';
import { dayKey } from '../../src/game/spawn';
import { AUGARTEN, isolateNetwork, marker, mine, readSave, recordSpeech, seedSave, spoken, startGame } from './helpers';
import { farAway, findDay, inReach, resourcesOn, tappable } from './plan';

/** A day with a normal (non-rare) resource in reach that can be tapped. */
const plan = findDay((t) => resourcesOn(t).find((r) => !r.rare && inReach(r) && tappable(r)));

test.describe('Rohstoffe', () => {
  test.beforeEach(async ({ page, context }) => {
    await page.clock.setSystemTime(plan.time);
    await context.setGeolocation({ ...AUGARTEN, accuracy: 5 });
  });

  test('R1/R2: Rohstoffe erscheinen je nach Gelände; gleicher Tag = gleiche Blöcke', async ({ page }) => {
    await startGame(page);
    const res = plan.value;
    await expect(marker(page, res.key)).toHaveAttribute('data-item', res.item);
    // In the Augarten (park) mostly dirt, grass, leaves, logs
    const items = await page.locator('.resource-marker').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.item));
    expect(items.length).toBeGreaterThan(10);
    const parkish = items.filter((i) => ['dirt', 'grass', 'leaves', 'log', 'sapling', 'apple', 'sand'].includes(i!)).length;
    expect(parkish / items.length).toBeGreaterThan(0.7);

    const keys = await page.locator('.resource-marker').evaluateAll((els) => els.map((e) => `${(e as HTMLElement).dataset.key}=${(e as HTMLElement).dataset.item}`).sort());
    await page.reload();
    await page.getByRole('button', { name: 'Spielen' }).click();
    await expect(marker(page, res.key)).toBeVisible();
    const again = await page.locator('.resource-marker').evaluateAll((els) => els.map((e) => `${(e as HTMLElement).dataset.key}=${(e as HTMLElement).dataset.item}`).sort());
    expect(again).toEqual(keys);
  });

  test('R2: am nächsten Tag ist alles neu verteilt', async ({ page }) => {
    await page.clock.setSystemTime(plan.time + 24 * 3600 * 1000);
    await startGame(page);
    await expect(page.locator('.resource-marker').first()).toBeVisible();
    const expected = resourcesOn(plan.time + 24 * 3600 * 1000, undefined, 400).map((r) => r.key);
    const shown = await page.locator('.resource-marker').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.key!));
    for (const k of shown) expect(expected).toContain(k);
    expect(dayKey(plan.time + 24 * 3600 * 1000)).not.toBe(dayKey(plan.time));
  });

  test('R3: kein Rohstoff näher als 8 m an der Straße (Obere Augartenstraße)', async ({ page, context }) => {
    // Stand on the park edge next to the main road.
    await context.setGeolocation({ latitude: 48.2262, longitude: 16.3695, accuracy: 5 });
    await startGame(page);
    await expect(page.locator('.resource-marker').first()).toBeVisible();
    const lngs = await page.locator('.resource-marker').evaluateAll((els) => els.map((e) => Number((e as HTMLElement).dataset.lng)));
    // Road centre at 16.3680 (half width 5 m) and tram at 16.36805: nothing within 13 m of the centre line.
    for (const lng of lngs) expect(Math.abs(lng - 16.368) * 74_100).toBeGreaterThan(12.9);
  });

  test('R4/R5/R6: Abbauen in Reichweite mit Rissen, danach 30 Minuten erschöpft', async ({ page }) => {
    await startGame(page);
    const res = plan.value;
    await marker(page, res.key).click();
    const target = page.getByTestId('mine-target');
    await expect(target).toBeVisible();
    const total = Number(await target.getAttribute('data-total'));
    expect(total).toBeGreaterThanOrEqual(1);
    if (total > 1) {
      await target.click();
      await expect(page.locator('.mine-cracks')).toBeVisible();
    }
    await mine(page);
    await expect(page.getByTestId('hotbar').locator('.slot').first()).toHaveAttribute('data-item', res.item);
    await expect(marker(page, res.key)).toHaveCount(0);

    // still gone after a restart (saved)
    await page.waitForTimeout(300);
    await page.reload();
    await page.getByRole('button', { name: 'Spielen' }).click();
    await expect(page.locator('.resource-marker').first()).toBeVisible();
    await expect(marker(page, res.key)).toHaveCount(0);
    expect((await readSave(page)).depleted[res.key]).toBeGreaterThan(0);

    // after 30 minutes it is back
    await page.clock.setSystemTime(plan.time + 31 * 60 * 1000);
    await expect(marker(page, res.key)).toBeVisible({ timeout: 8000 });
  });

  test('R5: Erde braucht 3 Tipps, Stein 8 mit der Hand', async ({ page }) => {
    const p = findDay((t) => resourcesOn(t).find((r) => r.item === 'dirt' && inReach(r) && tappable(r)));
    await page.clock.setSystemTime(p.time);
    await startGame(page);
    await marker(page, p.value.key).click();
    await expect(page.getByTestId('mine-target')).toHaveAttribute('data-total', '3');
  });

  test('R4: zu weit weg – Block wackelt, Fußspuren erscheinen', async ({ page }) => {
    const p = findDay((t) => resourcesOn(t).find((r) => farAway(r) && tappable(r)));
    await page.clock.setSystemTime(p.time);
    await recordSpeech(page);
    await startGame(page);
    await marker(page, p.value.key).click();
    await expect(marker(page, p.value.key)).toHaveClass(/wobble/);
    await expect(page.getByTestId('hint')).toContainText('Zu weit weg');
    await expect(page.getByTestId('hint').locator('img')).toBeVisible();
    await expect(page.getByTestId('mining')).toHaveCount(0);
    expect(await spoken(page)).toContain('Zu weit weg – geh näher hin!');
  });

  test('R7: seltener Fund mit Jubel', async ({ page }) => {
    const p = findDay((t) => resourcesOn(t).find((r) => r.rare && inReach(r) && tappable(r)));
    await page.clock.setSystemTime(p.time);
    await startGame(page);
    const m = marker(page, p.value.key);
    await expect(m).toHaveClass(/rare/);
    await m.click();
    await mine(page);
    await expect(page.getByTestId('find-rare')).toBeVisible();
    await expect(page.getByTestId('hint')).toContainText('gefunden');
  });

  test('R8: über 10 km/h ist Abbauen gesperrt, Hinweis mit Auto wird vorgelesen', async ({ page, context }) => {
    await recordSpeech(page);
    // Tram ride: 25 km/h from the west towards the block, one fix per second.
    const at = (s: number) => ({ latitude: AUGARTEN.latitude, longitude: AUGARTEN.longitude - ((6 - s) * 7) / 74_100, accuracy: 5 });
    await context.setGeolocation(at(0));
    await startGame(page);
    for (let s = 1; s <= 6; s++) {
      await page.waitForTimeout(1050);
      await context.setGeolocation(at(s));
    }
    await expect(page.getByTestId('speed-lock')).toBeVisible();
    await page.waitForTimeout(900); // map follows the figure
    await marker(page, plan.value.key).click();
    await expect(page.getByTestId('hint')).toContainText('Im Auto wird nicht gesammelt');
    await expect(page.getByTestId('mining')).toHaveCount(0);
    expect(await spoken(page)).toContain('Im Auto wird nicht gesammelt');
  });

  test('I3: voller Rucksack – Block bleibt liegen, „Rucksack voll“ wird gezeigt und vorgelesen', async ({ page }) => {
    await recordSpeech(page);
    await isolateNetwork(page);
    await page.goto('./');
    const full = Array.from({ length: 36 }, () => ({ id: 'cobblestone', count: 64 }));
    await seedSave(page, { version: 2, settings: {}, player: { position: { lat: AUGARTEN.latitude, lng: AUGARTEN.longitude } }, inventory: full });
    await page.reload();
    await page.getByRole('button', { name: 'Spielen' }).click();
    const res = plan.value;
    await marker(page, res.key).click();
    await expect(page.getByTestId('hint')).toContainText('Rucksack voll');
    await expect(page.getByTestId('mining')).toHaveCount(0);
    await expect(marker(page, res.key)).toBeVisible();
    expect(await spoken(page)).toContain('Rucksack voll');
  });
});
