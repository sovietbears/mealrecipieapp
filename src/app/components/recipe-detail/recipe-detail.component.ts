import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CATEGORY_LABELS, Recipe } from '../../models/recipe.model';
import { DAY_LABELS, MEAL_LABELS, MealPlanEntry } from '../../models/meal-plan.model';
import { MealPlanService } from '../../services/meal-plan.service';
import { ExportService } from '../../services/export.service';
import { categoryClass, cookTimeLabel } from '../../services/recipe.service';
import { ModalDirective } from '../../directives/modal.directive';
import { injectWakeLock } from '../../utils/wake-lock';
import { IconComponent } from '../icon/icon.component';
import { IngredientListComponent } from '../ingredient-list/ingredient-list.component';
import { MethodStepsComponent } from '../method-steps/method-steps.component';
import { ServingsStepperComponent } from '../servings-stepper/servings-stepper.component';
import { AddMealDialogComponent } from '../add-meal-dialog/add-meal-dialog.component';

/** Full recipe in a sheet over the recipe list (bottom sheet on iPhone, centred on iPad). */
@Component({
  selector: 'app-recipe-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ModalDirective,
    IconComponent,
    IngredientListComponent,
    MethodStepsComponent,
    ServingsStepperComponent,
    AddMealDialogComponent,
  ],
  templateUrl: './recipe-detail.component.html',
  styleUrl: './recipe-detail.component.scss',
})
export class RecipeDetailComponent {
  recipe = input.required<Recipe>();
  closed = output<void>();

  private router = inject(Router);
  private mealPlan = inject(MealPlanService);
  private exporter = inject(ExportService);
  protected modal = viewChild.required(ModalDirective);
  protected wakeLock = injectWakeLock();

  protected servings = signal(4);
  protected compact = signal(false);
  protected adding = signal(false);
  protected added = signal<MealPlanEntry | null>(null);
  protected status = signal('');

  protected categoryLabel = computed(() => CATEGORY_LABELS[this.recipe().category]);
  protected badgeClass = computed(() => categoryClass(this.recipe()));
  protected time = computed(() => cookTimeLabel(this.recipe()));
  protected scaled = computed(() => this.servings() !== this.recipe().servings);

  /** Where this recipe already sits in the week, e.g. "Monday dinner, Thursday lunch". */
  protected plannedSlots = computed(() => {
    const id = this.recipe().id;
    return this.mealPlan
      .mealPlan()
      .filter((e) => e.recipeId === id)
      .map((e) => `${DAY_LABELS[e.day]} ${MEAL_LABELS[e.mealType].toLowerCase()}`);
  });

  protected addedLabel = computed(() => {
    const e = this.added();
    return e ? `${DAY_LABELS[e.day]} ${MEAL_LABELS[e.mealType].toLowerCase()}` : '';
  });

  constructor() {
    effect(() => {
      this.servings.set(this.recipe().servings);
      this.added.set(null);
    });
  }

  close(): void {
    this.modal().close();
  }

  onScroll(event: Event): void {
    const top = (event.target as HTMLElement).scrollTop;
    this.compact.set(top > 180);
  }

  onAdded(entry: MealPlanEntry): void {
    this.added.set(entry);
  }

  viewPlan(): void {
    // Opened from the plan itself: just close to reveal it.
    if (this.router.url.startsWith('/plan')) this.close();
    else this.router.navigate(['/plan']);
  }

  async share(): Promise<void> {
    const r = this.recipe();
    const url = `${location.origin}/recipes/${r.id}`;
    const result = await this.exporter.share({ title: r.name, text: `${r.name} – a recipe from MealPlanner`, url });
    if (result !== 'unsupported') return;
    const copied = await this.exporter.copy(url);
    this.announce(copied ? 'Link copied' : "Couldn't copy the link");
  }

  async toggleAwake(): Promise<void> {
    await this.wakeLock.toggle();
    this.announce(this.wakeLock.active() ? 'Screen will stay on while this recipe is open' : 'Screen can sleep again');
  }

  private statusTimer?: ReturnType<typeof setTimeout>;
  private announce(message: string): void {
    clearTimeout(this.statusTimer);
    this.status.set(message);
    this.statusTimer = setTimeout(() => this.status.set(''), 3500);
  }
}
