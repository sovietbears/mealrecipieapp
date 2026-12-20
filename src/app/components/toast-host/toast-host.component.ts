import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../services/toast.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-toast-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <div class="toasts no-print" role="status" aria-live="polite" aria-atomic="false">
      @for (t of toast.toasts(); track t.id) {
        <div
          class="toast"
          (mouseenter)="toast.pause(t.id)"
          (mouseleave)="toast.resume(t.id)"
          (focusin)="toast.pause(t.id)"
          (focusout)="toast.resume(t.id)"
        >
          <app-icon name="check-circle" [size]="20" class="toast__icon" />
          <p class="toast__msg">{{ t.message }}</p>
          @if (t.actionLabel) {
            <button type="button" class="toast__action" (click)="toast.runAction(t)">{{ t.actionLabel }}</button>
          }
          <button type="button" class="toast__close" aria-label="Dismiss notification" (click)="toast.dismiss(t.id)">
            <app-icon name="close" [size]="16" [strokeWidth]="2" />
          </button>
        </div>
      }
    </div>
  `,
  styleUrl: './toast-host.component.scss',
})
export class ToastHostComponent {
  protected toast = inject(ToastService);
}
