import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { createZip, extractEntry, isUnsafePath, listZip, textPreview } from '../zip';
import { bytesToBase64, decodeBase64Input, extensionFor, fixtureJson, toDataUrl } from '../file-base64';
import { mapLink, readPhotoMetadata, stripJpeg, stripMetadata, stripPng } from '../image-metadata';
import { getSample } from '../test-files';
import { jpegWithExif, pngWithText } from './fixtures/photos';

describe('zip', () => {
  const archive = zipSync({
    'docs/readme.txt': [strToU8('hello zip'), { level: 6, mtime: new Date(2026, 0, 15, 10, 30, 0) }],
    'data.bin': [new Uint8Array(1000), { level: 9 }],
    'empty/': new Uint8Array(0),
  });

  it('lists entries with sizes, dates and folders', () => {
    const { entries, totalSize, warnings } = listZip(archive);
    expect(entries.map((e) => e.name)).toEqual(['docs/readme.txt', 'data.bin', 'empty/']);
    expect(entries[0]).toMatchObject({ size: 9, isDir: false, encrypted: false });
    expect(entries[0].date?.getFullYear()).toBe(2026);
    expect(entries[1].compressedSize).toBeLessThan(entries[1].size);
    expect(entries[2].isDir).toBe(true);
    expect(totalSize).toBe(1009);
    expect(warnings).toEqual([]);
  });

  it('extracts one entry and previews text', () => {
    expect(new TextDecoder().decode(extractEntry(archive, 'docs/readme.txt'))).toBe('hello zip');
    expect(() => extractEntry(archive, 'missing.txt')).toThrow();
    expect(textPreview(strToU8('plain text'))).toBe('plain text');
    expect(textPreview(new Uint8Array([0, 1, 2]))).toBeNull();
  });

  it('flags zip-slip paths', () => {
    expect(isUnsafePath('../../etc/passwd')).toBe(true);
    expect(isUnsafePath('a/../../b')).toBe(true);
    expect(isUnsafePath('/abs/path')).toBe(true);
    expect(isUnsafePath('C:\\Windows\\x')).toBe(true);
    expect(isUnsafePath('safe/..name/file')).toBe(false);
    const evil = zipSync({ '../evil.sh': strToU8('rm -rf /') });
    expect(listZip(evil).warnings).toEqual([{ code: 'zip-slip', name: '../evil.sh' }]);
  });

  it('flags suspicious compression ratios', () => {
    const bomb = zipSync({ 'zeros.bin': [new Uint8Array(20 * 1024 * 1024), { level: 9 }] });
    expect(listZip(bomb).warnings).toEqual([{ code: 'high-ratio', name: 'zeros.bin' }]);
  });

  it('creates a ZIP and renames duplicates', () => {
    const zip = createZip([
      { name: 'a.txt', data: strToU8('1') },
      { name: 'a.txt', data: strToU8('2') },
      { name: 'b', data: strToU8('3') },
    ]);
    expect(listZip(zip).entries.map((e) => e.name)).toEqual(['a.txt', 'a (2).txt', 'b']);
    expect(new TextDecoder().decode(extractEntry(zip, 'a (2).txt'))).toBe('2');
  });

  it('rejects files that are not ZIP', () => {
    expect(() => listZip(strToU8('not a zip at all, sorry'))).toThrow(/Not a ZIP/);
  });
});

describe('file base64', () => {
  it('round-trips binary data, including large files', () => {
    const big = new Uint8Array(200_000).map((_, i) => i % 256);
    expect(decodeBase64Input(bytesToBase64(big)).bytes).toEqual(big);
  });

  it('accepts data URLs, URL-safe Base64, missing padding and line breaks', () => {
    expect(decodeBase64Input(toDataUrl('aGk=', 'text/plain'))).toEqual({ bytes: strToU8('hi'), mime: 'text/plain' });
    expect(new TextDecoder().decode(decodeBase64Input('-_8').bytes)).toBe(new TextDecoder().decode(decodeBase64Input('+/8=').bytes));
    expect(decodeBase64Input('aGVs\nbG8').bytes).toEqual(strToU8('hello'));
    expect(decodeBase64Input('data:image/svg+xml,%3Csvg%2F%3E')).toEqual({ bytes: strToU8('<svg/>'), mime: 'image/svg+xml' });
    expect(() => decodeBase64Input('not base64!')).toThrow();
    expect(() => decodeBase64Input('  ')).toThrow();
  });

  it('builds fixtures and picks extensions', () => {
    expect(JSON.parse(fixtureJson({ name: 'a.png', type: '', size: 3 }, 'AAA='))).toEqual({ name: 'a.png', type: 'application/octet-stream', size: 3, base64: 'AAA=' });
    expect(extensionFor('image/png')).toBe('png');
    expect(extensionFor(null)).toBe('bin');
  });
});

describe('image metadata', () => {
  it('reads camera and GPS from EXIF', async () => {
    const meta = await readPhotoMetadata(jpegWithExif());
    expect(meta.fields).toContainEqual(['Make', 'DevKitCam']);
    expect(meta.gps?.latitude).toBeCloseTo(38.7, 1);
    expect(meta.gps?.longitude).toBeCloseTo(-9.1333, 3);
    expect(mapLink(38.7, -9.1333)).toBe('https://www.openstreetmap.org/?mlat=38.700000&mlon=-9.133300#map=16/38.700000/-9.133300');
  });

  it('removes EXIF and comments from JPEG without touching image data', async () => {
    const original = jpegWithExif();
    const { data, removed } = stripJpeg(original);
    expect(removed.map((r) => r.name)).toEqual(['APP1 (EXIF / XMP)', 'COM (comment)']);
    expect(data).toEqual(getSample('jpg').bytes());
    expect((await readPhotoMetadata(data)).gps).toBeNull();
  });

  it('removes text chunks from PNG', () => {
    const { data, removed } = stripPng(pngWithText());
    expect(removed).toEqual([{ name: 'tEXt chunk', bytes: 12 + 16 }]);
    expect(data).toEqual(getSample('png').bytes());
  });

  it('reports files it cannot clean', () => {
    expect(stripMetadata(getSample('png').bytes()).removed).toEqual([]);
    expect(() => stripMetadata(getSample('gif').bytes())).toThrow(/Only JPEG and PNG/);
    expect(() => stripJpeg(new Uint8Array([0xff, 0xd8, 0x00]))).toThrow(/Damaged/);
  });
});
