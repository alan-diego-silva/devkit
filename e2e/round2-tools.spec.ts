import { expect, test } from '@playwright/test';

const storeLocale = (locale: string) => localStorage.setItem('devkit-locale', locale);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(storeLocale, 'en');
});

test('JSON Schema: reports errors, then generates a schema that validates its sample', async ({ page }) => {
  await page.goto('/tools/json-schema/');
  const result = page.getByTestId('schema-result');
  await expect(result).toContainText('problems found');
  await expect(result).toContainText('/email');
  await expect(result).toContainText('additionalProperties');

  await page.getByRole('tab', { name: 'Generate schema from JSON' }).click();
  await expect(page.getByTestId('generated-schema')).toHaveValue(/"\$schema": "http:\/\/json-schema\.org\/draft-07\/schema#"/);
  await page.getByRole('button', { name: 'Use to validate' }).click();
  await expect(page.getByTestId('schema-result')).toContainText('Valid: the JSON matches the schema');
});

test('Edge cases: boundaries follow the range, card and IBAN checks work', async ({ page }) => {
  await page.goto('/tools/edge-cases/');
  await page.getByLabel('min', { exact: true }).fill('1');
  await page.getByLabel('max', { exact: true }).fill('100');
  const boundaries = page.getByTestId('number-boundaries');
  await expect(boundaries).toContainText('0');
  await expect(boundaries).toContainText('101');

  await page.getByRole('tab', { name: 'Cards and IBAN' }).click();
  await page.getByLabel('Check a card number').fill('4111 1111 1111 1111');
  await expect(page.getByTestId('card-check')).toHaveText('Passes the Luhn check');
  await page.getByLabel('Check a card number').fill('4111 1111 1111 1112');
  await expect(page.getByTestId('card-check')).toHaveText('Fails the Luhn check');
  await page.getByLabel('Check an IBAN').fill('DE89 3704 0044 0532 0130 00');
  await expect(page.getByTestId('iban-check')).toHaveText('Valid IBAN checksum');
  await expect(page.getByTestId('ibans').locator('code').first()).toHaveText(/^PT\d{2}( \d{4}){5} \d$/);

  await page.getByRole('tab', { name: 'Tricky strings' }).click();
  await expect(page.getByText('⟨U+200B⟩').first()).toBeVisible();
});

test('JUnit viewer: totals, failure filter and messages', async ({ page }) => {
  await page.goto('/tools/junit-viewer/');
  const totals = page.getByTestId('junit-totals');
  await expect(totals).toContainText('5');
  await expect(totals).toContainText('75%');
  await page.getByLabel('Show').selectOption('problems');
  const suites = page.getByTestId('junit-suites');
  await expect(suites).toContainText('rejects an expired card');
  await expect(suites).toContainText('Expected error banner to be visible');
  await expect(suites).not.toContainText('logs in with email');
});

test('Gherkin: finds problems, formats in place, and works in Portuguese', async ({ page }) => {
  await page.goto('/tools/gherkin/');
  const issues = page.getByTestId('gherkin-issues');
  await expect(issues).toContainText('Scenario "Expired card" has no Then step');
  await page.getByRole('button', { name: 'Format in place' }).click();
  await expect(page.locator('#gh-source')).toHaveValue(/\n {4}When I pay with my saved card\n/);
  await expect(page.locator('#gh-source')).toHaveValue(/\| total \| code {3}\| final \|/);
});

test('Gherkin in Portuguese uses Portuguese keywords and messages', async ({ page }) => {
  await page.addInitScript(storeLocale, 'pt');
  await page.goto('/tools/gherkin/');
  await expect(page.locator('#gh-source')).toHaveValue(/^# language: pt\n@checkout\nFuncionalidade: Pagamento/);
  await expect(page.getByTestId('gherkin-issues')).toContainText('O cenário "Cartão vencido" não tem passo Então');
});
