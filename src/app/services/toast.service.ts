import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  message: string;
  actionLabel?: string;
  action?: () => void;
  timeout: number;
}

/** Brief, non-blocking confirmations ("Added to Monday dinner · Undo"). */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 1;
  private timers = new Map<number, ReturnType<typeof setTimeout>>();

  show(message: string, options: { actionLabel?: string; action?: () => void; timeout?: number } = {}): number {
    const toast: Toast = {
      id: this.nextId++,
      message,
      actionLabel: options.actionLabel,
      action: options.action,
      // Toasts with an action stay long enough to react to (WCAG 2.2.1).
      timeout: options.timeout ?? (options.action ? 8000 : 4000),
    };
    // Keep only the latest few so they never pile up over content.
    this.toasts.update((list) => [...list.slice(-1), toast]);
    this.schedule(toast);
    return toast.id;
  }

  dismiss(id: number): void {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  /** Pause auto-dismiss while the toast is hovered or focused. */
  pause(id: number): void {
    clearTimeout(this.timers.get(id));
  }

  resume(id: number): void {
    const toast = this.toasts().find((t) => t.id === id);
    if (toast) this.schedule(toast);
  }

  runAction(toast: Toast): void {
    toast.action?.();
    this.dismiss(toast.id);
  }

  private schedule(toast: Toast): void {
    clearTimeout(this.timers.get(toast.id));
    this.timers.set(
      toast.id,
      setTimeout(() => this.dismiss(toast.id), toast.timeout)
    );
  }
}
