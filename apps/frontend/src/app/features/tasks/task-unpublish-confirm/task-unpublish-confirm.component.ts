import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { UiButtonComponent, UiModalComponent } from '@freelance-platform/ui';

@Component({
  selector: 'app-task-unpublish-confirm',
  imports: [UiModalComponent, UiButtonComponent],
  templateUrl: './task-unpublish-confirm.component.html',
  styleUrl: './task-unpublish-confirm.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskUnpublishConfirmComponent {
  readonly submitting = input(false);
  readonly error = input<string | null>(null);

  readonly confirmed = output<void>();
  readonly closed = output<void>();

  protected onConfirm(): void {
    if (this.submitting()) {
      return;
    }

    this.confirmed.emit();
  }

  protected onClose(): void {
    if (this.submitting()) {
      return;
    }

    this.closed.emit();
  }
}
