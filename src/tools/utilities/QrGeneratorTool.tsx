import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';
import { downloadText } from '../../lib/format';
import { useI18n } from '../../i18n';

export default function QrGeneratorTool() {
  const { pick } = useI18n();
  const [content, setContent] = useState('https://jellykit.site/');
  const [ecLevel, setEcLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [fgColor, setFgColor] = useState('#111111');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [size, setSize] = useState(320);
  const [pngUrl, setPngUrl] = useState('');
  const [svgMarkup, setSvgMarkup] = useState('');

  useEffect(() => {
    const text = content.trim() || ' ';
    let cancelled = false;
    void (async () => {
      try {
        const [dataUrl, svg] = await Promise.all([
          QRCode.toDataURL(text, {
            width: size,
            margin: 2,
            errorCorrectionLevel: ecLevel,
            color: { dark: fgColor, light: bgColor },
          }),
          QRCode.toString(text, {
            type: 'svg',
            width: size,
            margin: 2,
            errorCorrectionLevel: ecLevel,
            color: { dark: fgColor, light: bgColor },
          }),
        ]);
        if (!cancelled) {
          setPngUrl(dataUrl);
          setSvgMarkup(svg);
        }
      } catch {
        // ignore transient errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [content, ecLevel, fgColor, bgColor, size]);

  const downloadPng = () => {
    if (!pngUrl) return;
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = 'qrcode.png';
    a.click();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div>
          <label className="jk-label mb-1.5 block">{pick('二维码内容（网址 / 文本 / Wi-Fi）', 'Content (URL / Text / Wi-Fi)')}</label>
          <textarea
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="jk-textarea"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setContent('WIFI:T:WPA;S:MyWiFi;P:MyPassword;;')}
              className="jk-badge cursor-pointer"
            >
              {pick('填入 Wi-Fi 模板', 'Wi-Fi Template')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="jk-label mb-1 block">{pick('容错等级', 'Error Correction')}</label>
            <select value={ecLevel} onChange={(e) => setEcLevel(e.target.value as typeof ecLevel)} className="jk-select">
              <option value="L">L (7%)</option>
              <option value="M">M (15%)</option>
              <option value="Q">Q (25%)</option>
              <option value="H">H (30%)</option>
            </select>
          </div>
          <div>
            <label className="jk-label mb-1 block">{pick('PNG 尺寸 (px)', 'PNG Size (px)')}</label>
            <select value={size} onChange={(e) => setSize(Number(e.target.value))} className="jk-select">
              <option value={256}>256 px</option>
              <option value={320}>320 px</option>
              <option value={512}>512 px</option>
              <option value={1024}>1024 px</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-xs font-bold">
            <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} className="h-9 w-11 rounded border-2 border-[var(--ink)]" />
            <span>{pick('前景色', 'Foreground')}</span>
          </label>
          <label className="flex items-center gap-2 text-xs font-bold">
            <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-9 w-11 rounded border-2 border-[var(--ink)]" />
            <span>{pick('背景色', 'Background')}</span>
          </label>
        </div>
      </div>

      <div className="jk-card-flat flex flex-col items-center justify-center gap-4 bg-[var(--paper-2)] p-6">
        {pngUrl && (
          <img
            src={pngUrl}
            alt="QR Code"
            className="size-60 rounded-lg border-2 border-[var(--ink)] bg-white p-2 shadow-[var(--sh-sm)]"
          />
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={downloadPng} className="jk-btn jk-btn-primary text-xs">
            <Download className="size-4" />
            <span>{pick('下载 PNG', 'Download PNG')}</span>
          </button>
          <button
            type="button"
            onClick={() => downloadText(svgMarkup, 'qrcode.svg', 'image/svg+xml')}
            className="jk-btn text-xs"
          >
            <Download className="size-4" />
            <span>{pick('下载 SVG', 'Download SVG')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
