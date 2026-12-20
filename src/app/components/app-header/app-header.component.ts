import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MealPlanService } from '../../services/meal-plan.service';
import { ShoppingListService } from '../../services/shopping-list.service';
import { ThemeService } from '../../services/theme.service';
import { IconComponent } from '../icon/icon.component';
import { NAV_ITEMS, NavItem } from '../nav-items';

@Component({
  selector: 'app-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, RouterLink, RouterLinkActive],
  templateUrl: './app-header.component.html',
  styleUrl: './app-header.component.scss',
})
export class AppHeaderComponent {
  protected mealPlan = inject(MealPlanService);
  protected shopping = inject(ShoppingListService);
  protected theme = inject(ThemeService);
  protected items = NAV_ITEMS;

  protected themeLabel = computed(() => (this.theme.theme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'));

  badgeCount(item: NavItem): number {
    if (item.badge === 'plan') return this.mealPlan.totalMeals();
    if (item.badge === 'list') return this.shopping.remaining();
    return 0;
  }

  badgeLabel(item: NavItem): string {
    const n = this.badgeCount(item);
    if (!n) return '';
    return item.badge === 'plan' ? `, ${n} planned meal${n === 1 ? '' : 's'}` : `, ${n} item${n === 1 ? '' : 's'} to buy`;
  }
}
