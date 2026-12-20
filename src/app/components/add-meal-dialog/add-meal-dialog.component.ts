import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RecipeService, cookTimeLabel, thumbOf } from '../../services/recipe.service';
import { MealPlanService } from '../../services/meal-plan.service';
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
import { CATEGORY_LABELS, Recipe } from '../../models/recipe.model';
import { ModalDirective } from '../../directives/modal.directive';
import { IconComponent } from '../icon/icon.component';
import { ServingsStepperComponent } from '../servings-stepper/servings-stepper.component';

let nextId = 0;

/**
 * "Add to plan" sheet. Given a recipe it asks only when and for how many;
 * without one (from an empty plan slot) it first lets you pick a recipe.
 */
@Component({
  selector: 'app-add-meal-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ModalDirective, IconComponent, ServingsStepperComponent],
  templateUrl: './add-meal-dialog.component.html',
  styleUrl: './add-meal-dialog.component.scss',
})
export class AddMealDialogComponent {
  recipeId = input<number | null>(null);
  initialDay = input<DayOfWeek | null>(null);
  initialMealType = input<MealType | null>(null);
  initialServings = input<number | null>(null);

  added = output<MealPlanEntry>();
  closed = output<void>();

  private recipeService = inject(RecipeService);
  private mealPlan = inject(MealPlanService);
  protected modal = viewChild.required(ModalDirective);
  private picked = viewChild<ElementRef<HTMLElement>>('picked');
  private search = viewChild<ElementRef<HTMLInputElement>>('search');

  protected readonly uid = `add-${nextId++}`;
  protected readonly days = DAYS;
  protected readonly dayLabels = DAY_LABELS;
  protected readonly dayShort = DAY_SHORT_LABELS;
  protected readonly mealTypes = MEAL_TYPES;
  protected readonly mealLabels = MEAL_LABELS;
  protected readonly mealIcons = MEAL_ICONS;
  protected readonly today = todayKey();
  protected readonly thumbOf = thumbOf;
  protected readonly timeOf = cookTimeLabel;
  protected readonly categoryLabels = CATEGORY_LABELS;

  protected recipes = computed(() => this.recipeService.recipes.value() ?? []);
  protected selectedId = linkedSignal(() => this.recipeId());
  protected recipe = computed(() => {
    const id = this.selectedId();
    return id == null ? undefined : this.recipeService.byId().get(id);
  });
  /** Whether the recipe can be changed here (only when opened without one). */
  protected canChangeRecipe = computed(() => this.recipeId() == null);

  protected day = linkedSignal<DayOfWeek>(() => this.initialDay() ?? this.today);
  protected meal = linkedSignal<MealType>(() => this.initialMealType() ?? this.recipe()?.suggestedMeal ?? 'dinner');
  protected servings = linkedSignal<number>(() => this.initialServings() ?? this.recipe()?.servings ?? 4);

  protected query = signal('');
  protected matches = computed(() => {
    const terms = this.query().toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return this.recipes();
    return this.recipes().filter((r) => {
      const text = `${r.name} ${CATEGORY_LABELS[r.category]} ${r.ingredients.map((i) => i.item).join(' ')}`.toLowerCase();
      return terms.every((t) => text.includes(t));
    });
  });

  protected slotLabel = computed(() => `${DAY_LABELS[this.day()]} ${MEAL_LABELS[this.meal()].toLowerCase()}`);
  /** Other recipes already in the chosen slot, so doubling up is a choice. */
  protected alreadyThere = computed(() =>
    this.mealPlan
      .getEntriesForDayMeal(this.day(), this.meal())
      .map((e) => this.recipeService.byId().get(e.recipeId)?.name)
      .filter((n): n is string => !!n)
  );

  constructor() {
    afterNextRender(() => {
      // Without a recipe, start in the search box (but don't pop the iPhone
      // keyboard over the list – only focus on devices with a real keyboard).
      if (!this.recipe() && window.matchMedia('(pointer: fine)').matches) this.search()?.nativeElement.focus();
    });
  }

  choose(recipe: Recipe): void {
    this.selectedId.set(recipe.id);
    // The meal and servings follow the recipe unless the slot was given.
    this.servings.set(recipe.servings);
    if (!this.initialMealType()) this.meal.set(recipe.suggestedMeal ?? 'dinner');
    requestAnimationFrame(() => this.picked()?.nativeElement.focus());
  }

  changeRecipe(): void {
    this.selectedId.set(null);
    requestAnimationFrame(() => this.search()?.nativeElement.focus());
  }

  onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  submit(event: Event): void {
    event.preventDefault();
    const r = this.recipe();
    if (!r) return;
    const entry = this.mealPlan.addMeal({ recipeId: r.id, day: this.day(), mealType: this.meal(), servings: this.servings() });
    this.added.emit(entry);
    this.modal().close();
  }
}
