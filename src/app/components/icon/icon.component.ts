import { Component, input } from '@angular/core';

export type IconName =
  | 'logo'
  | 'search'
  | 'calendar'
  | 'cart'
  | 'download'
  | 'clock'
  | 'plate'
  | 'flame'
  | 'sunrise'
  | 'sun'
  | 'moon'
  | 'cookie'
  | 'alert'
  | 'inbox'
  | 'plus'
  | 'close'
  | 'check'
  | 'utensils';

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      [attr.stroke-width]="strokeWidth()"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      @switch (name()) {
        @case ('logo') {
          <path d="M7 3v9a3 3 0 0 0 6 0V3" />
          <path d="M10 12v9" />
          <path d="M17 3c-2 0-3 2-3 5s1 5 3 5v8" />
        }
        @case ('utensils') {
          <path d="M7 3v9a3 3 0 0 0 6 0V3" />
          <path d="M10 12v9" />
          <path d="M17 3c-2 0-3 2-3 5s1 5 3 5v8" />
        }
        @case ('search') {
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        }
        @case ('calendar') {
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        }
        @case ('cart') {
          <circle cx="9" cy="20" r="1.4" />
          <circle cx="18" cy="20" r="1.4" />
          <path d="M3 4h2l2.5 12h12l2-9H6" />
        }
        @case ('download') {
          <path d="M12 4v12" />
          <path d="m7 11 5 5 5-5" />
          <path d="M5 20h14" />
        }
        @case ('clock') {
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        }
        @case ('plate') {
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
        }
        @case ('flame') {
          <path d="M12 3c1 3 4 5 4 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3-1-3 1-5 2-8z" />
        }
        @case ('sunrise') {
          <path d="M12 4v4" />
          <path d="m5 9 1.5 1.5M19 9l-1.5 1.5" />
          <path d="M3 18h18" />
          <path d="M5 15a7 7 0 0 1 14 0" />
        }
        @case ('sun') {
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
        }
        @case ('moon') {
          <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        }
        @case ('cookie') {
          <path d="M12 3a9 9 0 1 0 9 9 4 4 0 0 1-4-4 4 4 0 0 1-4-4 1 1 0 0 0-1-1z" />
          <circle cx="9" cy="11" r="0.6" />
          <circle cx="14" cy="14" r="0.6" />
          <circle cx="10" cy="16" r="0.6" />
        }
        @case ('alert') {
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4" />
          <circle cx="12" cy="16" r="0.5" />
        }
        @case ('inbox') {
          <path d="M3 12h5l2 3h4l2-3h5" />
          <path d="M5 12 7 5h10l2 7v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7z" />
        }
        @case ('plus') {
          <path d="M12 5v14M5 12h14" />
        }
        @case ('close') {
          <path d="M6 6l12 12M18 6 6 18" />
        }
        @case ('check') {
          <path d="m5 12 5 5 9-11" />
        }
      }
    </svg>
  `,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 0;
      color: inherit;
    }
    svg { display: block; }
  `],
})
export class IconComponent {
  name = input.required<IconName>();
  size = input<number | string>(18);
  strokeWidth = input<number | string>(1.75);
}
