import { expect, test, type Response } from '@playwright/test';
import {
  loginUserByUi,
  logoutUserByUi,
  registerUserByUi,
  waitForAppPath,
} from '../support/auth';
import { UserRole } from '@freelance-platform/shared-types';
import { createRegisterUser } from '../support/users';

async function expectAuthSessionSnapshot(response: Response): Promise<void> {
  const body: Record<string, unknown> = await response.json();

  expect(response.status()).toBe(200);
  expect(body).not.toHaveProperty('email');
  expect(body).not.toHaveProperty('bio');
  expect(body).not.toHaveProperty('skills');
}

test('shows the current user on profile after session me', async ({ page }) => {
  const user = createRegisterUser('current-user');
  const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ');

  await registerUserByUi(page, user);
  await loginUserByUi(page, {
    email: user.email,
    password: user.password,
  });

  const sessionResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes('/api/auth/me') &&
      response.request().method() === 'GET',
  );
  const profileResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes('/api/users/me') &&
      response.request().method() === 'GET',
  );

  await page.goto('/profile');

  const sessionResponse = await sessionResponsePromise;
  const profileResponse = await profileResponsePromise;
  const profileBody: { email?: string } = await profileResponse.json();

  await expectAuthSessionSnapshot(sessionResponse);
  expect(profileResponse.status()).toBe(200);
  expect(profileBody.email).toBe(user.email);
  await waitForAppPath(page, '/profile');
  await expect(page.getByRole('button', { name: 'Профиль' })).toBeVisible();
  await expect(page.locator('.ui-header__user-name')).toHaveText(displayName);
  await expect(page.getByRole('heading', { name: displayName })).toBeVisible();
  await expect(page.getByText(user.email)).toBeVisible();
});

test('shows the current user on analytics after profile me', async ({ page }) => {
  const user = createRegisterUser('analytics-customer');
  const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ');

  await registerUserByUi(page, user);
  await loginUserByUi(page, {
    email: user.email,
    password: user.password,
  });

  const sessionResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes('/api/auth/me') &&
      response.request().method() === 'GET',
  );
  const profileResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes('/api/users/me') &&
      response.request().method() === 'GET',
  );

  await page.goto('/analytics');

  const sessionResponse = await sessionResponsePromise;
  const profileResponse = await profileResponsePromise;
  const profileBody: { email?: string } = await profileResponse.json();

  await expectAuthSessionSnapshot(sessionResponse);
  expect(profileResponse.status()).toBe(200);
  expect(profileBody.email).toBe(user.email);
  await waitForAppPath(page, '/analytics');
  await expect(
    page.getByRole('heading', { name: `С возвращением, ${displayName}!` }),
  ).toBeVisible();
});

test('shows the freelancer profile card from users me', async ({ page }) => {
  const user = createRegisterUser('analytics-freelancer', UserRole.Freelancer);
  const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ');

  await registerUserByUi(page, user);
  await loginUserByUi(page, {
    email: user.email,
    password: user.password,
  });

  const sessionResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes('/api/auth/me') &&
      response.request().method() === 'GET',
  );
  const profileResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes('/api/users/me') &&
      response.request().method() === 'GET',
  );

  await page.goto('/analytics');

  const sessionResponse = await sessionResponsePromise;
  const profileResponse = await profileResponsePromise;
  const profileBody: { email?: string } = await profileResponse.json();

  await expectAuthSessionSnapshot(sessionResponse);
  expect(profileResponse.status()).toBe(200);
  expect(profileBody.email).toBe(user.email);
  await waitForAppPath(page, '/analytics');
  await expect(
    page.getByRole('heading', { name: `С возвращением, ${displayName}!` }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ваш профиль' })).toBeVisible();
  await expect(page.locator('.analytics-profile__name')).toHaveText(displayName);
});

test('keeps the user on profile after session refresh', async ({ page }) => {
  const user = createRegisterUser('refresh-session');
  const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ');

  await registerUserByUi(page, user);
  await loginUserByUi(page, {
    email: user.email,
    password: user.password,
  });

  const refreshResponse = await page.request.post('/api/auth/refresh', {
    data: {},
  });

  expect(refreshResponse.status()).toBe(200);

  const profileResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes('/api/users/me') &&
      response.request().method() === 'GET',
  );

  await page.goto('/profile');

  const profileResponse = await profileResponsePromise;

  expect(profileResponse.status()).toBe(200);
  await waitForAppPath(page, '/profile');
  await expect(page.getByRole('heading', { name: displayName })).toBeVisible();
  await expect(page.getByText(user.email)).toBeVisible();
});

test('shows the saved name in the header without another auth me', async ({ page }) => {
  const user = createRegisterUser('rename-session');
  const savedName = ['Мария', user.lastName].filter(Boolean).join(' ');

  await registerUserByUi(page, user);
  await loginUserByUi(page, {
    email: user.email,
    password: user.password,
  });
  await page.goto('/profile');
  await waitForAppPath(page, '/profile');
  await page.getByRole('button', { name: 'Редактировать', exact: true }).click();
  await page.locator('#profile-first-name').fill('Мария');

  let authMeCount = 0;
  const countAuthMe = (request: { url: () => string; method: () => string }): void => {
    if (request.method() === 'GET' && request.url().includes('/api/auth/me')) {
      authMeCount += 1;
    }
  };

  page.on('request', countAuthMe);

  const saveResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes('/api/users/') &&
      response.request().method() === 'PATCH',
  );

  await page.getByRole('button', { name: 'Сохранить' }).click();

  const saveResponse = await saveResponsePromise;

  expect(saveResponse.status()).toBe(200);
  expect(authMeCount).toBe(0);
  await expect(page.locator('.ui-header__user-name')).toHaveText(savedName);
  page.off('request', countAuthMe);
});

test('logout and blocks profile for a guest', async ({ page }) => {
  const user = createRegisterUser('logout-session');

  await registerUserByUi(page, user);
  await loginUserByUi(page, {
    email: user.email,
    password: user.password,
  });
  await logoutUserByUi(page);

  await expect(
    page.getByRole('heading', {
      name: 'Найдите идеального исполнителя для следующего проекта',
    }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Войти' })).toBeVisible();

  await page.goto('/profile');
  await waitForAppPath(page, '/not-found');
  await expect(
    page.getByRole('heading', { name: 'Страница не найдена' }),
  ).toBeVisible();
});
