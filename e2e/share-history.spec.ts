import { expect, test, type Page } from '@playwright/test';
import { decodeShareHash } from '../src/lib/share-state';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('devkit-locale')) localStorage.setItem('devkit-locale', 'en');
  });
});

async function copyShareLink(page: Page): Promise<string> {
  await page.getByTestId('share-link').click();
  await expect(page.getByTestId('share-link')).toHaveText('Link copied');
  return page.evaluate(() => navigator.clipboard.readText());
}

test('a share link reopens the tool with the same input', async ({ page, browser }) => {
  await page.goto('/tools/json-formatter/');
  const input = page.locator('textarea').first();
  await input.fill('{"shared":"Grüße 🚀","n":42}');
  await page.getByLabel('Sort Keys').check();

  const link = await copyShareLink(page);
  expect(link).toMatch(/\/tools\/json-formatter\/#s=/);
  // Sharing never rewrites the address bar.
  expect(page.url()).not.toContain('#s=');

  const fresh = await browser.newContext();
  const other = await fresh.newPage();
  await other.goto(link);
  await expect(other.locator('textarea').first()).toHaveValue('{"shared":"Grüße 🚀","n":42}');
  await expect(other.getByLabel('Sort Keys')).toBeChecked();
  // The fragment is consumed so later edits don't leave a stale link behind.
  await expect(other).toHaveURL(/\/tools\/json-formatter\/$/);
  await fresh.close();
});

test('a tampered share link falls back to defaults instead of crashing', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/tools/case-converter/#s=garbage');
  await expect(page.locator('input').first()).toHaveValue('devkitMultilingual_browser-toolkit');
  expect(errors).toEqual([]);
});

test('the AES passphrase never ends up in a share link', async ({ page }) => {
  await page.goto('/tools/aes-encrypt/');
  await page.locator('input').first().fill('hunter2-top-secret');
  await page.locator('textarea').first().fill('meet at noon');

  const link = await copyShareLink(page);
  const values = decodeShareHash(new URL(link).hash);
  expect(values).toMatchObject({ input: 'meet at noon' });
  expect(JSON.stringify(values)).not.toContain('hunter2');
});

test('history records edits and restores them', async ({ page }) => {
  await page.goto('/tools/case-converter/');
  const input = page.locator('input').first();

  await page.getByTestId('history-toggle').click();
  await expect(page.getByTestId('history-panel')).toContainText('Nothing yet');

  await input.fill('firstValue');
  await expect(page.getByTestId('history-toggle')).toHaveText('History (1)', { timeout: 5000 });
  await input.fill('secondValue');
  await expect(page.getByTestId('history-toggle')).toHaveText('History (2)', { timeout: 5000 });

  const panel = page.getByTestId('history-panel');
  await panel.getByRole('button', { name: /firstValue/ }).click();
  await expect(input).toHaveValue('firstValue');
  // Restoring an entry must not add a duplicate.
  await page.waitForTimeout(2000);
  await expect(page.getByTestId('history-toggle')).toHaveText('History (2)');

  // History survives a reload and is per device only.
  await page.reload();
  await expect(page.getByTestId('history-toggle')).toHaveText('History (2)');
  await page.getByTestId('history-toggle').click();
  await page.getByRole('button', { name: 'Clear history' }).click();
  await expect(page.getByTestId('history-toggle')).toHaveText('History');
});

test('opening a tool without edits does not add history', async ({ page }) => {
  await page.goto('/tools/regex-tester/');
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('history-toggle')).toHaveText('History');
});

test('switching language translates the tool labels', async ({ page }) => {
  await page.goto('/tools/text-cleaner/');
  await expect(page.getByText('Remove empty lines').first()).toBeVisible();
  await page.getByRole('button', { name: 'Switch language' }).click();
  await page.getByRole('menuitemradio', { name: /Deutsch/ }).click();
  await expect(page.getByText('Leerzeilen entfernen').first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Zeilen- und Textbereiniger');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
});
