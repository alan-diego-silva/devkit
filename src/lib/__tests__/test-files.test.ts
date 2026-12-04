import { describe, expect, it } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import { detectFileSignature } from '../magic-bytes';
import { MAX_BYTES, SAMPLE_FILES, TRICKY_IDS, eicar, getSample, minimalPdf, sizedBlob, trickyFile } from '../test-files';

const bytesOf = async (b: Blob) => new Uint8Array(await b.arrayBuffer());

describe('test files', () => {
  it('builds files of exactly the requested size', async () => {
    for (const size of [0, 1, 1023, 1024 * 1024, 1024 * 1024 + 7]) {
      expect(sizedBlob(size, 'zeros').size).toBe(size);
    }
    const text = await bytesOf(sizedBlob(200, 'text'));
    expect(new TextDecoder().decode(text)).toMatch(/^DevKit test file/);
    const random = await bytesOf(sizedBlob(4096, 'random'));
    expect(new Set(random).size).toBeGreaterThan(200);
    expect(() => sizedBlob(MAX_BYTES + 1, 'zeros')).toThrow(/Maximum/);
    expect(() => sizedBlob(-1, 'zeros')).toThrow();
    expect(() => sizedBlob(1.5, 'zeros')).toThrow();
  });

  it('produces samples with the right signature', () => {
    const expected: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', pdf: 'application/pdf', zip: 'application/zip' };
    for (const [id, mime] of Object.entries(expected)) {
      expect(detectFileSignature(getSample(id).bytes())?.mime, id).toBe(mime);
    }
    expect(strFromU8(unzipSync(getSample('zip').bytes())['readme.txt'])).toBe('DevKit test archive\n');
    expect(SAMPLE_FILES.every((s) => s.bytes().length > 0)).toBe(true);
  });

  it('writes a PDF whose xref offsets point at each object', () => {
    const pdf = new TextDecoder().decode(minimalPdf('Hello (world)'));
    const startxref = Number(pdf.match(/startxref\n(\d+)/)![1]);
    expect(pdf.slice(startxref, startxref + 4)).toBe('xref');
    const offsets = [...pdf.matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    expect(offsets).toHaveLength(5);
    offsets.forEach((o, i) => expect(pdf.slice(o, o + 7)).toBe(`${i + 1} 0 obj`));
    expect(pdf).toContain('(Hello world) Tj');
  });

  it('builds every tricky variant', () => {
    const png = getSample('png');
    for (const id of TRICKY_IDS) expect(trickyFile(id, png).name.length).toBeGreaterThan(0);
    expect(trickyFile('empty', png).data).toHaveLength(0);
    expect(trickyFile('truncated', png).data.length).toBeLessThan(png.bytes().length);
    expect(detectFileSignature(trickyFile('wrong-magic', png).data)).toBeNull();
    const mismatch = trickyFile('extension-mismatch', png);
    expect(mismatch.name.endsWith('.png')).toBe(true);
    expect(detectFileSignature(mismatch.data)?.mime).toBe('application/pdf');
    expect(trickyFile('double-extension', png).name).toBe('invoice.png.exe');
    expect(trickyFile('long-name', png).name).toHaveLength(250);
  });

  it('rebuilds the standard EICAR test string', () => {
    const s = eicar();
    expect(s).toHaveLength(68);
    expect(s.startsWith('X5O!P%@AP[4')).toBe(true);
    expect(s.charCodeAt(11)).toBe(92);
    expect(s.endsWith('FILE!$H+H*')).toBe(true);
  });
});
