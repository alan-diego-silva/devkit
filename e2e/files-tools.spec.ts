import fs from 'node:fs';
import { expect, test, type Download, type Page } from '@playwright/test';
import { strToU8, zipSync } from 'fflate';
import { jpegWithExif } from '../src/lib/__tests__/fixtures/photos';

const storeLocale = (locale: string) => localStorage.setItem('devkit-locale', locale);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(storeLocale, 'en');
});

async function downloadOf(page: Page, click: () => Promise<void>): Promise<{ download: Download; bytes: Buffer }> {
  const [download] = await Promise.all([page.waitForEvent('download'), click()]);
  const path = await download.path();
  return { download, bytes: fs.readFileSync(path!) };
}

test('test files: exact size download and valid image samples', async ({ page }) => {
  await page.goto('/tools/test-files/');
  await page.getByLabel('Size', { exact: true }).fill('5');
  await expect(page.getByTestId('exact-bytes')).toContainText('5,242,880 bytes');
  const sized = await downloadOf(page, () => page.getByRole('button', { name: 'Download', exact: true }).click());
  expect(sized.bytes.length).toBe(5 * 1024 * 1024);
  expect(sized.download.suggestedFilename()).toBe('test-file.bin');

  for (const [name, mime] of [['sample.jpg', 'image/jpeg'], ['sample.png', 'image/png'], ['sample.gif', 'image/gif']]) {
    const { bytes } = await downloadOf(page, () => page.getByTestId('sample-files').getByRole('button', { name }).click());
    const width = await page.evaluate(async ([b64, type]) => {
      const img = new Image();
      img.src = `data:${type};base64,${b64}`;
      await img.decode();
      return img.naturalWidth;
    }, [bytes.toString('base64'), mime]);
    expect(width, name).toBeGreaterThan(0);
  }

  const tricky = await downloadOf(page, () => page.getByRole('button', { name: 'Download: Double extension (.exe)' }).click());
  expect(tricky.download.suggestedFilename()).toBe('invoice.pdf.exe');
});

test('ZIP: lists, warns about zip slip, previews and extracts', async ({ page }) => {
  await page.goto('/tools/zip-tool/');
  const archive = zipSync({ 'docs/readme.txt': strToU8('hello from the zip'), '../evil.sh': strToU8('echo hi') });
  await page.locator('input[type=file]').setInputFiles({ name: 'test.zip', mimeType: 'application/zip', buffer: Buffer.from(archive) });
  await expect(page.getByTestId('zip-summary')).toContainText('2 entries');
  await expect(page.getByTestId('zip-warnings')).toContainText('zip slip');
  const row = page.getByTestId('zip-entries').getByRole('row', { name: /docs\/readme\.txt/ });
  await row.getByRole('button', { name: 'View' }).click();
  await expect(page.getByTestId('zip-preview')).toHaveValue('hello from the zip');
  const { bytes } = await downloadOf(page, () => row.getByRole('button', { name: 'Download: docs/readme.txt' }).click());
  expect(bytes.toString()).toBe('hello from the zip');
});

test('ZIP: creates an archive from dropped files', async ({ page }) => {
  await page.goto('/tools/zip-tool/');
  await page.getByRole('tab', { name: 'Create a ZIP' }).click();
  await page.locator('input[type=file]').setInputFiles([
    { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('A') },
    { name: 'b.txt', mimeType: 'text/plain', buffer: Buffer.from('B') },
  ]);
  await expect(page.getByTestId('zip-new-files').locator('li')).toHaveCount(2);
  const { bytes } = await downloadOf(page, () => page.getByRole('button', { name: 'Download ZIP' }).click());
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
});

test('File ↔ Base64: encodes a file and decodes it back', async ({ page }) => {
  await page.goto('/tools/file-base64/');
  await page.locator('input[type=file]').setInputFiles({ name: 'hi.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(page.getByTestId('base64-output')).toHaveValue('data:text/plain;base64,aGVsbG8=');
  await page.getByRole('tab', { name: 'Base64 → file' }).click();
  await page.getByLabel('Base64 or data URL').fill('data:text/plain;base64,aGVsbG8=');
  const { bytes } = await downloadOf(page, () => page.getByTestId('decoded-file').getByRole('button', { name: 'Download' }).click());
  expect(bytes.toString()).toBe('hello');
});

test('Photo metadata: shows GPS and downloads a clean copy', async ({ page }) => {
  await page.goto('/tools/image-metadata/');
  await page.locator('input[type=file]').setInputFiles({ name: 'holiday.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpegWithExif()) });
  await expect(page.getByTestId('gps-warning')).toContainText('38.70000');
  await expect(page.getByTestId('exif-fields')).toContainText('DevKitCam');
  const { download, bytes } = await downloadOf(page, () => page.getByRole('button', { name: 'Download a copy without metadata' }).click());
  expect(download.suggestedFilename()).toBe('holiday-clean.jpg');
  expect(bytes.includes(Buffer.from('DevKitCam'))).toBe(false);
  await expect(page.getByTestId('clean-result')).toContainText('Removed 2 blocks');
  await expect(page.getByTestId('clean-result')).toContainText('The clean copy has no metadata left.');
});
