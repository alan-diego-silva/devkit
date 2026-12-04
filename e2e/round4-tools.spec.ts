import { expect, test } from '@playwright/test';

const storeLocale = (locale: string) => localStorage.setItem('devkit-locale', locale);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(storeLocale, 'en');
});

test('SQL formatter: dialect, keyword case and minify', async ({ page }) => {
  await page.goto('/tools/sql-formatter/');
  const output = page.getByTestId('sql-output');
  await expect(output).toHaveValue(/^SELECT\n {2}o\.id,/);
  await page.getByLabel('Keywords').selectOption('lower');
  await expect(output).toHaveValue(/^select\n/);
  await page.getByLabel('One line (minify)').check();
  await expect(output).toHaveValue(/^select o\.id, c\.name, sum\(i\.qty \* i\.price\) as total from orders o/);
  await expect(output).not.toHaveValue(/\n/);
});

test('XML ↔ JSON: converts both ways and reports XML errors', async ({ page }) => {
  await page.goto('/tools/xml-json/');
  const output = page.getByTestId('xml-output');
  await expect(output).toHaveValue(/"@_id": 1042/);
  await page.getByRole('button', { name: 'Swap' }).click();
  await expect(output).toHaveValue(/<order id="1042" status="paid">/);
  await page.getByRole('tab', { name: 'XML → JSON' }).click();
  await page.locator('#xj-input').fill('<a><b></a>');
  await expect(page.getByRole('alert')).toContainText('Line');
});

test('JSON compare: lists changes and ignores key order', async ({ page }) => {
  await page.goto('/tools/json-diff/');
  const result = page.getByTestId('json-diff-result');
  await expect(result).toContainText('$.roles[1]');
  await expect(result).toContainText('$.address.city');
  await expect(result).toContainText('$.plan');
  await expect(result).not.toContainText('$.id');
  await page.locator('#jd-right').fill(await page.locator('#jd-left').inputValue());
  await expect(result).toContainText('Equivalent JSON');
});

test('URL parser: shows decoded parts and rebuilds the URL when editing', async ({ page }) => {
  await page.goto('/tools/url-parser/');
  await expect(page.getByLabel('Host')).toHaveValue('api.example.com');
  await expect(page.getByLabel('Port')).toHaveValue('8443');
  const params = page.getByTestId('url-params');
  await expect(params.getByLabel('Value').last()).toHaveValue('café au lait');
  await params.getByLabel('Value').first().fill('refunded');
  await expect(page.locator('#url-input')).toHaveValue(/\?status=refunded&from=2026-01-01/);
  await page.getByRole('button', { name: 'Add parameter' }).click();
  await expect(page.locator('#url-input')).toHaveValue(/&key=value#results$/);
});

test('HTTP status: search and class filter', async ({ page }) => {
  await page.goto('/tools/http-status/');
  const results = page.getByTestId('http-results').locator('li');
  await page.getByLabel('Search by code, name or meaning').fill('rate limit');
  await expect(results).toHaveCount(1);
  await expect(results.first()).toContainText('429');
  await page.getByLabel('Search by code, name or meaning').fill('');
  await page.getByRole('button', { name: '5xx' }).click();
  await expect(results.first()).toContainText('500');
  await expect(page.getByTestId('http-results')).not.toContainText('404');
});

test('HTTP status explanations are translated', async ({ page }) => {
  await page.addInitScript(storeLocale, 'fr');
  await page.goto('/tools/http-status/');
  await expect(page.getByTestId('http-results')).toContainText("Aucune ressource n'existe à cette URL");
});

test('Selector tester: CSS and XPath with Playwright locators', async ({ page }) => {
  await page.goto('/tools/selector-tester/');
  const results = page.getByTestId('selector-results');
  await expect(results).toContainText('3 elements match');
  await expect(results).toContainText("page.getByRole('textbox', { name: 'Email' })");
  await page.getByLabel('Selector').fill('button');
  await expect(results).toContainText("page.getByTestId('login-submit')");
  await page.getByRole('tab', { name: 'XPath' }).click();
  await page.getByLabel('Selector').fill("//li[contains(., 'short')]");
  await expect(results).toContainText('1 element matches');
  await expect(results).toContainText('Password is too short');
  await page.getByLabel('Selector').fill('//li[');
  await expect(page.getByRole('alert')).toBeVisible();
});

test('Regex tester: generates from examples and uses the pattern in the Test tab', async ({ page }) => {
  await page.goto('/tools/regex-tester/');
  await page.getByRole('tab', { name: 'Generate from examples' }).click();
  await expect(page.getByTestId('inferred-regex')).toHaveText('^[A-Z]{2}-\\d{4}$');
  await expect(page.getByTestId('regex-check')).toHaveText('All examples are handled correctly');
  await page.getByRole('button', { name: 'Use this pattern' }).click();
  await expect(page.getByRole('tab', { name: 'Test a pattern' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('input').first()).toHaveValue('^[A-Z]{2}-\\d{4}$');
});
