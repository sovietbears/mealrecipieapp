import { ChangeDetectionStrategy, Component, effect, input, signal } from '@angular/core';
import { MethodStep } from '../../models/recipe.model';
import { IconComponent } from '../icon/icon.component';

/** Numbered steps; tap a step to mark it done while cooking. */
@Component({
  selector: 'app-method-steps',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  templateUrl: './method-steps.component.html',
  styleUrl: './method-steps.component.scss',
})
export class MethodStepsComponent {
  steps = input.required<MethodStep[]>();
  protected done = signal<ReadonlySet<number>>(new Set());

  constructor() {
    effect(() => {
      this.steps();
      this.done.set(new Set());
    });
  }

  toggle(step: number): void {
    this.done.update((s) => {
      const next = new Set(s);
      if (next.has(step)) next.delete(step);
      else next.add(step);
      return next;
    });
  }
}
