import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MealPlanService } from '../../services/meal-plan.service';
import { ShoppingListService } from '../../services/shopping-list.service';
import { IconComponent } from '../icon/icon.component';
import { NAV_ITEMS, NavItem } from '../nav-items';

/** iOS-style bottom tab bar for phones (hidden from 768px up). */
@Component({
  selector: 'app-tab-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, RouterLink, RouterLinkActive],
  template: `
    <nav class="tab-bar no-print" aria-label="Main">
      <ul role="list">
        @for (item of items; track item.path) {
          <li>
            <a class="tab" [routerLink]="item.path" routerLinkActive="is-active" ariaCurrentWhenActive="page">
              <span class="tab__icon">
                <app-icon [name]="item.icon" [size]="24" [strokeWidth]="1.9" />
                @if (badgeCount(item); as n) {
                  <span class="tab__badge" aria-hidden="true">{{ n > 99 ? '99+' : n }}</span>
                }
              </span>
              <span class="tab__label">{{ item.label }}<span class="visually-hidden">{{ badgeLabel(item) }}</span></span>
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
  styleUrl: './tab-bar.component.scss',
})
export class TabBarComponent {
  private mealPlan = inject(MealPlanService);
  private shopping = inject(ShoppingListService);
  protected items = NAV_ITEMS;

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
