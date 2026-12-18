import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TaskUnpublishConfirmComponent } from './task-unpublish-confirm.component';

describe('TaskUnpublishConfirmComponent testing', () => {
  let fixture: ComponentFixture<TaskUnpublishConfirmComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskUnpublishConfirmComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskUnpublishConfirmComponent);
    fixture.detectChanges();
  });

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function dialog(): HTMLElement {
    const element = root().querySelector('[role="dialog"]');

    if (!element) {
      throw new Error('Dialog was not found');
    }

    return element as HTMLElement;
  }

  function buttonByLabel(label: string): HTMLButtonElement {
    const match = Array.from(dialog().querySelectorAll('button')).find(
      (button) =>
        button.textContent?.trim() === label || button.getAttribute('aria-label') === label,
    );

    if (!match) {
      throw new Error(`Button "${label}" was not found`);
    }

    return match;
  }

  it('should explain that the task becomes a draft', () => {
    expect(dialog().textContent).toContain(
      'Задача станет черновиком, все отклики будут отклонены',
    );
  });

  it('should emit closed from cancel and the close control', () => {
    const closed = vi.fn();
    const confirmed = vi.fn();

    fixture.componentInstance.closed.subscribe(closed);
    fixture.componentInstance.confirmed.subscribe(confirmed);

    buttonByLabel('Отмена').click();
    buttonByLabel('Закрыть').click();

    expect(closed).toHaveBeenCalledTimes(2);
    expect(confirmed).not.toHaveBeenCalled();
  });

  it('should emit confirmed only from the confirm button', () => {
    const confirmed = vi.fn();

    fixture.componentInstance.confirmed.subscribe(confirmed);
    buttonByLabel('Снять с публикации').click();

    expect(confirmed).toHaveBeenCalledTimes(1);
  });

  it('should disable confirm and cancel while the request is in progress', () => {
    fixture.componentRef.setInput('submitting', true);
    fixture.componentRef.setInput('error', 'Не удалось снять задачу с публикации');
    fixture.detectChanges();

    const confirmed = vi.fn();
    const closed = vi.fn();

    fixture.componentInstance.confirmed.subscribe(confirmed);
    fixture.componentInstance.closed.subscribe(closed);

    const confirmButton = buttonByLabel('Снятие...');
    const cancelButton = buttonByLabel('Отмена');

    expect(confirmButton.disabled).toBe(true);
    expect(cancelButton.disabled).toBe(true);
    expect(dialog().textContent).toContain('Не удалось снять задачу с публикации');

    confirmButton.click();
    cancelButton.click();
    buttonByLabel('Закрыть').click();

    expect(confirmed).not.toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();
  });
});
