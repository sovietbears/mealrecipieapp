import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MealPlanService } from '../../services/meal-plan.service';
import { RecipeService } from '../../services/recipe.service';
import { ShoppingListService } from '../../services/shopping-list.service';
import { ExportService } from '../../services/export.service';
import { ToastService } from '../../services/toast.service';
import { ShoppingListItem } from '../../models/shopping-list.model';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { IconComponent } from '../../components/icon/icon.component';

@Component({
  selector: 'app-shopping-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EmptyStateComponent, IconComponent],
  templateUrl: './shopping-list-page.component.html',
  styleUrl: './shopping-list-page.component.scss',
})
export class ShoppingListPageComponent {
  protected list = inject(ShoppingListService);
  protected plan = inject(MealPlanService);
  private recipeService = inject(RecipeService);
  private exporter = inject(ExportService);
  private toast = inject(ToastService);

  protected readonly canShare = this.exporter.canShare;
  protected isLoading = computed(() => this.recipeService.recipes.isLoading() && this.plan.totalMeals() > 0);
  protected total = computed(() => this.list.items().length);
  protected allDone = computed(() => this.total() > 0 && this.list.remaining() === 0);
  protected percent = computed(() => (this.total() ? Math.round((this.list.checkedCount() / this.total()) * 100) : 0));

  protected subtitle = computed(() => {
    const meals = this.plan.totalMeals();
    const recipes = this.plan.uniqueRecipes();
    if (!meals) return this.total() ? 'Your own items' : 'Built from your weekly plan';
    return `From ${meals} meal${meals === 1 ? '' : 's'} · ${recipes} recipe${recipes === 1 ? '' : 's'}`;
  });

  /** Groups to show, leaving out ticked items when "Hide ticked" is on. */
  protected groups = computed(() => {
    const hide = this.list.hideChecked();
    const checked = this.list.checked();
    return this.list
      .groups()
      .map((g) => ({
        ...g,
        left: g.items.filter((i) => !checked.has(i.key)).length,
        visible: hide ? g.items.filter((i) => !checked.has(i.key)) : g.items,
      }))
      .filter((g) => g.visible.length);
  });

  protected draft = signal('');

  addExtra(event: Event, input: HTMLInputElement): void {
    event.preventDefault();
    const name = this.draft().trim();
    if (!name) return;
    if (this.list.addExtra(name)) {
      this.draft.set('');
      input.value = '';
      this.toast.show(`Added ${name}`);
    } else {
      this.toast.show(`${name} is already on your list`);
    }
    input.focus();
  }

  removeExtra(item: ShoppingListItem): void {
    this.list.removeExtra(item);
    this.toast.show(`Removed ${item.name}`, { actionLabel: 'Undo', action: () => this.list.restoreExtra(item.name) });
  }

  uncheckAll(): void {
    const before = [...this.list.checked()];
    this.list.uncheckAll();
    this.toast.show('Unticked everything', { actionLabel: 'Undo', action: () => this.list.setChecked(before) });
  }

  async share(): Promise<void> {
    const text = this.list.asText();
    const result = await this.exporter.share({ title: 'Shopping list', text });
    if (result === 'unsupported') await this.copy();
  }

  async copy(): Promise<void> {
    const ok = await this.exporter.copy(this.list.asText());
    this.toast.show(ok ? 'Shopping list copied' : "Couldn't copy – try Share or Print instead");
  }

  print(): void {
    window.print();
  }

  downloadCsv(): void {
    this.exporter.downloadCSV(this.list.items(), this.list.checked());
  }
}
