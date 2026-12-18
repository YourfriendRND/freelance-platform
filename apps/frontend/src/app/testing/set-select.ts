import { ComponentFixture } from '@angular/core/testing';

export function setSelect(
  fixture: ComponentFixture<unknown>,
  selector: string,
  value: string,
): void {
  const select = (fixture.nativeElement as ParentNode).querySelector(selector) as HTMLSelectElement;

  select.value = value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  fixture.detectChanges();
}
