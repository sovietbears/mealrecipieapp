import {
  Component,
  inject,
  input,
  computed,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { RecipeService } from '../../services/recipe.service';
import { RecipeDetailComponent } from '../../components/recipe-detail/recipe-detail.component';
import { AddMealDialogComponent } from '../../components/add-meal-dialog/add-meal-dialog.component';

@Component({
  selector: 'app-recipe-detail-route',
  standalone: true,
  imports: [RecipeDetailComponent, AddMealDialogComponent],
  templateUrl: './recipe-detail-route.component.html',
  styleUrl: './recipe-detail-route.component.scss',
})
export class RecipeDetailRouteComponent {
  id = input.required<number, string>({ transform: (v) => parseInt(v, 10) });

  private router = inject(Router);
  private recipeService = inject(RecipeService);

  recipe = computed(() => this.recipeService.findById(this.id())());

  showAddDialog = signal(false);

  onAddToPlan(): void {
    const r = this.recipe();
    if (!r) return;
    this.showAddDialog.set(true);
  }

  closeAddDialog(): void {
    this.showAddDialog.set(false);
  }

  onMealAdded(): void {
    this.showAddDialog.set(false);
    this.router.navigate(['/plan']);
  }

  onClose(): void {
    this.router.navigate(['/recipes']);
  }
}
