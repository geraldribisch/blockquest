import recipesConfig from '../config/recipes.json' with { type: 'json' };
import { addItem, countItem, removeItem, type Inventory } from './inventory';
import { isItem, type ItemId } from './items';

/** C1–C4: recipe book logic (pure). */

export type Station = 'workbench' | 'furnace';

export interface Recipe {
  id: string;
  result: ItemId;
  count: number;
  ingredients: Record<ItemId, number>;
  needs?: Station;
}

export const RECIPES: readonly Recipe[] = recipesConfig.recipes as unknown as Recipe[];

export interface IngredientStatus {
  id: ItemId;
  need: number;
  have: number;
  ok: boolean;
}

export interface RecipeStatus {
  recipe: Recipe;
  ingredients: IngredientStatus[];
  /** True if no station is needed or it is available. */
  stationOk: boolean;
  /** I3: the result fits into the backpack (after the ingredients are taken out). */
  fits: boolean;
  craftable: boolean;
}

/** C4: a recipe is shown as soon as one of its ingredients was found for the first time. */
export function isUnlocked(r: Recipe, discovered: ReadonlySet<ItemId>): boolean {
  return Object.keys(r.ingredients).some((id) => discovered.has(id));
}

export function unlockedRecipes(discovered: ReadonlySet<ItemId>, recipes: readonly Recipe[] = RECIPES): Recipe[] {
  return recipes.filter((r) => isUnlocked(r, discovered));
}

function takeIngredients(inv: Inventory, r: Recipe): Inventory | null {
  let out: Inventory | null = inv;
  for (const [id, n] of Object.entries(r.ingredients)) {
    out = out && removeItem(out, id, n);
  }
  return out;
}

/**
 * C1: status of a recipe – what is missing is marked (ok=false).
 * `stations`: stations within reach (in the backpack or placed within 35 m).
 */
export function recipeStatus(r: Recipe, inv: Inventory, stations: ReadonlySet<Station>): RecipeStatus {
  const ingredients = Object.entries(r.ingredients).map(([id, need]) => {
    const have = countItem(inv, id);
    return { id, need, have, ok: have >= need };
  });
  const stationOk = !r.needs || stations.has(r.needs) || countItem(inv, r.needs) > 0;
  const enough = ingredients.every((i) => i.ok);
  const after = enough ? takeIngredients(inv, r) : null;
  const fits = after ? addItem(after, r.result, r.count).rest === 0 : true;
  return { recipe: r, ingredients, stationOk, fits, craftable: enough && stationOk && fits };
}

/** C2: crafts once. Ingredients are taken, the result goes into the inventory. Returns null if not possible. */
export function craft(r: Recipe, inv: Inventory, stations: ReadonlySet<Station>): Inventory | null {
  if (!recipeStatus(r, inv, stations).craftable) return null;
  const after = takeIngredients(inv, r);
  if (!after) return null;
  const { inv: out, rest } = addItem(after, r.result, r.count);
  return rest === 0 ? out : null;
}

/** Checks the recipe table (used by unit tests, so a typo in recipes.json is caught). */
export function validateRecipes(recipes: readonly Recipe[] = RECIPES): string[] {
  const problems: string[] = [];
  for (const r of recipes) {
    if (!isItem(r.result)) problems.push(`${r.id}: unknown result ${r.result}`);
    for (const id of Object.keys(r.ingredients)) if (!isItem(id)) problems.push(`${r.id}: unknown ingredient ${id}`);
    if (r.needs && r.needs !== 'workbench' && r.needs !== 'furnace') problems.push(`${r.id}: unknown station ${r.needs}`);
    if (!(r.count >= 1)) problems.push(`${r.id}: bad count`);
  }
  return problems;
}
