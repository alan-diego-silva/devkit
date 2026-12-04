import { expect, test } from '@playwright/test';

const storeLocale = (locale: string) => localStorage.setItem('devkit-locale', locale);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(storeLocale, 'en');
});

test('AI JSON repair: fixes the sample, lists fixes, and checks the schema', async ({ page }) => {
  await page.goto('/tools/ai-json-repair/');
  const result = page.getByTestId('repair-result');
  await expect(result).toContainText('Repaired:');
  await expect(result).toContainText('Removed the Markdown code fence');
  await expect(result).toContainText('Closed strings and brackets left open');
  const json = JSON.parse(await page.getByTestId('repaired-json').inputValue());
  expect(json.customer).toEqual({ name: 'Ana Silva', email: 'ana@example' });
  expect(json.gift).toBe(true);

  const schema = page.getByTestId('ai-schema-result');
  await expect(schema).toContainText('/items/1/qty');
  await expect(schema).toContainText('/customer/email');
  await expect(page.getByTestId('retry-prompt')).toHaveValue(/did not match the required JSON schema/);
});

test('AI output cleaner: extracts code, strips Markdown, pulls JSON', async ({ page }) => {
  await page.goto('/tools/ai-output-cleaner/');
  const output = page.getByTestId('cleaner-output');
  await expect(output).toHaveValue(/^export function slugify[\s\S]*toBe\('hello-world'\);$/);
  await expect(output).not.toHaveValue(/Sure!/);

  await page.getByRole('tab', { name: 'Plain text (remove Markdown)' }).click();
  await expect(output).toHaveValue(/Why this works: it lowercases/);
  await expect(output).not.toHaveValue(/\*\*/);
  await expect(output).not.toHaveValue(/[“”’]/);

  await page.getByRole('tab', { name: 'Extract JSON' }).click();
  await page.getByLabel('AI reply').fill('Result: {status: "ok", count: 3,} — done.');
  await expect(output).toHaveValue('{\n  "status": "ok",\n  "count": 3\n}');
});

test('Prompt library: seeds, fills variables, creates, persists and deletes', async ({ page }) => {
  await page.goto('/tools/prompt-builder/');
  await page.getByRole('tab', { name: 'My library' }).click();
  const list = page.getByTestId('prompt-list');
  await expect(list.getByRole('button')).toHaveCount(3);
  await list.getByRole('button', { name: 'Explain an error' }).click();
  await page.getByLabel('language', { exact: true }).fill('Python');
  await page.getByLabel('error', { exact: true }).fill('KeyError: user_id');
  await expect(page.getByTestId('filled-prompt')).toHaveValue(/Explain this Python error[\s\S]*KeyError: user_id$/);

  await page.getByRole('button', { name: 'New prompt' }).click();
  await page.getByLabel('Title', { exact: true }).fill('Release notes');
  await page.getByLabel('Prompt (use {{variable}} for parts that change)').fill('Write release notes for {{version}}');
  await page.reload();
  await page.getByRole('tab', { name: 'My library' }).click();
  await expect(list.getByRole('button', { name: 'Release notes' })).toBeVisible();
  await list.getByRole('button', { name: 'Release notes' }).click();
  await page.getByRole('button', { name: 'Remove' }).click();
  await page.getByRole('button', { name: 'Yes, delete' }).click();
  await expect(list.getByRole('button', { name: 'Release notes' })).toHaveCount(0);
});

test('Prompt library seeds are in the interface language', async ({ page }) => {
  await page.addInitScript(storeLocale, 'de');
  await page.goto('/tools/prompt-builder/');
  await page.getByRole('tab', { name: 'Meine Bibliothek' }).click();
  await expect(page.getByTestId('prompt-list')).toContainText('Pull Request prüfen');
  await expect(page.locator('#pl-body')).toHaveValue(/^Du bist ein erfahrener \{\{language\}\}-Entwickler/);
});

test('Prompt builder: "Save to library" adds the generated prompt to the library', async ({ page }) => {
  await page.goto('/tools/prompt-builder/');
  await page.getByLabel('Template').selectOption('bug-report');
  await page.getByRole('button', { name: 'Save to library' }).click();
  await expect(page.getByRole('tab', { name: 'My library' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Bug report');
  await expect(page.locator('#pl-body')).toHaveValue(/^You are a QA engineer who writes clear, reproducible bug reports\./);
});
