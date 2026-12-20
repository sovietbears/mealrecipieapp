import { Injectable, inject, signal, computed, effect } from '@angular/core';
import { MealPlanEntry, DayOfWeek, MealType, DAYS, MEAL_TYPES } from '../models/meal-plan.model';
import { StorageService } from './storage.service';

function isValidEntry(e: unknown): e is MealPlanEntry {
  const x = e as MealPlanEntry;
  return (
    !!x &&
    typeof x.id === 'string' &&
    typeof x.recipeId === 'number' &&
    typeof x.servings === 'number' &&
    x.servings > 0 &&
    DAYS.includes(x.day) &&
    MEAL_TYPES.includes(x.mealType)
  );
}

function uuid(): string {
  // crypto.randomUUID needs a secure context; fall back for plain http testing.
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

@Injectable({ providedIn: 'root' })
export class MealPlanService {
  private storage = inject(StorageService);

  mealPlan = signal<MealPlanEntry[]>([]);

  totalMeals = computed(() => this.mealPlan().length);
  uniqueRecipes = computed(() => new Set(this.mealPlan().map((m) => m.recipeId)).size);
  plannedRecipeIds = computed(() => new Set(this.mealPlan().map((m) => m.recipeId)));

  /** day → meal → entries, so templates can read slots without filtering repeatedly. */
  slots = computed(() => {
    const map = new Map<string, MealPlanEntry[]>();
    for (const e of this.mealPlan()) {
      const k = `${e.day}:${e.mealType}`;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(e);
    }
    return map;
  });

  countByDay = computed(() => {
    const counts = new Map<DayOfWeek, number>();
    for (const e of this.mealPlan()) counts.set(e.day, (counts.get(e.day) ?? 0) + 1);
    return counts;
  });

  constructor() {
    const saved = this.storage.getItem<unknown[]>('meal-plan');
    if (Array.isArray(saved)) this.mealPlan.set(saved.filter(isValidEntry));

    effect(() => {
      this.storage.setItem('meal-plan', this.mealPlan());
    });
  }

  addMeal(entry: Omit<MealPlanEntry, 'id'>): MealPlanEntry {
    const created = { ...entry, servings: Math.max(1, Math.round(entry.servings)), id: uuid() };
    this.mealPlan.update((plan) => [...plan, created]);
    return created;
  }

  /** Remove a meal and return what is needed to undo it. */
  removeMeal(id: string): { entry: MealPlanEntry; index: number } | null {
    const plan = this.mealPlan();
    const index = plan.findIndex((m) => m.id === id);
    if (index === -1) return null;
    const entry = plan[index];
    this.mealPlan.set(plan.filter((m) => m.id !== id));
    return { entry, index };
  }

  restoreMeal(entry: MealPlanEntry, index: number): void {
    this.mealPlan.update((plan) => {
      if (plan.some((m) => m.id === entry.id)) return plan;
      const next = [...plan];
      next.splice(Math.min(index, next.length), 0, entry);
      return next;
    });
  }

  updateServings(id: string, servings: number): void {
    const value = Math.min(50, Math.max(1, Math.round(servings)));
    this.mealPlan.update((plan) => plan.map((m) => (m.id === id ? { ...m, servings: value } : m)));
  }

  /** Clear everything; returns the old plan so it can be restored. */
  clearPlan(): MealPlanEntry[] {
    const old = this.mealPlan();
    this.mealPlan.set([]);
    return old;
  }

  setPlan(plan: MealPlanEntry[]): void {
    this.mealPlan.set(plan);
  }

  getEntriesForDayMeal(day: DayOfWeek, mealType: MealType): MealPlanEntry[] {
    return this.slots().get(`${day}:${mealType}`) ?? [];
  }
}
