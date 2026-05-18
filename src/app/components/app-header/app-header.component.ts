import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { MealPlanService } from '../../services/meal-plan.service';
import { ThemeService } from '../../services/theme.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-app-header',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './app-header.component.html',
  styleUrl: './app-header.component.scss',
})
export class AppHeaderComponent {
  constructor(
    private router: Router,
    public mealPlanService: MealPlanService,
    public themeService: ThemeService
  ) {}

  get currentTab(): string {
    const path = this.router.url.split('/')[1] || 'recipes';
    return path;
  }

  navigate(path: string): void {
    this.router.navigate([path]);
  }

  isActive(tab: string): boolean {
    return this.currentTab === tab;
  }

  toggleTheme(): void {
    this.themeService.toggle();
  }
}
