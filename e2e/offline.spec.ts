import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('devkit-locale', 'en'));
});

test('after one visit, the home page and any tool work without a network', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  // The "works offline" note appears once every file is cached.
  await expect(page.getByTestId('pwa-toast')).toContainText('DevKit now works offline.', { timeout: 20000 });

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();

  // A tool never opened before: its page and code chunk come from the cache.
  await page.goto('/tools/json-schema/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('JSON Schema Validator & Generator');
  await expect(page.getByTestId('schema-result')).toContainText('problems found');
});
