import {
  Component,
  inject,
  output,
  signal,
  computed,
  input,
  effect,
  HostListener,
  OnInit,
  OnDestroy,
} from '@angular/core';
import { RecipeService } from '../../services/recipe.service';
import { MealPlanService } from '../../services/meal-plan.service';
import { DayOfWeek, MealType, DAYS, DAY_LABELS, MEAL_TYPES, MEAL_LABELS } from '../../models/meal-plan.model';
import { Recipe } from '../../models/recipe.model';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-add-meal-dialog',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './add-meal-dialog.component.html',
  styleUrl: './add-meal-dialog.component.scss',
})
export class AddMealDialogComponent implements OnInit, OnDestroy {
  close = output<void>();
  added = output<void>();
  initialDay = input<DayOfWeek>('mon');
  initialMealType = input<MealType>('dinner');
  initialRecipeId = input<number | null>(null);

  private recipeService = inject(RecipeService);
  private mealPlanService = inject(MealPlanService);

  selectedRecipeId = signal<number | null>(null);
  selectedDay = signal<DayOfWeek>('mon');
  selectedMealType = signal<MealType>('dinner');
  servings = signal(4);
  searchQuery = signal('');

  days = DAYS;
  dayLabels = DAY_LABELS;
  mealTypes = MEAL_TYPES;
  mealLabels = MEAL_LABELS;

  recipes = computed(() => this.recipeService.recipes.value() ?? []);

  filteredRecipes = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const all = this.recipes();
    if (!q) return all;
    return all.filter(
      (r) => r.name.toLowerCase().includes(q) || r.category.toLowerCase().includes(q)
    );
  });

  selectedRecipe = computed(() => {
    const id = this.selectedRecipeId();
    if (id == null) return null;
    return this.recipes().find((r) => r.id === id) ?? null;
  });

  recipeLocked = computed(() => this.initialRecipeId() != null);

  constructor() {
    effect(() => this.selectedDay.set(this.initialDay()));
    effect(() => this.selectedMealType.set(this.initialMealType()));
    effect(() => {
      const id = this.initialRecipeId();
      if (id != null) {
        const recipe = this.recipes().find((r) => r.id === id);
        this.selectedRecipeId.set(id);
        if (recipe) this.servings.set(recipe.servings);
      }
    });
  }

  ngOnInit(): void {
    document.body.style.overflow = 'hidden';
  }

  ngOnDestroy(): void {
    document.body.style.overflow = '';
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event): void {
    event.preventDefault();
    this.close.emit();
  }

  onSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  clearSearch(): void {
    this.searchQuery.set('');
  }

  onSelectRecipe(recipe: Recipe): void {
    this.selectedRecipeId.set(recipe.id);
    this.servings.set(recipe.servings);
  }

  onServingsInput(event: Event): void {
    const val = parseFloat((event.target as HTMLInputElement).value);
    if (!isNaN(val) && val >= 1) {
      this.servings.set(val);
    }
  }

  onAdd(): void {
    const recipeId = this.selectedRecipeId();
    const day = this.selectedDay();
    const mealType = this.selectedMealType();
    const servingsVal = this.servings();

    if (recipeId == null) return;

    this.mealPlanService.addMeal({
      recipeId,
      day,
      mealType,
      servings: servingsVal,
    });

    this.added.emit();
    this.close.emit();
  }

  onCancel(): void {
    this.close.emit();
  }
}
