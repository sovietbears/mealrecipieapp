import { Directive, ElementRef, afterNextRender, inject, input, output, OnDestroy } from '@angular/core';

/**
 * Opens a native <dialog> as a modal when it renders, so it gets the
 * browser's focus trap, inert background, Escape handling and top layer for
 * free. Adds a short closing animation and closes on backdrop taps.
 *
 *   <dialog appModal class="sheet" (closed)="…">
 */
@Directive({
  selector: 'dialog[appModal]',
  host: {
    '(cancel)': 'onCancel($event)',
    '(close)': 'closed.emit()',
    '(click)': 'onClick($event)',
  },
  exportAs: 'modal',
})
export class ModalDirective implements OnDestroy {
  /** Close when the dimmed area around the sheet is tapped. */
  closeOnBackdrop = input(true);
  closed = output<void>();

  private el = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
  private closing = false;
  private fallback?: ReturnType<typeof setTimeout>;

  constructor() {
    afterNextRender(() => {
      if (!this.el.open) this.el.showModal();
    });
  }

  /** Animate out, then close. Safe to call more than once. */
  close(): void {
    if (this.closing || !this.el.open) return;
    this.closing = true;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      this.el.close();
      return;
    }
    this.el.classList.add('is-closing');
    const done = () => {
      clearTimeout(this.fallback);
      this.el.removeEventListener('animationend', done);
      this.el.close();
    };
    this.el.addEventListener('animationend', done);
    this.fallback = setTimeout(done, 260);
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }

  protected onClick(event: MouseEvent): void {
    if (!this.closeOnBackdrop() || event.target !== this.el) return;
    const r = this.el.getBoundingClientRect();
    const inside = event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
    if (!inside) this.close();
  }

  ngOnDestroy(): void {
    clearTimeout(this.fallback);
  }
}
