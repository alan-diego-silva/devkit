import { useState } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { hexToRgb } from '../../lib/color';
import { useI18n } from '../../i18n';

export default function BoxShadowTool() {
  const { pick } = useI18n();
  const [x, setX] = useState(6);
  const [y, setY] = useState(6);
  const [blur, setBlur] = useState(0);
  const [spread, setSpread] = useState(0);
  const [color, setColor] = useState('#111111');
  const [opacity, setOpacity] = useState(100);
  const [inset, setInset] = useState(false);

  const rgb = hexToRgb(color) ?? { r: 17, g: 17, b: 17 };
  const rgba = opacity === 100 ? color : `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${(opacity / 100).toFixed(2)})`;
  const shadow = `${inset ? 'inset ' : ''}${x}px ${y}px ${blur}px ${spread}px ${rgba}`;
  const css = `box-shadow: ${shadow};`;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => { setX(6); setY(6); setBlur(0); setSpread(0); setOpacity(100); setInset(false); }}
            className="jk-badge cursor-pointer"
          >
            {pick('新粗野硬阴影', 'Neo-Brutalist Hard')}
          </button>
          <button
            type="button"
            onClick={() => { setX(0); setY(14); setBlur(30); setSpread(-6); setOpacity(25); setInset(false); }}
            className="jk-badge cursor-pointer"
          >
            {pick('柔和浮层阴影', 'Soft Elevation')}
          </button>
        </div>

        {(
          [
            [pick('水平偏移 X', 'Offset X'), x, setX, -60, 60],
            [pick('垂直偏移 Y', 'Offset Y'), y, setY, -60, 60],
            [pick('模糊半径 Blur', 'Blur'), blur, setBlur, 0, 100],
            [pick('扩散半径 Spread', 'Spread'), spread, setSpread, -40, 60],
            [pick('不透明度 Opacity %', 'Opacity %'), opacity, setOpacity, 0, 100],
          ] as const
        ).map(([label, val, setter, min, max]) => (
          <div key={label}>
            <div className="flex justify-between text-xs font-bold">
              <span>{label}</span>
              <span className="font-mono">{val}</span>
            </div>
            <input
              type="range"
              min={min}
              max={max}
              value={val}
              onChange={(e) => setter(Number(e.target.value))}
              className="w-full"
            />
          </div>
        ))}

        <div className="flex items-center gap-4">
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-9 w-12 cursor-pointer rounded border-2 border-[var(--ink)]"
          />
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
            <input type="checkbox" checked={inset} onChange={(e) => setInset(e.target.checked)} />
            <span>inset ({pick('内阴影', 'Inner Shadow')})</span>
          </label>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4">
        <div className="jk-card-flat flex min-h-60 items-center justify-center bg-[var(--paper-2)] p-8">
          <div
            className="flex h-36 w-52 items-center justify-center rounded-xl border-2 border-[var(--ink)] bg-[var(--surface)] font-black"
            style={{ boxShadow: shadow }}
          >
            Jellykit Box
          </div>
        </div>

        <div className="jk-card-flat flex items-center justify-between gap-2 bg-[var(--field)] p-3 font-mono text-xs">
          <code className="overflow-x-auto">{css}</code>
          <CopyButton text={css} className="shrink-0 px-3 py-1.5 text-xs" />
        </div>
      </div>
    </div>
  );
}
