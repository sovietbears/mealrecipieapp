import { Component, DestroyRef, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AppHeaderComponent } from './components/app-header/app-header.component';
import { TabBarComponent } from './components/tab-bar/tab-bar.component';
import { ToastHostComponent } from './components/toast-host/toast-host.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AppHeaderComponent, TabBarComponent, ToastHostComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private router = inject(Router);

  constructor() {
    let lastSection: string | null = null;
    const sub = this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => {
      const section = e.urlAfterRedirects.split(/[/?#]/)[1] ?? '';
      // Opening a recipe (/recipes/12) keeps the list where it was. Switching
      // sections starts at the top and moves focus to the new page heading so
      // screen-reader users hear where they are.
      if (lastSection !== null && section !== lastSection) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        requestAnimationFrame(() => document.getElementById('page-title')?.focus({ preventScroll: true }));
      }
      lastSection = section;
    });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  skipToMain(event: Event): void {
    event.preventDefault();
    const main = document.getElementById('main');
    main?.focus();
    main?.scrollIntoView();
  }
}
