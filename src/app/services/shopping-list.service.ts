import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { ShoppingListGroup, ShoppingListItem } from '../models/shopping-list.model';
import { MealPlanEntry } from '../models/meal-plan.model';
import { Recipe } from '../models/recipe.model';
import { ServingsService } from './servings.service';
import { MealPlanService } from './meal-plan.service';
import { RecipeService } from './recipe.service';
import { StorageService } from './storage.service';
import {
  AISLE_ORDER,
  aisleFor,
  baseName,
  formatFamilyTotal,
  formatNumber,
  isPantryFree,
  isToTaste,
  pluralizeItem,
  unitFamily,
} from '../utils/ingredients';

const CHECKED_KEY = 'shopping-checked';
const EXTRAS_KEY = 'shopping-extras';
const HIDE_KEY = 'shopping-hide-checked';

interface Accumulator {
  name: string;
  totals: Map<string, number>; // unit family → total in base unit
  toTaste: boolean;
  recipes: Set<string>;
  /** Counted in cloves ("clove garlic" → Garlic, 4 cloves). */
  cloves: boolean;
}

@Injectable({ providedIn: 'root' })
export class ShoppingListService {
  private servings = inject(ServingsService);
  private mealPlan = inject(MealPlanService);
  private recipeService = inject(RecipeService);
  private storage = inject(StorageService);

  /** Keys of items the user has ticked off, remembered between visits. */
  readonly checked = signal<ReadonlySet<string>>(new Set(this.storage.getItem<string[]>(CHECKED_KEY) ?? []));

  /** Items typed in by the user ("kitchen roll"), kept between visits. */
  readonly extras = signal<string[]>(
    (this.storage.getItem<unknown[]>(EXTRAS_KEY) ?? []).filter((x): x is string => typeof x === 'string')
  );

  /** Hide ticked items so only what's left to buy shows. */
  readonly hideChecked = signal<boolean>(this.storage.getItem<boolean>(HIDE_KEY) === true);

  readonly items = computed(() => [
    ...this.generate(this.mealPlan.mealPlan(), this.recipeService.recipes.value() ?? []),
    ...this.extras().map<ShoppingListItem>((name) => ({
      key: `extra:${name.toLowerCase()}`,
      name,
      quantity: '',
      aisle: aisleFor(name.toLowerCase()),
      recipes: [],
      extra: true,
    })),
  ]);

  readonly groups = computed<ShoppingListGroup[]>(() => {
    const byAisle = new Map<string, ShoppingListItem[]>();
    for (const item of this.items()) {
      if (!byAisle.has(item.aisle)) byAisle.set(item.aisle, []);
      byAisle.get(item.aisle)!.push(item);
    }
    return AISLE_ORDER.filter((a) => byAisle.has(a)).map((aisle) => ({
      aisle,
      items: byAisle.get(aisle)!.sort((a, b) => a.name.localeCompare(b.name)),
    }));
  });

  readonly remaining = computed(() => {
    const checked = this.checked();
    return this.items().filter((i) => !checked.has(i.key)).length;
  });

  readonly checkedCount = computed(() => this.items().length - this.remaining());

  constructor() {
    effect(() => this.storage.setItem(CHECKED_KEY, [...this.checked()]));
    effect(() => this.storage.setItem(EXTRAS_KEY, this.extras()));
    effect(() => this.storage.setItem(HIDE_KEY, this.hideChecked()));
  }

  /** Add a hand-typed item; returns false if it's empty or already listed. */
  addExtra(raw: string): boolean {
    const name = raw.trim().replace(/\s+/g, ' ').slice(0, 80);
    if (!name) return false;
    const key = `extra:${name.toLowerCase()}`;
    if (this.items().some((i) => i.key === key)) return false;
    this.extras.update((list) => [...list, name]);
    return true;
  }

  removeExtra(item: ShoppingListItem): void {
    this.extras.update((list) => list.filter((n) => `extra:${n.toLowerCase()}` !== item.key));
    this.checked.update((set) => {
      const next = new Set(set);
      next.delete(item.key);
      return next;
    });
  }

  restoreExtra(name: string): void {
    this.extras.update((list) => (list.includes(name) ? list : [...list, name]));
  }

  toggle(key: string): void {
    this.checked.update((set) => {
      const next = new Set(set);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  setChecked(keys: Iterable<string>): void {
    this.checked.set(new Set(keys));
  }

  uncheckAll(): void {
    this.checked.set(new Set());
  }

  generate(mealPlan: MealPlanEntry[], recipes: Recipe[]): ShoppingListItem[] {
    const byId = new Map(recipes.map((r) => [r.id, r]));
    const acc = new Map<string, Accumulator>();

    for (const entry of mealPlan) {
      const recipe = byId.get(entry.recipeId);
      if (!recipe) continue;

      for (const ingredient of recipe.ingredients) {
        let name = baseName(ingredient.item);
        const clove = /^cloves? (?:of )?(.+)$/.exec(name);
        if (clove) name = clove[1];
        if (!name || isPantryFree(name)) continue;
        if (!acc.has(name)) acc.set(name, { name, totals: new Map(), toTaste: false, recipes: new Set(), cloves: false });
        const a = acc.get(name)!;
        if (clove) a.cloves = true;
        a.recipes.add(recipe.name);

        if (isToTaste(ingredient.unit)) {
          a.toTaste = true;
          continue;
        }
        const scaled = this.servings.scaleIngredient(ingredient, recipe.servings, entry.servings);
        const [family, factor] = unitFamily(ingredient.unit);
        a.totals.set(family, (a.totals.get(family) ?? 0) + scaled.scaledAmount * factor);
      }
    }

    return [...acc.values()].map((a) => {
      const parts = [...a.totals.entries()].map(([family, total]) =>
        a.cloves && family === 'whole'
          ? `${formatNumber(total)} clove${total > 1 ? 's' : ''}`
          : formatFamilyTotal(family, total, a.name)
      );
      const counted = a.cloves ? 1 : (a.totals.get('whole') ?? 0);
      return {
        key: a.name,
        name: pluralizeItem(a.name, counted),
        quantity: parts.length ? parts.join(' + ') : a.toTaste ? 'To taste' : '',
        aisle: aisleFor(a.name),
        recipes: [...a.recipes],
      };
    });
  }

  /** Plain-text version for sharing or copying, grouped by aisle. */
  asText(includeChecked = false): string {
    const checked = this.checked();
    const lines: string[] = ['Shopping list'];
    for (const group of this.groups()) {
      const items = group.items.filter((i) => includeChecked || !checked.has(i.key));
      if (!items.length) continue;
      lines.push('', group.aisle.toUpperCase());
      for (const i of items) {
        const qty = i.quantity && i.quantity !== 'To taste' ? ` – ${i.quantity}` : '';
        lines.push(`• ${i.name}${qty}`);
      }
    }
    return lines.join('\n');
  }
}
