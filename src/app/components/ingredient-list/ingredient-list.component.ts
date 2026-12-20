import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Ingredient } from '../../models/recipe.model';
import { ServingsService } from '../../services/servings.service';

@Component({
  selector: 'app-ingredient-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ingredient-list.component.html',
  styleUrl: './ingredient-list.component.scss',
})
export class IngredientListComponent {
  ingredients = input.required<Ingredient[]>();
  baseServings = input.required<number>();
  targetServings = input.required<number>();

  private servings = inject(ServingsService);
  protected checked = signal<ReadonlySet<number>>(new Set());

  protected scaled = computed(() =>
    this.ingredients().map((ing) => this.servings.scaleIngredient(ing, this.baseServings(), this.targetServings()))
  );

  constructor() {
    // A different recipe starts with nothing ticked.
    effect(() => {
      this.ingredients();
      this.checked.set(new Set());
    });
  }

  toggle(index: number): void {
    this.checked.update((s) => {
      const next = new Set(s);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }
}
