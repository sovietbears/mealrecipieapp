import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type Theme = 'light' | 'dark';
const THEME_KEY = 'mealplanner-theme';
const THEME_COLORS: Record<Theme, string> = { light: '#f7f5f0', dark: '#121413' };

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly theme = signal<Theme>('light');

  constructor() {
    if (!this.isBrowser) return;

    // index.html applies the theme before first paint; adopt whatever it chose.
    const applied = document.documentElement.getAttribute('data-theme');
    this.apply(applied === 'dark' || applied === 'light' ? applied : this.systemTheme());

    // Follow the OS setting until the user picks a theme themselves.
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!this.storedTheme()) this.apply(e.matches ? 'dark' : 'light');
    });
  }

  toggle(): void {
    const next: Theme = this.theme() === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* private mode: theme still changes for this visit */
    }
    this.apply(next);
  }

  private apply(theme: Theme): void {
    this.theme.set(theme);
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    // Keep the iOS status bar / Safari toolbar tint in step with the theme.
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
      m.setAttribute('content', THEME_COLORS[theme]);
    });
  }

  private storedTheme(): Theme | null {
    try {
      const v = localStorage.getItem(THEME_KEY);
      return v === 'light' || v === 'dark' ? v : null;
    } catch {
      return null;
    }
  }

  private systemTheme(): Theme {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}
