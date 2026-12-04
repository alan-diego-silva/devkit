/** Decode X.509 certificates (PEM or DER) with @peculiar/x509. */

export type CertStatus = 'valid' | 'expiring' | 'expired' | 'not-yet-valid';

export interface CertInfo {
  subject: string;
  issuer: string;
  serial: string;
  notBefore: Date;
  notAfter: Date;
  daysLeft: number;
  status: CertStatus;
  names: string[];
  key: string;
  signature: string;
  isCA: boolean;
  selfSigned: boolean;
  sha1: string;
  sha256: string;
}

const PEM_BLOCK = /-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g;

/** Every certificate in pasted text; bare Base64 is accepted as one certificate. */
export function splitPem(text: string): string[] {
  const blocks = text.match(PEM_BLOCK);
  if (blocks) return blocks;
  const b64 = text.replace(/\s+/g, '');
  return /^[A-Za-z0-9+/]{100,}={0,2}$/.test(b64) ? [`-----BEGIN CERTIFICATE-----\n${b64}\n-----END CERTIFICATE-----`] : [];
}

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(':');

export const EXPIRING_DAYS = 30;

export async function decodeCertificates(input: string | Uint8Array, now = new Date()): Promise<CertInfo[]> {
  // @peculiar/x509 needs the Reflect metadata polyfill loaded first.
  await import('reflect-metadata');
  const x509 = await import('@peculiar/x509');
  const sources: Array<string | ArrayBuffer> =
    typeof input === 'string' ? splitPem(input) : [input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength) as ArrayBuffer];
  if (typeof input !== 'string' && new TextDecoder().decode(input.subarray(0, 30)).includes('-----BEGIN')) {
    return decodeCertificates(new TextDecoder().decode(input), now);
  }
  if (!sources.length) throw new Error('No certificate found. Paste a PEM block (-----BEGIN CERTIFICATE-----).');

  const infos: CertInfo[] = [];
  for (const src of sources) {
    const cert = new x509.X509Certificate(src);
    const san = cert.getExtension(x509.SubjectAlternativeNameExtension);
    const names = san ? san.names.items.map((n) => `${n.type}:${n.value}`) : [];
    const basic = cert.getExtension(x509.BasicConstraintsExtension);
    const algo = cert.publicKey.algorithm as { name: string; modulusLength?: number; namedCurve?: string };
    const key = algo.modulusLength ? `${algo.name} ${algo.modulusLength} bits` : algo.namedCurve ? `${algo.name} ${algo.namedCurve}` : algo.name;
    const sig = cert.signatureAlgorithm as { name: string; hash?: { name: string } };
    const daysLeft = Math.floor((cert.notAfter.getTime() - now.getTime()) / 86_400_000);
    const status: CertStatus =
      now < cert.notBefore ? 'not-yet-valid' : now > cert.notAfter ? 'expired' : daysLeft <= EXPIRING_DAYS ? 'expiring' : 'valid';
    infos.push({
      subject: cert.subject,
      issuer: cert.issuer,
      serial: cert.serialNumber.toUpperCase(),
      notBefore: cert.notBefore,
      notAfter: cert.notAfter,
      daysLeft,
      status,
      names,
      key,
      signature: sig.hash ? `${sig.name} with ${sig.hash.name}` : sig.name,
      isCA: Boolean(basic?.ca),
      selfSigned: cert.subject === cert.issuer && (await cert.isSelfSigned().catch(() => false)),
      sha1: hex(await cert.getThumbprint('SHA-1')),
      sha256: hex(await cert.getThumbprint('SHA-256')),
    });
  }
  return infos;
}

/** A chain should go leaf → intermediate → root: each issuer is the next subject. */
export function chainProblems(certs: CertInfo[]): number[] {
  const bad: number[] = [];
  for (let i = 0; i + 1 < certs.length; i++) if (certs[i].issuer !== certs[i + 1].subject) bad.push(i);
  return bad;
}
