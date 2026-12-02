import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UiButtonComponent, UiPageWrapperComponent } from '@freelance-platform/ui';
import { AppFooterComponent } from '../../../app-footer/app-footer.component';
import { AppHeaderComponent } from '../../../app-header/app-header.component';

@Component({
  selector: 'app-not-found-page',
  imports: [
    UiPageWrapperComponent,
    UiButtonComponent,
    AppHeaderComponent,
    AppFooterComponent,
  ],
  templateUrl: './not-found-page.component.html',
  styleUrl: './not-found-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundPageComponent {
  private readonly router = inject(Router);

  protected onAction(route: string): void {
    void this.router.navigateByUrl(route);
  }
}
