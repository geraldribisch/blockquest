import { BLOCKS } from '../assets/blocks';
import { ICON_BOOK, ICON_HAMMER } from '../assets/icons';
import { recipeStatus, type Recipe, type RecipeStatus, type Station } from '../game/crafting';
import type { Inventory } from '../game/inventory';
import { itemName } from '../game/items';
import { h, icon, iconButton } from './dom';
import { openPanel } from './panel';
import { itemChip } from './slot';

export interface RecipeContext {
  recipes(): Recipe[];
  inventory(): Inventory;
  stations(): Set<Station>;
  craft(r: Recipe): boolean;
  say(t: string): void;
  sound(name: 'craft' | 'nope' | 'click'): void;
}

/** Spoken explanation of what is missing (U1). */
export function missingText(st: RecipeStatus): string {
  const parts = st.ingredients.filter((i) => !i.ok).map((i) => `${i.need - i.have} ${itemName(i.id)}`);
  if (!st.stationOk && st.recipe.needs) parts.push(itemName(st.recipe.needs));
  if (parts.length) return `${itemName(st.recipe.result)}. Es fehlt: ${parts.join(', ')}`;
  if (!st.fits) return 'Rucksack voll';
  return itemName(st.recipe.result);
}

/**
 * C1/C2: recipe book with pictures. Every unlocked recipe is one row:
 * result = ingredients (+ workbench/furnace). Missing things are red. One tap on the hammer crafts.
 */
export function showRecipes(root: HTMLElement, ctx: RecipeContext): void {
  const { body } = openPanel(root, { sprite: ICON_BOOK, title: 'Rezepte', testId: 'recipes', className: 'wide-panel' });
  const list = h('div', { class: 'recipe-list' });
  body.append(list);

  const render = () => {
    const recipes = ctx.recipes();
    if (!recipes.length) {
      list.replaceChildren(
        h('div', { class: 'empty-note' }, icon(BLOCKS.log, 48), icon(BLOCKS.stone, 48), h('p', {}, 'Sammle Blöcke, dann erscheinen hier Rezepte.')),
      );
      return;
    }
    const inv = ctx.inventory();
    const stations = ctx.stations();
    list.replaceChildren(
      ...recipes.map((r) => {
        const st = recipeStatus(r, inv, stations);
        const ings = st.ingredients.map((i) => itemChip(i.id, i.need, i.ok));
        const station = r.needs ? h('span', { class: `station${st.stationOk ? '' : ' missing'}` }, icon(BLOCKS[r.needs], 32)) : null;
        const btn = iconButton(ICON_HAMMER, `${itemName(r.result)} herstellen`, `btn-craft${st.craftable ? ' ready' : ''}`, 36);
        btn.setAttribute('aria-disabled', String(!st.craftable));
        const row = h(
          'div',
          { class: `recipe${st.craftable ? ' craftable' : ''}`, 'data-recipe': r.id, 'data-testid': `recipe-${r.id}` },
          h('button', { class: 'recipe-info', type: 'button', 'aria-label': itemName(r.result) }, itemChip(r.result, r.count), h('span', { class: 'eq' }, '='), ...ings, station),
          btn,
        );
        row.querySelector('.recipe-info')!.addEventListener('click', () => {
          ctx.sound('click');
          ctx.say(missingText(st));
        });
        btn.addEventListener('click', () => {
          if (ctx.craft(r)) {
            ctx.sound('craft');
            ctx.say(itemName(r.result));
            render();
            const again = list.querySelector<HTMLElement>(`[data-recipe="${r.id}"]`);
            again?.classList.add('crafted');
            const fly = icon(BLOCKS[r.result], 56, 'craft-fly');
            again?.append(fly);
            window.setTimeout(() => fly.remove(), 700);
          } else {
            ctx.sound('nope');
            ctx.say(missingText(st));
            row.classList.remove('shake');
            void row.offsetWidth;
            row.classList.add('shake');
          }
        });
        return row;
      }),
    );
  };
  render();
}
