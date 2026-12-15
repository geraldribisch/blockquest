import { expect, test, type Page } from '@playwright/test';
import { tapsNeeded } from '../../src/game/mining';
import { AUGARTEN, isolateNetwork, marker, mine, readSave, recordSpeech, seedSave, spoken } from './helpers';
import { findDay, inReach, resourcesOn, tappable } from './plan';

const HERE = { lat: AUGARTEN.latitude, lng: AUGARTEN.longitude };

async function startWith(page: Page, save: Record<string, unknown>, at = HERE) {
  await isolateNetwork(page);
  await page.goto('./');
  await seedSave(page, { version: 2, settings: {}, player: { position: at }, ...save });
  await page.reload();
  await page.getByRole('button', { name: 'Spielen' }).click();
}

function inv(items: Record<number, { id: string; count: number; dur?: number }>) {
  const out: unknown[] = Array(36).fill(null);
  for (const [i, s] of Object.entries(items)) out[Number(i)] = s;
  return out;
}

test.describe('Crafting', () => {
  test('C4: ohne Funde ist das Rezeptbuch leer, mit Holzstamm erscheint „Holzbretter“', async ({ page }) => {
    await startWith(page, {});
    await page.getByRole('button', { name: 'Rezepte' }).click();
    await expect(page.getByTestId('recipes').locator('.recipe')).toHaveCount(0);
    await expect(page.getByTestId('recipes')).toContainText('Sammle Blöcke');
    await page.getByTestId('recipes').getByRole('button', { name: 'Schließen' }).click();

    await startWith(page, { inventory: inv({ 0: { id: 'log', count: 1 } }), discovered: ['log'] });
    await page.getByRole('button', { name: 'Rezepte' }).click();
    await expect(page.getByTestId('recipe-planks')).toBeVisible();
    await expect(page.getByTestId('recipe-stick')).toHaveCount(0);
  });

  test('C1: was fehlt, ist rot markiert (Zutat und Werkbank); Antippen liest es vor', async ({ page }) => {
    await recordSpeech(page);
    await startWith(page, {
      inventory: inv({ 0: { id: 'planks', count: 3 }, 1: { id: 'stick', count: 1 } }),
      discovered: ['log', 'planks', 'stick'],
    });
    await page.getByRole('button', { name: 'Rezepte' }).click();
    const row = page.getByTestId('recipe-wood_pickaxe');
    await expect(row.locator('.item-chip[data-item="planks"]')).not.toHaveClass(/missing/);
    await expect(row.locator('.item-chip[data-item="stick"]')).toHaveClass(/missing/);
    await expect(row.locator('.station')).toHaveClass(/missing/);
    await expect(row.locator('img').first()).toBeVisible();
    await row.locator('.recipe-info').click();
    await expect.poll(async () => (await spoken(page)).join('|')).toContain('Es fehlt: 1 Stock, Werkbank');
  });

  test('C2: Herstellen mit einem Tipp – Zutaten weg, Ergebnis im Rucksack, Animation', async ({ page }) => {
    await startWith(page, { inventory: inv({ 0: { id: 'log', count: 2 } }), discovered: ['log'] });
    await page.getByRole('button', { name: 'Rezepte' }).click();
    const row = page.getByTestId('recipe-planks');
    await expect(row).toHaveClass(/craftable/);
    await row.getByRole('button', { name: 'Holzbretter herstellen' }).click();
    await expect(page.getByTestId('recipe-planks')).toHaveClass(/crafted/);
    await page.waitForTimeout(300);
    const s = await readSave(page);
    expect(s.inventory[0]).toEqual({ id: 'log', count: 1 });
    expect(s.inventory[1]).toEqual({ id: 'planks', count: 4 });
    // new recipes unlocked by the planks
    await expect(page.getByTestId('recipe-stick')).toBeVisible();
    await expect(page.getByTestId('recipe-workbench')).toBeVisible();
  });

  test('C2: Werkbank und Holzspitzhacke craften (Abnahme-Weg)', async ({ page }) => {
    await startWith(page, { inventory: inv({ 0: { id: 'log', count: 3 } }), discovered: ['log'] });
    await page.getByRole('button', { name: 'Rezepte' }).click();
    const craftBtn = (id: string, name: string) => page.getByTestId(`recipe-${id}`).getByRole('button', { name: `${name} herstellen` });
    for (let i = 0; i < 3; i++) await craftBtn('planks', 'Holzbretter').click();
    await craftBtn('stick', 'Stock').click();
    await craftBtn('workbench', 'Werkbank').click();
    await expect(page.getByTestId('recipe-wood_pickaxe')).toHaveClass(/craftable/);
    await craftBtn('wood_pickaxe', 'Holzspitzhacke').click();
    await page.waitForTimeout(300);
    const s = await readSave(page);
    const ids = s.inventory.filter(Boolean).map((x: { id: string }) => x.id);
    expect(ids).toContain('wood_pickaxe');
    expect(ids).toContain('workbench');
  });

  test('C3: mit Spitzhacke wird Stein schneller abgebaut, Haltbarkeit sinkt', async ({ page, context }) => {
    // Next to the palace in the park: "building" terrain -> stone.
    const palace = { lat: 48.22235, lng: 16.3727 };
    const p = findDay((t) => resourcesOn(t, palace).find((r) => (r.item === 'stone' || r.item === 'cobblestone') && !r.rare && inReach(r, palace) && tappable(r, palace)));
    await page.clock.setSystemTime(p.time);
    await context.setGeolocation({ latitude: palace.lat, longitude: palace.lng, accuracy: 5 });
    await startWith(page, { inventory: inv({ 4: { id: 'wood_pickaxe', count: 1, dur: 60 } }), discovered: ['planks'] }, palace);
    await marker(page, p.value.key).click();
    const target = page.getByTestId('mine-target');
    await expect(target).toHaveAttribute('data-total', String(tapsNeeded(p.value.item, 'wood_pickaxe')));
    expect(tapsNeeded(p.value.item, 'wood_pickaxe')).toBeLessThan(tapsNeeded(p.value.item, null));
    await expect(page.locator('.mine-tool')).toBeVisible();
    await mine(page);
    await page.waitForTimeout(300);
    const s = await readSave(page);
    expect(s.inventory[4]).toEqual({ id: 'wood_pickaxe', count: 1, dur: 59 });
  });
});

test.describe('Bauen', () => {
  const center = async (page: Page) => {
    const vp = page.viewportSize()!;
    return { x: vp.width / 2, y: vp.height / 2 - 120 };
  };

  async function longPress(page: Page, x: number, y: number) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.waitForTimeout(800);
    await page.mouse.up();
  }

  test('B1/B2/B3: Block bauen, stapeln, nach Neustart noch da, lange drücken nimmt ihn zurück', async ({ page }) => {
    await startWith(page, { inventory: inv({ 0: { id: 'dirt', count: 5 }, 1: { id: 'glass', count: 2 } }), selected: 0, discovered: ['dirt'] });
    await page.getByRole('button', { name: 'Bauen' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-build', 'on');
    const c = await center(page);
    await page.mouse.click(c.x, c.y);
    await page.getByTestId('hotbar').locator('.slot').nth(1).click();
    await page.mouse.click(c.x, c.y); // same cell -> stacked
    await page.waitForTimeout(300);
    let s = await readSave(page);
    const keys = Object.keys(s.placed);
    expect(keys).toHaveLength(1);
    expect(s.placed[keys[0]].blocks).toEqual(['dirt', 'glass']);
    expect(s.placed[keys[0]].label).toBe('Augarten');
    expect(s.inventory[0].count).toBe(4);
    expect(s.inventory[1].count).toBe(1);

    // B2: still there after a restart
    await page.reload();
    await page.getByRole('button', { name: 'Spielen' }).click();
    s = await readSave(page);
    expect(Object.keys(s.placed)).toEqual(keys);

    // B3: long press takes the top block back
    await page.getByRole('button', { name: 'Bauen' }).click();
    await longPress(page, c.x, c.y);
    await page.waitForTimeout(300);
    s = await readSave(page);
    expect(s.placed[keys[0]].blocks).toEqual(['dirt']);
    expect(s.inventory[1].count).toBe(2);
  });

  test('B1: ohne Block in der Hand wird nichts gebaut, Hinweis erscheint', async ({ page }) => {
    await startWith(page, { inventory: inv({ 0: { id: 'stick', count: 5 } }), selected: 0 });
    await page.getByRole('button', { name: 'Bauen' }).click();
    const c = await center(page);
    await page.mouse.click(c.x, c.y);
    await expect(page.getByTestId('hint')).toContainText('Wähle unten einen Block');
    expect(Object.keys((await readSave(page)).placed)).toHaveLength(0);
  });

  test('B3: weiter als 35 m entfernt lässt sich nichts zurücknehmen', async ({ page, context }) => {
    await startWith(page, { inventory: inv({ 0: { id: 'dirt', count: 5 } }), selected: 0 });
    await page.getByRole('button', { name: 'Bauen' }).click();
    const c = await center(page);
    await page.mouse.click(c.x, c.y);
    await page.getByRole('button', { name: 'Bauen' }).click();
    const placedKey = Object.keys((await readSave(page)).placed)[0];
    // walk 45 m south, then long-press on the block (now 50 m away, still on screen)
    await context.setGeolocation({ latitude: AUGARTEN.latitude - 45 / 111_195, longitude: AUGARTEN.longitude, accuracy: 5 });
    await page.waitForTimeout(3500);
    const vp = page.viewportSize()!;
    const mpp = 0.398;
    await longPress(page, vp.width / 2, vp.height / 2 - (45 + 6) / mpp);
    await expect(page.getByTestId('hint')).toContainText('Zu weit weg');
    expect(Object.keys((await readSave(page)).placed)).toEqual([placedKey]);
  });

  test('B4: „Meine Bauwerke“ mit Ort und Datum, Antippen zeigt es auf der Karte', async ({ page }) => {
    await startWith(page, { inventory: inv({ 0: { id: 'stonebrick', count: 10 } }), selected: 0 });
    await page.getByRole('button', { name: 'Bauen' }).click();
    const c = await center(page);
    for (const dx of [0, 60, 120]) await page.mouse.click(c.x - 60 + dx, c.y);
    await page.getByRole('button', { name: 'Bauen' }).click();
    await page.getByRole('button', { name: 'Meine Bauwerke' }).click();
    const rows = page.getByTestId('structure');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Augarten');
    await expect(rows.first()).toContainText('3 Blöcke');
    await expect(rows.first()).toContainText(new Date().toLocaleDateString('de-AT', { day: 'numeric', month: 'numeric', year: 'numeric' }));
    await rows.first().click();
    await expect(page.locator('.show-ring')).toBeVisible();
    await page.getByRole('button', { name: 'Zurück zur Figur' }).click();
    await expect(page.locator('.show-ring')).toHaveCount(0);
  });

  test('Kiste: bauen, Sachen hineinlegen, beim Abbauen kommt alles zurück', async ({ page }) => {
    await startWith(page, { inventory: inv({ 0: { id: 'chest', count: 1 }, 1: { id: 'sand', count: 20 } }), selected: 0 });
    await page.getByRole('button', { name: 'Bauen' }).click();
    const c = await center(page);
    await page.mouse.click(c.x, c.y);
    await page.mouse.click(c.x, c.y); // tapping the chest opens it
    const chest = page.getByTestId('chest');
    await expect(chest).toBeVisible();
    await expect(page.getByTestId('chest-slots').locator('.slot')).toHaveCount(27);
    await page.getByTestId('chest-inventory').locator('.slot[data-item="sand"]').click();
    await expect(page.getByTestId('chest-slots').locator('.slot[data-item="sand"]')).toBeVisible();
    await chest.getByRole('button', { name: 'Schließen' }).click();
    await page.waitForTimeout(200);
    let s = await readSave(page);
    const key = Object.keys(s.placed)[0];
    expect(s.chests[key][0]).toEqual({ id: 'sand', count: 20 });

    await longPress(page, c.x, c.y);
    await page.waitForTimeout(300);
    s = await readSave(page);
    expect(s.placed).toEqual({});
    expect(s.chests).toEqual({});
    const ids = s.inventory.filter(Boolean).map((x: { id: string; count: number }) => `${x.id}:${x.count}`);
    expect(ids).toEqual(expect.arrayContaining(['chest:1', 'sand:20']));
  });

  test('C1: Werkbank auf der Karte in 35 m zählt als vorhanden', async ({ page }) => {
    await startWith(page, {
      inventory: inv({ 0: { id: 'workbench', count: 1 }, 1: { id: 'planks', count: 3 }, 2: { id: 'stick', count: 2 } }),
      selected: 0,
      discovered: ['planks', 'stick'],
    });
    await page.getByRole('button', { name: 'Bauen' }).click();
    const c = await center(page);
    await page.mouse.click(c.x, c.y);
    await page.getByRole('button', { name: 'Bauen' }).click();
    await page.getByRole('button', { name: 'Rezepte' }).click();
    await expect(page.getByTestId('recipe-wood_pickaxe').locator('.station')).not.toHaveClass(/missing/);
    await expect(page.getByTestId('recipe-wood_pickaxe')).toHaveClass(/craftable/);
  });
});
