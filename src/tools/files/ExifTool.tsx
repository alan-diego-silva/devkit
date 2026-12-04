import { useState } from 'react';
import { Download, MapPin } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { bytesToBlob, downloadBlob, formatBytes } from '../../lib/format';
import { mapLink, readPhotoMetadata, stripMetadata, type PhotoMetadata, type RemovedBlock } from '../../lib/image-metadata';
import { useI18n } from '../../i18n';

interface Loaded {
  name: string;
  type: string;
  bytes: Uint8Array;
  meta: PhotoMetadata;
  url: string;
}

export default function ExifTool() {
  const { t, tr, trn } = useI18n();
  const [photo, setPhoto] = useState<Loaded | null>(null);
  const [cleaned, setCleaned] = useState<{ removed: RemovedBlock[]; saved: number; meta: PhotoMetadata } | null>(null);
  const [error, setError] = useState('');

  const load = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setCleaned(null);
    setError('');
    const bytes = new Uint8Array(await f.arrayBuffer());
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto({ name: f.name, type: f.type, bytes, meta: await readPhotoMetadata(bytes), url: URL.createObjectURL(f) });
  };

  const clean = async () => {
    if (!photo) return;
    try {
      const { data, removed, format } = stripMetadata(photo.bytes);
      const name = photo.name.replace(/(\.[^.]+)?$/, (ext) => `-clean${ext || (format === 'png' ? '.png' : '.jpg')}`);
      downloadBlob(bytesToBlob(data, format === 'png' ? 'image/png' : 'image/jpeg'), name);
      setCleaned({ removed, saved: photo.bytes.length - data.length, meta: await readPhotoMetadata(data) });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className="space-y-5">
      <FileDropZone accept="image/jpeg,image/png,image/heic,image/webp,image/tiff" onFiles={load} hint={tr('JPEG, PNG, HEIC, WebP or TIFF. The photo is read only in your browser.')} />

      {photo && (
        <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
          <img src={photo.url} alt={photo.name} className="max-h-56 w-full rounded-md border-2 border-[var(--ink)] object-contain" />
          <div className="space-y-4">
            <p className="text-sm">
              <span className="font-mono font-bold">{photo.name}</span> · {formatBytes(photo.bytes.length)}
            </p>

            {photo.meta.gps && (
              <div className="rounded-md border-2 border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-sm" data-testid="gps-warning">
                <p className="font-bold text-[var(--danger)]">
                  <MapPin className="me-1 inline size-4" />
                  {tr('This photo contains the location where it was taken.')}
                </p>
                <p className="mt-1 font-mono text-xs">
                  {photo.meta.gps.latitude.toFixed(5)}, {photo.meta.gps.longitude.toFixed(5)} ·{' '}
                  <a href={mapLink(photo.meta.gps.latitude, photo.meta.gps.longitude)} target="_blank" rel="noopener noreferrer" className="underline">
                    {tr('Open in OpenStreetMap')}
                  </a>
                </p>
              </div>
            )}

            {photo.meta.fields.length ? (
              <table className="w-full text-xs" data-testid="exif-fields">
                <tbody>
                  {photo.meta.fields.map(([k, v]) => (
                    <tr key={k} className="border-t border-[var(--line-soft)]">
                      <td className="w-48 py-1 pe-3 font-mono font-bold">{k}</td>
                      <td className="py-1 break-all">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              !photo.meta.gps && <p className="text-sm text-[var(--success)]">✓ {tr('No metadata found.')}</p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="jk-btn jk-btn-primary" onClick={clean}>
                <Download className="size-4" />
                <span>{tr('Download a copy without metadata')}</span>
              </button>
              <span className="text-xs text-[var(--ink-3)]">{tr('JPEG and PNG only. The image itself is not re-encoded, so quality stays the same.')}</span>
            </div>
            {error && <p className="font-mono text-xs text-[var(--danger)]" role="alert">{t.common.error}: {error}</p>}
            {cleaned && (
              <div className="jk-card-flat space-y-1 p-3 text-sm" data-testid="clean-result">
                <p className="font-bold text-[var(--success)]">
                  ✓ {trn('Removed {count} block ({size}).', 'Removed {count} blocks ({size}).', cleaned.removed.length, { size: formatBytes(cleaned.saved) })}
                </p>
                <ul className="font-mono text-xs text-[var(--ink-2)]">
                  {cleaned.removed.map((r, i) => (
                    <li key={i}>
                      − {r.name} · {formatBytes(r.bytes)}
                    </li>
                  ))}
                </ul>
                <p className="text-xs">
                  {cleaned.meta.gps || cleaned.meta.fields.length ? tr('Some metadata is still present.') : tr('The clean copy has no metadata left.')}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
