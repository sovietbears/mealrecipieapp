import { ChangeDetectionStrategy, Component, Injectable, computed, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { RecipeService, minutesOf } from '../../services/recipe.service';
import { MealPlanService } from '../../services/meal-plan.service';
import { ToastService } from '../../services/toast.service';
import { CATEGORY_LABELS, Recipe, RecipeCategory } from '../../models/recipe.model';
import { DAY_LABELS, MEAL_LABELS, MealPlanEntry } from '../../models/meal-plan.model';
import { RecipeCardComponent } from '../../components/recipe-card/recipe-card.component';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { AddMealDialogComponent } from '../../components/add-meal-dialog/add-meal-dialog.component';
import { IconComponent } from '../../components/icon/icon.component';

export type SortKey = 'recommended' | 'rating' | 'quickest' | 'az';
type CategoryFilter = RecipeCategory | 'all';

/** Filter state lives in a service so it survives switching tabs. */
@Injectable({ providedIn: 'root' })
export class RecipeFilters {
  readonly query = signal('');
  readonly category = signal<CategoryFilter>('all');
  readonly quickOnly = signal(false);
  readonly sort = signal<SortKey>('recommended');

  readonly active = computed(
    () => !!this.query().trim() || this.category() !== 'all' || this.quickOnly() || this.sort() !== 'recommended'
  );

  reset(): void {
    this.query.set('');
    this.category.set('all');
    this.quickOnly.set(false);
    this.sort.set('recommended');
  }
}

@Component({
  selector: 'app-recipes-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RecipeCardComponent, EmptyStateComponent, AddMealDialogComponent, IconComponent],
  templateUrl: './recipes-page.component.html',
  styleUrl: './recipes-page.component.scss',
})
export class RecipesPageComponent {
  private recipeService = inject(RecipeService);
  private router = inject(Router);
  private toast = inject(ToastService);
  protected mealPlan = inject(MealPlanService);
  protected filters = inject(RecipeFilters);

  protected readonly categories: CategoryFilter[] = ['all', 'General Meal', 'Refuel Meal', 'Snack'];
  protected readonly categoryLabels: Record<CategoryFilter, string> = { all: 'All', ...CATEGORY_LABELS };
  protected readonly sortOptions: { key: SortKey; label: string }[] = [
    { key: 'recommended', label: 'Recommended' },
    { key: 'rating', label: 'Highest rated' },
    { key: 'quickest', label: 'Quickest' },
    { key: 'az', label: 'A–Z' },
  ];
  protected readonly skeletons = Array.from({ length: 8 }, (_, i) => i);

  protected recipes = computed(() => this.recipeService.recipes.value() ?? []);
  protected isLoading = computed(() => this.recipeService.recipes.isLoading());
  protected hasError = computed(() => !!this.recipeService.recipes.error());

  /** Lower-cased text to search per recipe: name, category and ingredients. */
  private searchIndex = computed(
    () =>
      new Map(
        this.recipes().map((r) => [
          r.id,
          [r.name, CATEGORY_LABELS[r.category], ...r.ingredients.map((i) => i.item)].join(' \u0000 ').toLowerCase(),
        ])
      )
  );

  protected filteredRecipes = computed(() => {
    const terms = this.filters.query().toLowerCase().trim().split(/\s+/).filter(Boolean);
    const category = this.filters.category();
    const quick = this.filters.quickOnly();
    const index = this.searchIndex();

    const list = this.recipes().filter((r) => {
      if (category !== 'all' && r.category !== category) return false;
      if (quick && (minutesOf(r) ?? Infinity) > 30) return false;
      const text = index.get(r.id) ?? '';
      return terms.every((t) => text.includes(t));
    });

    switch (this.filters.sort()) {
      case 'rating':
        return [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.ratingCount ?? 0) - (a.ratingCount ?? 0));
      case 'quickest':
        return [...list].sort((a, b) => (minutesOf(a) ?? 999) - (minutesOf(b) ?? 999));
      case 'az':
        return [...list].sort((a, b) => a.name.localeCompare(b.name));
      default:
        return list;
    }
  });

  protected resultSummary = computed(() => {
    const n = this.filteredRecipes().length;
    const total = this.recipes().length;
    if (!total) return '';
    return n === total ? `${total} recipes` : `${n} of ${total} recipes`;
  });

  protected addingRecipe = signal<Recipe | null>(null);

  onSearch(event: Event): void {
    this.filters.query.set((event.target as HTMLInputElement).value);
  }

  clearSearch(input: HTMLInputElement): void {
    this.filters.query.set('');
    input.focus();
  }

  onSort(event: Event): void {
    this.filters.sort.set((event.target as HTMLSelectElement).value as SortKey);
  }

  retry(): void {
    this.recipeService.recipes.reload();
  }

  openAdd(recipe: Recipe): void {
    this.addingRecipe.set(recipe);
  }

  onAdded(entry: MealPlanEntry): void {
    const recipe = this.addingRecipe();
    this.toast.show(`Added ${recipe?.name ?? 'recipe'} to ${DAY_LABELS[entry.day]} ${MEAL_LABELS[entry.mealType].toLowerCase()}`, {
      actionLabel: 'View plan',
      action: () => this.router.navigate(['/plan']),
    });
  }
}
