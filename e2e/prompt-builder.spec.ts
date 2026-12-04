import { expect, test } from '@playwright/test';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

const storeLocale = (locale: string) => localStorage.setItem('devkit-locale', locale);

test('builds an XML prompt from a template and the pasted input', async ({ page }) => {
  await page.addInitScript(storeLocale, 'en');
  await page.goto('/tools/prompt-builder/');
  const output = page.getByTestId('generated-prompt');

  await expect(output).toHaveValue(/^You are a senior software engineer doing a careful code review\./);
  await page.getByLabel('Input', { exact: true }).fill('function add(a, b) { return a - b; }');
  await expect(output).toHaveValue(/<input>\nfunction add\(a, b\) \{ return a - b; \}\n<\/input>/);
  await expect(output).toHaveValue(/ask me clarifying questions/);

  await page.getByLabel('Template').selectOption('test-cases');
  await expect(output).toHaveValue(/^You are a senior QA engineer\./);
  // Switching templates keeps what the user pasted.
  await expect(output).toHaveValue(/function add/);

  await page.getByLabel('Prompt style').selectOption('markdown');
  await expect(output).toHaveValue(/## Input\n\n```\nfunction add/);
  await expect(page.getByTestId('token-estimate')).toHaveText(/≈ \d+ tokens/);
});

test('templates and prompt headings follow the interface language', async ({ page }) => {
  await page.addInitScript(storeLocale, 'pt');
  await page.goto('/tools/prompt-builder/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Criador e biblioteca de prompts de IA');
  await page.getByLabel('Formato do prompt').selectOption('markdown');
  const output = page.getByTestId('generated-prompt');
  await expect(output).toHaveValue(/^Você é um engenheiro de software sênior/);
  await expect(output).toHaveValue(/## Tarefa/);
  await expect(output).toHaveValue(/## Restrições\n\n- Cite as linhas exatas/);
});

test('a shared prompt opens with the same fields', async ({ page, browser }) => {
  await page.addInitScript(storeLocale, 'en');
  await page.goto('/tools/prompt-builder/');
  await page.getByLabel('Template').selectOption('bug-report');
  await page.getByLabel('Context', { exact: true }).fill('Checkout page, Safari 18');

  await page.getByTestId('share-link').click();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const fresh = await browser.newContext();
  const other = await fresh.newPage();
  await other.addInitScript(storeLocale, 'en');
  await other.goto(link);
  await expect(other.getByLabel('Template')).toHaveValue('bug-report');
  await expect(other.getByTestId('generated-prompt')).toHaveValue(/<context>\nCheckout page, Safari 18\n<\/context>/);
  await fresh.close();
});
