import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

/** −/+ control for servings, announced as "4 servings" to assistive tech. */
@Component({
  selector: 'app-servings-stepper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <div class="stepper" [class.stepper--sm]="size() === 'sm'" role="group" [attr.aria-label]="label()">
      <button type="button" (click)="change(-1)" [disabled]="value() <= min()" [attr.aria-label]="'Fewer servings' + forText()">
        <app-icon name="minus" [size]="18" [strokeWidth]="2.25" />
      </button>
      <output class="stepper__value" aria-live="polite" [attr.aria-label]="valueText()">{{ value() }}</output>
      <button type="button" (click)="change(1)" [disabled]="value() >= max()" [attr.aria-label]="'More servings' + forText()">
        <app-icon name="plus" [size]="18" [strokeWidth]="2.25" />
      </button>
    </div>
  `,
  styles: [':host { display: inline-flex; }'],
})
export class ServingsStepperComponent {
  value = input.required<number>();
  min = input(1);
  max = input(50);
  size = input<'md' | 'sm'>('md');
  /** Optional recipe name so several steppers on one page are distinguishable. */
  forName = input<string>('');
  valueChange = output<number>();

  protected label = computed(() => (this.forName() ? `Servings for ${this.forName()}` : 'Servings'));
  protected forText = computed(() => (this.forName() ? ` for ${this.forName()}` : ''));
  protected valueText = computed(() => `${this.value()} serving${this.value() === 1 ? '' : 's'}`);

  change(delta: number): void {
    const next = Math.min(this.max(), Math.max(this.min(), this.value() + delta));
    if (next !== this.value()) this.valueChange.emit(next);
  }
}
