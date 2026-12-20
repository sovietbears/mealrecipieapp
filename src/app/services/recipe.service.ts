import { Injectable, Signal, computed, inject, resource } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Recipe, DEFAULT_SERVINGS } from '../models/recipe.model';

@Injectable({ providedIn: 'root' })
export class RecipeService {
  private http = inject(HttpClient);

  recipes = resource({
    loader: async () => {
      const raw = await firstValueFrom(this.http.get<{ recipes: Recipe[] }>('/data/recipes.json'));
      return raw.recipes.map((r) => ({
        ...r,
        servings: r.servings ?? DEFAULT_SERVINGS,
      }));
    },
  });

  /** Recipes by id, for quick lookups from the plan and shopping list. */
  byId = computed(() => new Map((this.recipes.value() ?? []).map((r) => [r.id, r])));

  findById(id: number): Signal<Recipe | undefined> {
    return computed(() => this.byId().get(id));
  }
}

/** Small (640px) version of a recipe photo for cards and lists. */
export function thumbOf(recipe: Pick<Recipe, 'image'>): string | undefined {
  return recipe.image?.replace('/images/', '/images/thumbs/');
}

/** "1 hr 15 min" → 75. Returns undefined when unknown. */
export function minutesOf(recipe: Pick<Recipe, 'cookTime'>): number | undefined {
  const t = recipe.cookTime;
  if (!t) return undefined;
  const h = /(\d+)\s*hr/.exec(t);
  const m = /(\d+)\s*min/.exec(t);
  const total = (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0);
  return total || undefined;
}

/** "75" → "1 hr 15 min" in a screen-reader friendly long form. */
export function cookTimeLabel(recipe: Pick<Recipe, 'cookTime'>): string | undefined {
  const mins = minutesOf(recipe);
  if (mins == null) return undefined;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (!h) return `${m} min`;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

export function categoryClass(recipe: Pick<Recipe, 'category'>): string {
  switch (recipe.category) {
    case 'Refuel Meal':
      return 'cat-badge cat-badge--refuel';
    case 'Snack':
      return 'cat-badge cat-badge--snack';
    default:
      return 'cat-badge';
  }
}
