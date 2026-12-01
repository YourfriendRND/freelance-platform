import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NotFoundPageComponent } from './not-found-page.component';

describe('NotFoundPageComponent testing', () => {
  let fixture: ComponentFixture<NotFoundPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotFoundPageComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(NotFoundPageComponent);
  });

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  it('should show the title and a link to welcome', () => {
    fixture.detectChanges();

    const link = root().querySelector('a');

    expect(root().textContent).toContain('Страница не найдена');
    expect(link?.textContent?.trim()).toBe('На главную');
    expect(link?.getAttribute('href')).toBe('/welcome');
  });
});
