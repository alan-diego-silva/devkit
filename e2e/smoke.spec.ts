import { expect, test } from '@playwright/test';
import { en } from '../src/i18n/locales/en';
import { TOOLS } from '../src/tools/registry';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('devkit-locale', 'en'));
});

for (const tool of TOOLS) {
  test(`tool page renders: ${tool.id}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));

    await page.goto(`/tools/${tool.id}/`);
    await expect(page).toHaveTitle(`${en.tools[tool.id].title} · DevKit`);
    await expect(page.getByRole('heading', { name: en.tools[tool.id].title }).first()).toBeVisible();
    await expect(page.getByText(en.common.loadingTool)).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('navigating keeps real paths and back/forward works', async ({ page }) => {
  await page.goto('/');
  await page.getByText(en.tools['jwt-decoder'].title).first().click();
  await expect(page).toHaveURL(/\/tools\/jwt-decoder\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/tools\/jwt-decoder\/$/);
});

test('legacy hash links redirect to paths', async ({ page }) => {
  await page.goto('/#/tool/regex-tester');
  await expect(page).toHaveURL(/\/tools\/regex-tester\/$/);
});

test('no request leaves the origin', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (req) => {
    if (!req.url().startsWith('http://localhost:4173')) external.push(req.url());
  });
  await page.goto('/');
  await page.goto('/tools/json-formatter/');
  await page.waitForLoadState('networkidle');
  expect(external).toEqual([]);
});

for (const [from, to] of [
  ['regex-from-examples', 'regex-tester'],
  ['prompt-library', 'prompt-builder'],
  ['word-counter', 'token-counter'],
  ['aes-encrypt', 'hash-generator'],
]) {
  test(`old URL /tools/${from}/ lands on /tools/${to}/`, async ({ page }) => {
    await page.goto(`/tools/${from}/`);
    await expect(page).toHaveURL(new RegExp(`/tools/${to}/$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.tools[to].title);
  });
}
