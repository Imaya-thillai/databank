import { expect, test } from '@playwright/test';

test('demo user journey across DataTank web app', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');

  // 1. Landing page + simulator disclosure
  await expect(page.getByText(/SIMULATOR/i).first()).toBeVisible();
  await page.getByRole('button', { name: /Try the demo/i }).click();

  // 2. Consent screen
  await expect(page.getByRole('heading', { name: /Before we start/i })).toBeVisible();
  await page.getByRole('button', { name: /Allow & continue/i }).click();

  // 3. Home dashboard with data tank + expiring amber layer
  await expect(page.getByRole('heading', { name: /Your DataTank/i })).toBeVisible();
  await expect(page.getByText(/3,900 MB/i).first()).toBeVisible();
  await expect(page.getByText(/Expiring soon/i).first()).toBeVisible();

  // 4. Simulator: spend 1024 MB (820 MB quota + 204 MB saved), then advance day
  await page.getByRole('button', { name: /^Simulator$/i }).click();
  await page.getByRole('button', { name: /1024 MB/i }).click();
  await page.getByRole('button', { name: /Use 1,024 MB/i }).click();
  await expect(page.getByText(/Used 1,024 MB/i)).toBeVisible();

  await page.getByRole('button', { name: /Advance to next day/i }).click();
  await expect(page.getByText(/Day advanced/i)).toBeVisible();

  // 5. Statement + Forecast + Settings
  await page.getByRole('button', { name: /^Statement$/i }).click();
  await expect(page.getByRole('button', { name: /Download CSV/i })).toBeVisible();

  await page.getByRole('button', { name: /^Forecast$/i }).click();
  await expect(page.getByText(/Estimate/i).first()).toBeVisible();

  await page.getByRole('button', { name: /^Settings$/i }).click();
  await expect(page.getByRole('button', { name: /Delete account/i })).toBeVisible();
});
