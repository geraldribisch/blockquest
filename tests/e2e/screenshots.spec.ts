import { expect, test, type Page } from '@playwright/test';
import { AUGARTEN, isolateNetwork, marker, openSettings, seedSave } from './helpers';
import { farAway, findDay, inReach, resourcesOn, tappable } from './plan';

/** Phone-format screenshots of every screen for visual review (written to screenshots/, not committed). */
const HERE = { lat: AUGARTEN.latitude, lng: AUGARTEN.longitude };
const shot = (page: Page, name: string) => page.screenshot({ path: `screenshots/${name}.png` });
/** Freezes the find celebration in its middle so it can be photographed. */
const freezeFind = (page: Page) =>
  page.addStyleTag({ content: '.find { animation-delay: -0.5s !important; animation-play-state: paused !important; }' });

test('Screenshots: Start, Elternbereich, Testmodus', async ({ page }) => {
  await isolateNetwork(page);
  await page.goto('./');
  await shot(page, '01-start');
  await page.getByRole('button', { name: 'Spielen' }).click();
  await page.waitForTimeout(1200);
  await shot(page, '02-map');

  await page.getByRole('button', { name: 'Elternbereich' }).click();
  await shot(page, '03-gate');
  await page.getByTestId('parent-gate').getByRole('button', { name: 'Schließen' }).click();

  await openSettings(page);
  await shot(page, '04-settings');
  await page.getByTestId('btn-reset').click();
  await shot(page, '05-reset-confirm');
  await page.getByTestId('reset-no').click();
  await page.getByTestId('setting-testmode').click();
  await page.getByTestId('settings').getByRole('button', { name: 'Schließen' }).click();
  await page.waitForTimeout(600);
  await shot(page, '06-testmode');
  await expect(page.getByTestId('dpad')).toBeVisible();
});

test('Screenshot „Suche GPS …“', async ({ page, context }) => {
  await context.setGeolocation({ latitude: 48.2262, longitude: 16.3755, accuracy: 120 });
  await isolateNetwork(page);
  await page.goto('./');
  await page.getByRole('button', { name: 'Spielen' }).click();
  await expect(page.getByTestId('gps-status')).toHaveText('Suche GPS …');
  await shot(page, '07-searching');
});

test('Screenshots: Abbauen, Fund, zu weit weg', async ({ page }) => {
  const p = findDay((t) => {
    const rs = resourcesOn(t);
    const near = rs.find((r) => !r.rare && inReach(r) && tappable(r));
    const far = rs.find((r) => farAway(r) && tappable(r));
    return near && far && { near, far };
  });
  await page.clock.setSystemTime(p.time);
  await isolateNetwork(page);
  await page.goto('./');
  await page.getByRole('button', { name: 'Spielen' }).click();
  await marker(page, p.value.far.key).click();
  await shot(page, '08-too-far');
  await marker(page, p.value.near.key).click();
  const target = page.getByTestId('mine-target');
  await target.click();
  await shot(page, '09-mining');
  const total = Number(await target.getAttribute('data-total'));
  await freezeFind(page);
  for (let i = 1; i < total; i++) await target.click();
  await expect(page.getByTestId('find')).toBeVisible();
  await shot(page, '10-find');
});

test('Screenshot: seltener Fund', async ({ page }) => {
  const p = findDay((t) => resourcesOn(t).find((r) => r.rare && inReach(r) && tappable(r)));
  await page.clock.setSystemTime(p.time);
  await isolateNetwork(page);
  await page.goto('./');
  await page.getByRole('button', { name: 'Spielen' }).click();
  await shot(page, '11-rare-on-map');
  await marker(page, p.value.key).click();
  const target = page.getByTestId('mine-target');
  const total = Number(await target.getAttribute('data-total'));
  await freezeFind(page);
  for (let i = 0; i < total; i++) await target.click();
  await expect(page.getByTestId('find-rare')).toBeVisible();
  await shot(page, '12-find-rare');
});

test('Screenshots: Rucksack, Rezepte, Bauen, Bauwerke, Kiste', async ({ page }) => {
  await isolateNetwork(page);
  await page.goto('./');
  const inv: unknown[] = Array(36).fill(null);
  [
    ['stonebrick', 30], ['glass', 10], ['planks', 7], ['log', 2], ['chest', 2],
    ['stick', 1], ['coal', 3], ['wood_pickaxe', 1], ['stone_axe', 1],
  ].forEach(([id, count], i) => (inv[i] = { id, count }));
  inv[12] = { id: 'diamond', count: 3 };
  inv[20] = { id: 'iron_ingot', count: 5 };
  await seedSave(page, {
    version: 2, settings: {}, player: { position: HERE }, inventory: inv, selected: 0,
    discovered: ['log', 'planks', 'stick', 'coal', 'sand', 'cobblestone', 'stone', 'wheat', 'diamond'],
  });
  await page.reload();
  await page.getByRole('button', { name: 'Spielen' }).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Rucksack', exact: true }).click();
  await shot(page, '13-inventory');
  await page.getByTestId('inventory').getByRole('button', { name: 'Schließen' }).click();
  await page.getByRole('button', { name: 'Rezepte', exact: true }).click();
  await page.waitForTimeout(200);
  await shot(page, '14-recipes');
  await page.getByTestId('recipes').getByRole('button', { name: 'Schließen' }).click();

  await page.getByRole('button', { name: 'Bauen' }).click();
  const vp = page.viewportSize()!;
  const cx = vp.width / 2;
  const cy = vp.height / 2 - 120;
  for (let i = -2; i <= 2; i++)
    for (const j of [-2, 2]) {
      await page.mouse.click(cx + i * 60, cy + j * 60);
      await page.mouse.click(cx + j * 60, cy + i * 60);
    }
  await page.getByTestId('hotbar').locator('.slot').nth(1).click();
  await page.mouse.click(cx, cy);
  await page.mouse.click(cx, cy);
  await page.getByTestId('hotbar').locator('.slot').nth(4).click();
  await page.mouse.click(cx + 60, cy + 180);
  await page.waitForTimeout(400);
  await shot(page, '15-build');
  await page.mouse.click(cx + 60, cy + 180);
  await expect(page.getByTestId('chest')).toBeVisible();
  await shot(page, '16-chest');
  await page.getByTestId('chest').getByRole('button', { name: 'Schließen' }).click();
  await page.getByRole('button', { name: 'Bauen' }).click();
  await page.waitForTimeout(600);
  await shot(page, '17-built');
  await page.getByRole('button', { name: 'Meine Bauwerke' }).click();
  await shot(page, '18-structures');
});
