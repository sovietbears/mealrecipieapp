import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CATEGORY_LABELS, Recipe } from '../../models/recipe.model';
import { categoryClass, cookTimeLabel, thumbOf } from '../../services/recipe.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-recipe-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  templateUrl: './recipe-card.component.html',
  styleUrl: './recipe-card.component.scss',
})
export class RecipeCardComponent {
  recipe = input.required<Recipe>();
  inPlan = input(false);
  /** Eagerly load the first row of images; lazy-load the rest. */
  priority = input(false);
  addToPlan = output<Recipe>();

  protected thumb = computed(() => thumbOf(this.recipe()));
  protected time = computed(() => cookTimeLabel(this.recipe()));
  protected badgeClass = computed(() => categoryClass(this.recipe()));
  protected categoryLabel = computed(() => CATEGORY_LABELS[this.recipe().category]);
  protected titleId = computed(() => `recipe-title-${this.recipe().id}`);
}
