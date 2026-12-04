import 'reflect-metadata';
import * as x509 from '@peculiar/x509';
import { expect, test } from '@playwright/test';

const storeLocale = (locale: string) => localStorage.setItem('devkit-locale', locale);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(storeLocale, 'en');
});

async function certificate(cn: string, days: number): Promise<string> {
  const alg = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' } as const;
  const keys = await crypto.subtle.generateKey(alg, true, ['sign', 'verify']);
  const cert = await x509.X509CertificateGenerator.createSelfSigned({
    serialNumber: '0a1b',
    name: `CN=${cn}`,
    notBefore: new Date(Date.now() - 86_400_000),
    notAfter: new Date(Date.now() + days * 86_400_000),
    keys,
    signingAlgorithm: alg,
    extensions: [new x509.SubjectAlternativeNameExtension([{ type: 'dns', value: cn }])],
  });
  return cert.toString('pem');
}

test('log viewer: counts levels, groups errors and filters', async ({ page }) => {
  await page.goto('/tools/log-viewer/');
  const filters = page.getByTestId('level-filters');
  await expect(filters).toContainText('error · 3');
  await expect(page.getByTestId('top-errors')).toContainText('2×');
  await expect(page.getByTestId('top-errors')).toContainText('Payment failed for order <n>: card_declined');
  await filters.getByRole('button', { name: /^info/ }).click();
  await filters.getByRole('button', { name: /^debug/ }).click();
  await expect(page.getByTestId('log-entries')).not.toContainText('Server listening');
  await page.getByLabel('Search').fill('checkout');
  await expect(page.getByTestId('log-count')).toContainText('Showing 1 of 9 entries');
  await page.getByTestId('log-entries').getByRole('button').first().click();
  await expect(page.getByTestId('log-entries')).toContainText('at CheckoutService.pay');
});

test('.env comparer: masks values, finds missing keys and is never shared', async ({ page }) => {
  await page.goto('/tools/env-compare/');
  await expect(page.getByTestId('env-summary')).toContainText('2 missing');
  const table = page.getByTestId('env-table');
  await expect(table).toContainText('REDIS_URL');
  await expect(table).not.toContainText('s3cr3t-pass');
  await expect(table).toContainText('•••••••• (11)');
  await page.getByLabel('Show values').check();
  await expect(table).toContainText('s3cr3t-pass');
  await expect(page.getByTestId('share-link')).toHaveCount(0);
  await expect(page.getByTestId('history-toggle')).toHaveCount(0);
});

test('certificate decoder: reads a chain, expiry and order', async ({ page }) => {
  await page.goto('/tools/certificate/');
  const leaf = await certificate('shop.example.test', 10);
  const other = await certificate('unrelated.test', 400);
  await page.getByLabel('Certificate (PEM)').fill(`${leaf}\n${other}`);
  const list = page.getByTestId('cert-list');
  await expect(list).toContainText('CN=shop.example.test');
  await expect(list).toContainText('dns:shop.example.test');
  await expect(list).toContainText(/Valid for (9|10) more days/);
  await expect(list).toContainText('ECDSA P-256');
  await expect(page.getByTestId('chain-check')).toContainText('not in order');
});

test('CSV analyzer: duplicates, ragged rows and mixed types', async ({ page }) => {
  await page.goto('/tools/csv-analyzer/');
  await expect(page.getByTestId('csv-summary')).toContainText('6 rows · 6 columns · delimiter ";"');
  const issues = page.getByTestId('csv-issues');
  await expect(issues).toContainText('Row 5 is a duplicate of row 2');
  await expect(issues).toContainText('Row 6 has 5 cells instead of 6');
  const ageRow = page.getByTestId('csv-columns').getByRole('row', { name: /^age/ });
  await expect(ageRow).toContainText('mixed');
  const [download] = await Promise.all([page.waitForEvent('download'), issues.getByRole('button', { name: 'Download problem rows' }).click()]);
  expect(download.suggestedFilename()).toBe('problem-rows.csv');
});

test('"Send to…": repaired JSON goes straight into the schema validator', async ({ page }) => {
  await page.goto('/tools/ai-json-repair/');
  await page.getByTestId('send-to').click();
  await page.getByRole('menuitem', { name: /JSON Schema Validator/ }).click();
  await expect(page).toHaveURL(/\/tools\/json-schema\/$/);
  await expect(page.locator('#js-data')).toHaveValue(/"customer": \{\n\s+"name": "Ana Silva"/);
});

test('"Send to…": a HAR request opens in the cURL converter', async ({ page }) => {
  await page.goto('/tools/har-viewer/');
  const har = { log: { entries: [{ startedDateTime: '2026-12-01T10:00:00Z', time: 10, request: { method: 'POST', url: 'https://api.test/cart', headers: [], postData: { text: '{"a":1}' } }, response: { status: 201, headers: [], content: { size: 2, mimeType: 'application/json' } } }] } };
  await page.locator('input[type=file]').setInputFiles({ name: 's.har', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(har)) });
  await expect(page.getByTestId('send-to')).toHaveCount(0);
  await page.getByTestId('har-table').locator('tbody tr').first().click();
  await page.getByTestId('send-to').click();
  await page.getByRole('menuitem', { name: /cURL to Code/ }).click();
  await expect(page).toHaveURL(/\/tools\/curl-converter\/$/);
  await expect(page.getByTestId('curl-output')).toHaveValue(/fetch\("https:\/\/api\.test\/cart"/);
});
