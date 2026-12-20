import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { Location } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { RecipeService } from '../../services/recipe.service';
import { RecipeDetailComponent } from '../../components/recipe-detail/recipe-detail.component';
import { ModalDirective } from '../../directives/modal.directive';
import { IconComponent } from '../../components/icon/icon.component';

/** /recipes/:id — shows the recipe sheet over the list, or a not-found sheet. */
@Component({
  selector: 'app-recipe-detail-route',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RecipeDetailComponent, ModalDirective, IconComponent],
  templateUrl: './recipe-detail-route.component.html',
  styleUrl: './recipe-detail-route.component.scss',
})
export class RecipeDetailRouteComponent {
  id = input.required<number, string>({ transform: (v) => Number.parseInt(v, 10) });

  private router = inject(Router);
  private location = inject(Location);
  private title = inject(Title);
  private recipeService = inject(RecipeService);
  /**
   * Was this sheet opened from inside the app (so Back returns to the list)?
   * Components are created before the router records the current navigation,
   * so any recorded navigation here is an earlier one.
   */
  private openedInApp = !!this.router.lastSuccessfulNavigation();

  protected recipe = computed(() => this.recipeService.byId().get(this.id()));
  protected notFound = computed(() => !this.recipeService.recipes.isLoading() && !this.recipe());

  constructor() {
    effect(() => {
      const r = this.recipe();
      if (r) this.title.setTitle(`${r.name} · MealPlanner`);
    });
  }

  onClosed(): void {
    // Prefer going back so the browser history matches what the user did.
    if (this.openedInApp) this.location.back();
    else this.router.navigate(['/recipes'], { replaceUrl: true });
  }
}
