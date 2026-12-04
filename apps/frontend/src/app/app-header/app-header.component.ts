import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AuthStore } from '@freelance-platform/client-state';
import { USER_ROLE_LABEL } from '@freelance-platform/shared-types';
import { formatUserName } from '../format';
import { UiHeaderComponent, UiHeaderMode } from '@freelance-platform/ui';

@Component({
  selector: 'app-header',
  imports: [UiHeaderComponent],
  templateUrl: './app-header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppHeaderComponent {
  readonly showBrand = input(true);
  readonly embedded = input(false);
  readonly pageTitle = input('');
  readonly homeHref = input('/welcome');
  readonly browseTasksHref = input('/tasks');
  readonly loginHref = input('/login');
  readonly getStartedHref = input('/register');

  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly headerMode = computed(() =>
    this.authStore.isAuthenticated()
      ? UiHeaderMode.Authenticated
      : UiHeaderMode.Guest,
  );

  protected readonly userName = computed(() => {
    const user = this.authStore.profile() ?? this.authStore.user();

    return user ? formatUserName(user) : '';
  });

  protected readonly userRoleLabel = computed(() => {
    const user = this.authStore.profile() ?? this.authStore.user();

    if (!user) {
      return '';
    }

    return USER_ROLE_LABEL[user.role];
  });

  protected onLogout(): void {
    this.authStore
      .logout()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.router.navigate(['/welcome']);
      });
  }

  protected onProfileClick(): void {
    this.router.navigate(['/profile']);
  }
}
