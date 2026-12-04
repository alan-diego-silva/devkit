/** Tiny JPEG and PNG files with real metadata, built byte by byte for tests. */
import { getSample } from '../../test-files';

/** Little-endian TIFF with Make = "DevKitCam" and GPS 38°42' N, 9°8' W (Lisbon). */
function exifTiff(): Uint8Array {
  const buf = new ArrayBuffer(150);
  const v = new DataView(buf);
  const u8 = new Uint8Array(buf);
  const ascii = (at: number, s: string) => [...s].forEach((c, i) => (u8[at + i] = c.charCodeAt(0)));
  const entry = (at: number, tag: number, type: number, count: number, value: number) => {
    v.setUint16(at, tag, true);
    v.setUint16(at + 2, type, true);
    v.setUint32(at + 4, count, true);
    v.setUint32(at + 8, value, true);
  };
  ascii(0, 'II');
  v.setUint16(2, 42, true);
  v.setUint32(4, 8, true);
  // IFD0: Make, GPS pointer
  v.setUint16(8, 2, true);
  entry(10, 0x010f, 2, 10, 38);
  entry(22, 0x8825, 4, 1, 48);
  v.setUint32(34, 0, true);
  ascii(38, 'DevKitCam');
  // GPS IFD
  v.setUint16(48, 4, true);
  entry(50, 0x0001, 2, 2, 0);
  ascii(58, 'N');
  entry(62, 0x0002, 5, 3, 102);
  entry(74, 0x0003, 2, 2, 0);
  ascii(82, 'W');
  entry(86, 0x0004, 5, 3, 126);
  v.setUint32(98, 0, true);
  [[38, 1], [42, 1], [0, 1], [9, 1], [8, 1], [0, 1]].forEach(([num, den], i) => {
    v.setUint32(102 + i * 8, num, true);
    v.setUint32(106 + i * 8, den, true);
  });
  return u8;
}

export function jpegWithExif(): Uint8Array {
  const jpeg = getSample('jpg').bytes();
  const tiff = exifTiff();
  const payload = new Uint8Array(6 + tiff.length);
  payload.set([0x45, 0x78, 0x69, 0x66, 0, 0]); // "Exif\0\0"
  payload.set(tiff, 6);
  const len = payload.length + 2;
  const app1 = new Uint8Array([0xff, 0xe1, len >> 8, len & 0xff, ...payload]);
  const comment = new Uint8Array([0xff, 0xfe, 0, 9, ...new TextEncoder().encode('secret!')]);
  const out = new Uint8Array(2 + app1.length + comment.length + jpeg.length - 2);
  out.set(jpeg.subarray(0, 2));
  out.set(app1, 2);
  out.set(comment, 2 + app1.length);
  out.set(jpeg.subarray(2), 2 + app1.length + comment.length);
  return out;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const v = new DataView(out.buffer);
  v.setUint32(0, data.length);
  const typeBytes = new TextEncoder().encode(type);
  out.set(typeBytes, 4);
  out.set(data, 8);
  v.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

/** The 1x1 sample PNG with a tEXt "Author" chunk inserted after IHDR. */
export function pngWithText(): Uint8Array {
  const png = getSample('png').bytes();
  const ihdrEnd = 8 + 12 + 13;
  const text = pngChunk('tEXt', new TextEncoder().encode('Author\0Ana Silva'));
  const out = new Uint8Array(png.length + text.length);
  out.set(png.subarray(0, ihdrEnd));
  out.set(text, ihdrEnd);
  out.set(png.subarray(ihdrEnd), ihdrEnd + text.length);
  return out;
}
