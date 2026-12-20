import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MealPlanService } from '../../services/meal-plan.service';
import { RecipeService, thumbOf } from '../../services/recipe.service';
import { ShoppingListService } from '../../services/shopping-list.service';
import { ToastService } from '../../services/toast.service';
import {
  DAYS,
  DAY_LABELS,
  DAY_SHORT_LABELS,
  DayOfWeek,
  MEAL_ICONS,
  MEAL_LABELS,
  MEAL_TYPES,
  MealPlanEntry,
  MealType,
  todayKey,
} from '../../models/meal-plan.model';
import { Recipe } from '../../models/recipe.model';
import { IconComponent } from '../../components/icon/icon.component';
import { ServingsStepperComponent } from '../../components/servings-stepper/servings-stepper.component';
import { AddMealDialogComponent } from '../../components/add-meal-dialog/add-meal-dialog.component';
import { RecipeDetailComponent } from '../../components/recipe-detail/recipe-detail.component';

interface PlannedMeal {
  entry: MealPlanEntry;
  recipe: Recipe;
}

interface DayView {
  day: DayOfWeek;
  isToday: boolean;
  count: number;
  slots: { meal: MealType; meals: PlannedMeal[] }[];
  emptySlots: MealType[];
}

@Component({
  selector: 'app-meal-plan-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, ServingsStepperComponent, AddMealDialogComponent, RecipeDetailComponent],
  templateUrl: './meal-plan-page.component.html',
  styleUrl: './meal-plan-page.component.scss',
})
export class MealPlanPageComponent {
  protected plan = inject(MealPlanService);
  private recipeService = inject(RecipeService);
  private shopping = inject(ShoppingListService);
  private toast = inject(ToastService);

  protected readonly dayLabels = DAY_LABELS;
  protected readonly dayShort = DAY_SHORT_LABELS;
  protected readonly mealLabels = MEAL_LABELS;
  protected readonly mealIcons = MEAL_ICONS;
  protected readonly thumbOf = thumbOf;
  protected readonly today = todayKey();

  protected isLoading = computed(() => this.recipeService.recipes.isLoading());
  /** Items still to buy (matches the Shopping tab badge). */
  protected itemCount = computed(() => this.shopping.remaining());

  /** Days starting from today, so "what's for dinner tonight" is always first. */
  private orderedDays = computed(() => {
    const i = DAYS.indexOf(this.today);
    return [...DAYS.slice(i), ...DAYS.slice(0, i)];
  });

  protected week = computed<DayView[]>(() => {
    const byId = this.recipeService.byId();
    const counts = this.plan.countByDay();
    this.plan.slots();
    return this.orderedDays().map((day) => {
      const slots = MEAL_TYPES.map((meal) => ({
        meal,
        meals: this.plan
          .getEntriesForDayMeal(day, meal)
          .map((entry) => ({ entry, recipe: byId.get(entry.recipeId) }))
          .filter((m): m is PlannedMeal => !!m.recipe),
      }));
      return {
        day,
        isToday: day === this.today,
        count: counts.get(day) ?? 0,
        slots: slots.filter((s) => s.meals.length),
        emptySlots: slots.filter((s) => !s.meals.length).map((s) => s.meal),
      };
    });
  });

  protected summary = computed(() => {
    const meals = this.plan.totalMeals();
    if (!meals) return 'Nothing planned yet';
    const recipes = this.plan.uniqueRecipes();
    return `${meals} meal${meals === 1 ? '' : 's'} · ${recipes} recipe${recipes === 1 ? '' : 's'}`;
  });

  protected adding = signal<{ day: DayOfWeek; meal: MealType } | null>(null);
  /** Recipe opened from the plan, shown in a sheet without leaving the page. */
  protected viewing = signal<Recipe | null>(null);

  scrollToDay(day: DayOfWeek, event: Event): void {
    event.preventDefault();
    const el = document.getElementById(`day-${day}`);
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    el.focus({ preventScroll: true });
  }

  onAdded(entry: MealPlanEntry): void {
    const name = this.recipeService.byId().get(entry.recipeId)?.name ?? 'Recipe';
    this.toast.show(`Added ${name} to ${DAY_LABELS[entry.day]} ${MEAL_LABELS[entry.mealType].toLowerCase()}`, {
      actionLabel: 'Undo',
      action: () => this.plan.removeMeal(entry.id),
    });
  }

  remove(meal: PlannedMeal, trigger: HTMLElement): void {
    const removed = this.plan.removeMeal(meal.entry.id);
    if (!removed) return;
    // The button goes away with the meal, so keep keyboard focus nearby.
    const card = trigger.closest<HTMLElement>('.day');
    requestAnimationFrame(() => card?.focus({ preventScroll: true }));
    this.toast.show(`Removed ${meal.recipe.name}`, {
      actionLabel: 'Undo',
      action: () => this.plan.restoreMeal(removed.entry, removed.index),
    });
  }

  clearWeek(): void {
    const old = this.plan.clearPlan();
    if (!old.length) return;
    this.toast.show(`Cleared ${old.length} meal${old.length === 1 ? '' : 's'}`, {
      actionLabel: 'Undo',
      action: () => this.plan.setPlan(old),
    });
    requestAnimationFrame(() => document.getElementById('page-title')?.focus());
  }
}
