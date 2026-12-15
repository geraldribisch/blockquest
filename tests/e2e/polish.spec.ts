import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { AUGARTEN, isolateNetwork, marker, openSettings, readSave, recordSpeech, seedSave, spoken, startGame } from './helpers';
import { findDay, inReach, resourcesOn, tappable } from './plan';

const HERE = { lat: AUGARTEN.latitude, lng: AUGARTEN.longitude };
const plan = findDay((t) => resourcesOn(t).find((r) => !r.rare && inReach(r) && tappable(r) && r.item !== 'sapling' && r.item !== 'apple'));

async function startWith(page: Page, save: Record<string, unknown>) {
  await isolateNetwork(page);
  await page.goto('./');
  await seedSave(page, { version: 2, settings: {}, player: { position: HERE }, ...save });
  await page.reload();
  await page.getByRole('button', { name: 'Spielen' }).click();
}

function fullInventory() {
  const inv: unknown[] = Array(36).fill(null);
  ['log', 'planks', 'stick', 'dirt', 'sand', 'coal', 'chest', 'wood_pickaxe', 'glass'].forEach((id, i) => {
    inv[i] = { id, count: id.includes('_') || id === 'chest' ? 1 : 10 };
  });
  inv[12] = { id: 'diamond', count: 3 };
  return inv;
}

/** U2: every visible button is at least 56 × 56 px and at least 8 px away from its neighbours. */
async function checkTouchTargets(page: Page, where: string) {
  // With a window open only its buttons count (the HUD behind it cannot be reached).
  const overlays = page.locator('.overlay');
  const scope = (await overlays.count()) ? overlays.last() : page.locator('body');
  const rects = await scope.locator('button:visible').evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { label: e.getAttribute('aria-label') ?? e.textContent ?? '', x: r.x, y: r.y, w: r.width, h: r.height };
    }),
  );
  expect(rects.length, where).toBeGreaterThan(0);
  for (const r of rects) {
    expect(r.w, `${where}: ${r.label} width`).toBeGreaterThanOrEqual(56);
    expect(r.h, `${where}: ${r.label} height`).toBeGreaterThanOrEqual(56);
  }
  for (let i = 0; i < rects.length; i++)
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      const gapX = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
      const gapY = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
      expect(Math.max(gapX, gapY), `${where}: gap between "${a.label}" and "${b.label}"`).toBeGreaterThanOrEqual(7.5);
    }
}

test.describe('Bedienung (U1–U3)', () => {
  test('U1: Hauptfunktionen sind Symbole ohne Text und werden beim Antippen vorgelesen', async ({ page }) => {
    await recordSpeech(page);
    await startWith(page, { inventory: fullInventory() });
    for (const name of ['Rezepte', 'Bauen', 'Meine Bauwerke', 'Rucksack', 'Elternbereich']) {
      const b = page.getByRole('button', { name, exact: true });
      await expect(b.locator('img')).toBeVisible();
      expect((await b.innerText()).trim()).toBe('');
    }
    await page.getByRole('button', { name: 'Rucksack', exact: true }).click();
    await page.getByTestId('inventory').getByRole('button', { name: 'Schließen' }).click();
    await page.getByRole('button', { name: 'Rezepte', exact: true }).click();
    await page.getByTestId('recipes').getByRole('button', { name: 'Schließen' }).click();
    await page.getByTestId('hotbar').locator('.slot').nth(1).click();
    const said = await spoken(page);
    expect(said).toEqual(expect.arrayContaining(['Rucksack', 'Rezepte', 'Holzbretter']));
  });

  test('U2: alle Knöpfe mind. 56 × 56 px mit mind. 8 px Abstand – auf allen Bildschirmen', async ({ page }) => {
    await page.clock.setSystemTime(plan.time);
    await startWith(page, { inventory: fullInventory(), discovered: ['log', 'planks', 'stick', 'coal', 'sand', 'diamond'] });
    await checkTouchTargets(page, 'Karte');
    await page.getByRole('button', { name: 'Rucksack', exact: true }).click();
    await checkTouchTargets(page, 'Rucksack');
    await page.getByTestId('inventory').getByRole('button', { name: 'Schließen' }).click();
    await page.getByRole('button', { name: 'Rezepte', exact: true }).click();
    await checkTouchTargets(page, 'Rezepte');
    await page.getByTestId('recipes').getByRole('button', { name: 'Schließen' }).click();
    await page.getByRole('button', { name: 'Meine Bauwerke' }).click();
    await page.getByTestId('structures').getByRole('button', { name: 'Schließen' }).click();
    await marker(page, plan.value.key).click();
    await checkTouchTargets(page, 'Abbauen');
    await page.getByTestId('mining').getByRole('button', { name: 'Schließen' }).click();
    // chest
    await page.getByRole('button', { name: 'Bauen' }).click();
    await page.getByTestId('hotbar').locator('.slot').nth(6).click();
    const vp = page.viewportSize()!;
    await page.mouse.click(vp.width / 2, vp.height / 2 - 120);
    await checkTouchTargets(page, 'Bau-Modus');
    await page.mouse.click(vp.width / 2, vp.height / 2 - 120);
    await checkTouchTargets(page, 'Kiste');
    await page.getByTestId('chest').getByRole('button', { name: 'Schließen' }).click();
    await page.getByRole('button', { name: 'Bauen' }).click();
    await page.getByRole('button', { name: 'Meine Bauwerke' }).click();
    await checkTouchTargets(page, 'Bauwerke');
    await page.getByTestId('structures').getByRole('button', { name: 'Schließen' }).click();
    await page.getByRole('button', { name: 'Elternbereich' }).click();
    await checkTouchTargets(page, 'Rechenaufgabe');
    await page.getByTestId('parent-gate').getByRole('button', { name: 'Schließen' }).click();
    await openSettings(page);
    await checkTouchTargets(page, 'Einstellungen');
  });

  test('U3: Abbauen unterbrechen kostet nichts – der Fortschritt bleibt', async ({ page }) => {
    await page.clock.setSystemTime(plan.time);
    await startGame(page);
    await marker(page, plan.value.key).click();
    const target = page.getByTestId('mine-target');
    const total = Number(await target.getAttribute('data-total'));
    test.skip(total < 3, 'block too soft for this check');
    await target.click();
    await target.click();
    await page.getByTestId('mining').getByRole('button', { name: 'Schließen' }).click();
    await marker(page, plan.value.key).click();
    await expect(page.getByTestId('mine-target')).toHaveAttribute('data-taps', '2');
  });
});

test.describe('Ton und Vorlesen (E3)', () => {
  test('Vorlesen nutzt Deutsch (Österreich); Schalter AUS = still', async ({ page }) => {
    await recordSpeech(page);
    await startWith(page, { inventory: fullInventory() });
    await page.getByRole('button', { name: 'Rucksack', exact: true }).click();
    await page.getByTestId('inventory').getByRole('button', { name: 'Schließen' }).click();
    const langs = await page.evaluate(() => (window as unknown as { __langs: string[] }).__langs);
    expect(langs[0]).toBe('de-AT');

    await openSettings(page);
    await page.getByTestId('setting-speech').click();
    await expect(page.getByRole('switch', { name: 'Vorlesen' })).not.toBeChecked();
    await page.getByTestId('settings').getByRole('button', { name: 'Schließen' }).click();
    const before = (await spoken(page)).length;
    await page.getByRole('button', { name: 'Rezepte', exact: true }).click();
    await page.getByTestId('recipes').getByRole('button', { name: 'Schließen' }).click();
    expect((await spoken(page)).length).toBe(before);
    await page.waitForTimeout(300);
    expect((await readSave(page)).settings.speech).toBe(false);
  });

  test('Klänge beim Spielen; Schalter Ton AUS = keine Klänge', async ({ page }) => {
    await page.clock.setSystemTime(plan.time);
    await startGame(page);
    await marker(page, plan.value.key).click();
    await page.getByTestId('mine-target').click();
    await expect(page.locator('html')).toHaveAttribute('data-last-sound', /tap|break|pickup/);
    await page.getByTestId('mining').getByRole('button', { name: 'Schließen' }).click();

    await openSettings(page);
    await page.getByTestId('setting-sound').click();
    await page.getByTestId('settings').getByRole('button', { name: 'Schließen' }).click();
    await page.evaluate(() => delete document.documentElement.dataset.lastSound);
    await page.getByRole('button', { name: 'Rucksack', exact: true }).click();
    await expect(page.getByTestId('inventory')).toBeVisible();
    expect(await page.locator('html').getAttribute('data-last-sound')).toBeNull();
  });
});

test.describe('Spielstand sichern (E4)', () => {
  test('Export als Datei und Import', async ({ page }) => {
    await startWith(page, { inventory: fullInventory(), discovered: ['log'] });
    await openSettings(page);
    const download = page.waitForEvent('download');
    await page.getByTestId('btn-export').click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^blockquest-spielstand-\d{4}-\d{2}-\d{2}\.json$/);
    const path = await file.path();
    const json = JSON.parse(readFileSync(path, 'utf8'));
    expect(json.kind).toBe('blockquest-save');
    expect(json.save.inventory[12]).toEqual({ id: 'diamond', count: 3 });

    // change something, then import the file again
    await page.getByTestId('settings').getByRole('button', { name: 'Schließen' }).click();
    await page.getByRole('button', { name: 'Rucksack', exact: true }).click();
    await page.getByTestId('inv-backpack').locator('.slot').nth(3).click();
    await page.getByTestId('inv-backpack').locator('.slot').nth(10).click();
    await page.getByTestId('inventory').getByRole('button', { name: 'Schließen' }).click();
    await openSettings(page);
    await page.getByTestId('import-file').setInputFiles(path);
    await expect(page.getByTestId('backup-status')).toHaveText('Spielstand geladen.');
    await page.waitForTimeout(300);
    expect((await readSave(page)).inventory[12]).toEqual({ id: 'diamond', count: 3 });

    // a wrong file changes nothing
    await page.getByTestId('import-file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
    await expect(page.getByTestId('backup-status')).toContainText('keine BlockQuest-Sicherung');
    expect((await readSave(page)).inventory[12]).toEqual({ id: 'diamond', count: 3 });
  });

  test('Zurücksetzen nur nach Bestätigung', async ({ page }) => {
    await startWith(page, { inventory: fullInventory() });
    await openSettings(page);
    await page.getByTestId('btn-reset').click();
    await expect(page.getByTestId('reset-confirm')).toBeVisible();
    await page.getByTestId('reset-no').click();
    await expect(page.getByTestId('reset-confirm')).toHaveCount(0);
    expect((await readSave(page)).inventory[0]).not.toBeNull();

    await page.getByTestId('btn-reset').click();
    await page.getByTestId('reset-yes').click();
    await expect(page.getByTestId('backup-status')).toHaveText('Neues Spiel gestartet.');
    await page.waitForTimeout(300);
    const s = await readSave(page);
    expect(s.inventory.every((x: unknown) => x === null)).toBe(true);
    await page.getByTestId('settings').getByRole('button', { name: 'Schließen' }).click();
    await expect(page.getByTestId('hotbar').locator('.slot[data-item]')).toHaveCount(0);
  });
});

test.describe('Qualität (N1–N3)', () => {
  test('N1: Spielbereit in unter 3 s', async ({ page }) => {
    await isolateNetwork(page);
    const t0 = Date.now();
    await page.goto('./');
    await page.getByRole('button', { name: 'Spielen' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
    expect(Date.now() - t0).toBeLessThan(3000);
  });

  test('N2: GPS höchstens 1× pro Sekunde und aus, wenn die App im Hintergrund ist', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __watch: number; __clear: number; __opts: PositionOptions | undefined };
      w.__watch = 0;
      w.__clear = 0;
      const geo = navigator.geolocation;
      const watch = geo.watchPosition.bind(geo);
      const clear = geo.clearWatch.bind(geo);
      geo.watchPosition = (ok, err, opts) => {
        w.__watch++;
        w.__opts = opts;
        return watch(ok, err, opts);
      };
      geo.clearWatch = (id) => {
        w.__clear++;
        clear(id);
      };
    });
    await startGame(page);
    const opts = await page.evaluate(() => (window as unknown as { __opts: PositionOptions }).__opts);
    expect(opts.maximumAge).toBeGreaterThanOrEqual(1000);
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(await page.evaluate(() => (window as unknown as { __clear: number }).__clear)).toBe(1);
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(await page.evaluate(() => (window as unknown as { __watch: number }).__watch)).toBe(2);
  });

  test('N3: sparsame Kartenkacheln (Zoom-17-Kacheln doppelt groß, nur was sichtbar ist)', async ({ page }) => {
    const tiles: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('tile.openstreetmap.org')) tiles.push(r.url());
    });
    await startWith(page, { settings: { testMode: true } });
    await page.waitForTimeout(800);
    const start = tiles.length;
    expect(start).toBeLessThanOrEqual(12);
    // walk ~150 m east with the d-pad
    const right = page.getByRole('button', { name: 'Nach rechts' });
    for (let i = 0; i < 38; i++) await right.click();
    await page.waitForTimeout(800);
    expect(tiles.every((u) => /\/17\/\d+\/\d+\.png$/.test(u))).toBe(true);
    // ~150 m with a 165 m wide view: only a few new tiles (each ~200 m wide)
    expect(new Set(tiles).size - start).toBeLessThanOrEqual(8);
  });
});
