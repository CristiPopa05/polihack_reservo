import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('real registration, profile, refresh, logout, duplicate email and password login', async ({ page }) => {
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  const email = `ui-${randomUUID()}@example.com`;
  const password = 'Test-Reservo-2026!';
  await page.goto('/');
  await page.getByRole('button', { name: 'Nu ai cont? Creează un cont' }).click();
  await page.getByLabel('Nume complet').fill('Andrei Demo');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Parolă', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Creează cont', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Navigație principală' })).toBeVisible();
  await page.getByRole('button', { name: /Profil/ }).click();
  await expect(page.getByRole('heading', { name: 'Andrei Demo', exact: true })).toBeVisible();
  await expect(page.getByText(email, { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Navigație principală' })).toBeVisible();
  await page.getByRole('button', { name: /Profil/ }).click();
  await page.getByRole('button', { name: 'Deconectare', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Intră în cont', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Intră în cont', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Nu ai cont? Creează un cont' }).click();
  await page.getByLabel('Nume complet').fill('Cont duplicat');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Parolă', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Creează cont', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Există deja un cont');
  await page.getByRole('button', { name: 'Ai deja cont? Intră în cont' }).click();
  await page.getByLabel('Parolă', { exact: true }).fill('Wrong-password-2026');
  await page.getByRole('button', { name: 'Intră în cont', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Email sau parolă incorectă');
  await page.getByLabel('Parolă', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Intră în cont', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Navigație principală' })).toBeVisible();
  for (const name of ['Meciuri', 'Competiții', 'Profil']) {
    await page.getByRole('button', { name: new RegExp(name) }).click();
    await expect(page.getByRole('navigation', { name: 'Navigație principală' })).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(failures).toEqual([]);
});

test('forged stored session cannot enter the demo and unconfigured social buttons cannot bypass login', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => sessionStorage.setItem('reservo.session', 'f'.repeat(64)));
  await page.reload();
  await expect(page.getByRole('button', { name: 'Intră în cont', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continuă cu Google' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Continuă cu Apple' })).toBeDisabled();
  expect(await page.evaluate(() => sessionStorage.getItem('reservo.session'))).toBeNull();
});

test('API failure is displayed in the form and does not unlock the application', async ({ page }) => {
  await page.route('**/api/auth/login', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: { message: 'Server temporar indisponibil.' } }) }));
  await page.goto('/');
  await page.getByLabel('Email', { exact: true }).fill('failure@example.com');
  await page.getByLabel('Parolă', { exact: true }).fill('Test-password-2026');
  await page.getByRole('button', { name: 'Intră în cont', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Server temporar indisponibil');
  await expect(page.getByRole('button', { name: 'Intră în cont', exact: true })).toBeEnabled();
  await expect(page.getByRole('navigation', { name: 'Navigație principală' })).toHaveCount(0);
});
