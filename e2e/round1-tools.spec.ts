import { expect, test } from '@playwright/test';

const storeLocale = (locale: string) => localStorage.setItem('devkit-locale', locale);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(storeLocale, 'en');
});

test('fake data: same seed gives the same rows, and SQL export works', async ({ page }) => {
  await page.goto('/tools/mock-data/');
  const output = page.getByTestId('mock-output');
  const first = await output.inputValue();
  expect(JSON.parse(first)).toHaveLength(10);

  await page.getByLabel('Seed').fill('7');
  const other = await output.inputValue();
  expect(other).not.toBe(first);
  await page.getByLabel('Seed').fill('42');
  await expect(output).toHaveValue(first);

  await page.getByLabel('Format').selectOption('sql');
  await page.getByLabel('Table name').fill('customers');
  await expect(output).toHaveValue(/^INSERT INTO "customers" \("id", "name", "email"/);

  await page.getByLabel('Schema (one field per line)').fill('id: id\nage: nope');
  await expect(page.getByTestId('schema-errors')).toContainText('unknown type "nope"');
});

test('JSON to types: TypeScript and Zod', async ({ page }) => {
  await page.goto('/tools/json-to-types/');
  const output = page.getByTestId('types-output');
  await expect(output).toHaveValue(/export interface User \{/);
  await expect(output).toHaveValue(/coupon: null \| string;/);
  await page.getByLabel('Generate').selectOption('zod');
  await expect(output).toHaveValue(/note: z\.string\(\)\.optional\(\),/);
  await page.locator('#jt-input').fill('{ broken');
  await expect(page.getByRole('alert')).toBeVisible();
});

test('cURL converter: switches between fetch, axios and Python', async ({ page }) => {
  await page.goto('/tools/curl-converter/');
  const output = page.getByTestId('curl-output');
  await expect(output).toHaveValue(/await fetch\("https:\/\/api\.example\.com\/v1\/orders\?status=open"/);
  await page.getByRole('tab', { name: 'Python requests' }).click();
  await expect(output).toHaveValue(/response = requests\.request\("POST", url, headers=headers, json=payload\)/);
  await expect(output).toHaveValue(/"express": True/);
  await page.getByRole('tab', { name: 'axios' }).click();
  await expect(output).toHaveValue(/import axios from 'axios';/);
});

test('token calculator: cost follows text, output tokens and prices', async ({ page }) => {
  await page.goto('/tools/token-counter/');
  await page.getByLabel('Text, prompt or document').fill('word '.repeat(4000));
  await expect(page.getByTestId('token-total')).toHaveText(/≈ [\d,]+/);
  const table = page.getByTestId('cost-table');
  await expect(table.getByRole('row')).toHaveCount(5);
  await page.getByRole('button', { name: 'Add model' }).click();
  await expect(table.getByRole('row')).toHaveCount(6);
  const firstCost = table.getByRole('row').nth(1).locator('td').nth(3);
  const before = await firstCost.textContent();
  await page.getByLabel('Expected output tokens').fill('50000');
  await expect(firstCost).not.toHaveText(before ?? '');
});

test('HAR viewer: loads a file, filters failures and copies a request as cURL', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/tools/har-viewer/');
  const har = {
    log: {
      entries: [
        {
          startedDateTime: '2026-12-01T10:00:00.000Z',
          time: 80,
          request: { method: 'GET', url: 'https://shop.test/', headers: [] },
          response: { status: 200, statusText: 'OK', headers: [], content: { size: 900, mimeType: 'text/html' } },
        },
        {
          startedDateTime: '2026-12-01T10:00:00.100Z',
          time: 650,
          request: { method: 'POST', url: 'https://api.shop.test/cart', headers: [{ name: 'Content-Type', value: 'application/json' }], postData: { text: '{"sku":"PEN"}' } },
          response: { status: 503, statusText: 'Service Unavailable', headers: [], content: { size: 20, mimeType: 'application/json', text: '{"error":"down"}' } },
        },
      ],
    },
  };
  await page.locator('input[type=file]').setInputFiles({ name: 'session.har', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(har)) });

  await expect(page.getByTestId('har-summary')).toContainText('2');
  const rows = page.getByTestId('har-table').locator('tbody tr');
  await expect(rows).toHaveCount(2);
  await page.getByLabel('Status', { exact: true }).selectOption('failed');
  await expect(rows).toHaveCount(1);
  await rows.first().click();
  await expect(page.getByTestId('har-details')).toContainText('{"error":"down"}');
  await page.getByRole('button', { name: 'Copy as cURL' }).click();
  const curl = await page.evaluate(() => navigator.clipboard.readText());
  expect(curl).toContain("curl 'https://api.shop.test/cart'");
  expect(curl).toContain(`--data-raw '{"sku":"PEN"}'`);
});
