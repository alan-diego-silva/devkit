import { useState } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { useI18n } from '../../i18n';

type UnitGroup = 'storage' | 'length' | 'weight' | 'temp' | 'css';

interface UnitDef {
  id: string;
  labelZh: string;
  labelEn: string;
  toBase: (v: number) => number;
  fromBase: (b: number) => number;
}

const GROUPS: Record<UnitGroup, UnitDef[]> = {
  storage: [
    { id: 'B', labelZh: '字节 (B)', labelEn: 'Bytes (B)', toBase: (v) => v, fromBase: (b) => b },
    { id: 'KB', labelZh: '千字节 (KB, 1024)', labelEn: 'KiB (1024)', toBase: (v) => v * 1024, fromBase: (b) => b / 1024 },
    { id: 'MB', labelZh: '兆字节 (MB)', labelEn: 'MiB', toBase: (v) => v * 1024 ** 2, fromBase: (b) => b / 1024 ** 2 },
    { id: 'GB', labelZh: '吉字节 (GB)', labelEn: 'GiB', toBase: (v) => v * 1024 ** 3, fromBase: (b) => b / 1024 ** 3 },
    { id: 'TB', labelZh: '太字节 (TB)', labelEn: 'TiB', toBase: (v) => v * 1024 ** 4, fromBase: (b) => b / 1024 ** 4 },
  ],
  length: [
    { id: 'mm', labelZh: '毫米 (mm)', labelEn: 'Millimeters (mm)', toBase: (v) => v / 1000, fromBase: (b) => b * 1000 },
    { id: 'cm', labelZh: '厘米 (cm)', labelEn: 'Centimeters (cm)', toBase: (v) => v / 100, fromBase: (b) => b * 100 },
    { id: 'm', labelZh: '米 (m)', labelEn: 'Meters (m)', toBase: (v) => v, fromBase: (b) => b },
    { id: 'km', labelZh: '千米 (km)', labelEn: 'Kilometers (km)', toBase: (v) => v * 1000, fromBase: (b) => b / 1000 },
    { id: 'in', labelZh: '英寸 (in)', labelEn: 'Inches (in)', toBase: (v) => v * 0.0254, fromBase: (b) => b / 0.0254 },
    { id: 'ft', labelZh: '英尺 (ft)', labelEn: 'Feet (ft)', toBase: (v) => v * 0.3048, fromBase: (b) => b / 0.3048 },
  ],
  weight: [
    { id: 'g', labelZh: '克 (g)', labelEn: 'Grams (g)', toBase: (v) => v, fromBase: (b) => b },
    { id: 'kg', labelZh: '千克 (kg)', labelEn: 'Kilograms (kg)', toBase: (v) => v * 1000, fromBase: (b) => b / 1000 },
    { id: 'oz', labelZh: '盎司 (oz)', labelEn: 'Ounces (oz)', toBase: (v) => v * 28.3495, fromBase: (b) => b / 28.3495 },
    { id: 'lb', labelZh: '磅 (lb)', labelEn: 'Pounds (lb)', toBase: (v) => v * 453.592, fromBase: (b) => b / 453.592 },
  ],
  temp: [
    { id: 'C', labelZh: '摄氏度 (°C)', labelEn: 'Celsius (°C)', toBase: (v) => v, fromBase: (b) => b },
    { id: 'F', labelZh: '华氏度 (°F)', labelEn: 'Fahrenheit (°F)', toBase: (v) => ((v - 32) * 5) / 9, fromBase: (b) => (b * 9) / 5 + 32 },
    { id: 'K', labelZh: '开尔文 (K)', labelEn: 'Kelvin (K)', toBase: (v) => v - 273.15, fromBase: (b) => b + 273.15 },
  ],
  css: [
    { id: 'px', labelZh: '像素 (px)', labelEn: 'Pixels (px)', toBase: (v) => v, fromBase: (b) => b },
    { id: 'rem', labelZh: 'REM (根字体 16px)', labelEn: 'REM (16px root)', toBase: (v) => v * 16, fromBase: (b) => b / 16 },
    { id: 'pt', labelZh: '磅值 (pt)', labelEn: 'Points (pt)', toBase: (v) => (v * 96) / 72, fromBase: (b) => (b * 72) / 96 },
  ],
};

function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return '-';
  if (Math.abs(n) >= 1e9 || (Math.abs(n) > 0 && Math.abs(n) < 1e-6)) {
    return n.toExponential(4);
  }
  return Number(n.toFixed(6)).toString();
}

export default function UnitConverterTool() {
  const { pick } = useI18n();
  const [group, setGroup] = useState<UnitGroup>('storage');
  const [fromId, setFromId] = useState('MB');
  const [valueStr, setValueStr] = useState('10');

  const units = GROUPS[group];
  const activeFrom = units.find((u) => u.id === fromId) ?? units[0];
  const numericVal = Number(valueStr);
  const baseVal = Number.isFinite(numericVal) && valueStr.trim() !== '' ? activeFrom.toBase(numericVal) : NaN;

  const tabs: Array<[UnitGroup, string, string]> = [
    ['storage', '存储容量', 'Storage'],
    ['length', '长度', 'Length'],
    ['weight', '重量', 'Weight'],
    ['temp', '温度', 'Temperature'],
    ['css', 'CSS 像素', 'CSS Units'],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {tabs.map(([id, zh, en]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setGroup(id);
              setFromId(GROUPS[id][0].id);
            }}
            className={`jk-btn text-xs ${group === id ? 'jk-btn-primary' : ''}`}
          >
            {pick(zh, en)}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="jk-label mb-1 block">{pick('输入数值', 'Value')}</label>
          <input
            type="number"
            value={valueStr}
            onChange={(e) => setValueStr(e.target.value)}
            className="jk-input font-mono text-base font-bold"
          />
        </div>
        <div>
          <label className="jk-label mb-1 block">{pick('来源单位', 'Source Unit')}</label>
          <select value={activeFrom.id} onChange={(e) => setFromId(e.target.value)} className="jk-select">
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {pick(u.labelZh, u.labelEn)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {units.map((u) => {
          const out = Number.isFinite(baseVal) ? fmtNum(u.fromBase(baseVal)) : '-';
          return (
            <div key={u.id} className="jk-card-flat flex items-center justify-between gap-2 p-3">
              <div className="min-w-0">
                <div className="jk-label">{pick(u.labelZh, u.labelEn)}</div>
                <div className="mt-1 truncate font-mono text-base font-black">{out}</div>
              </div>
              <CopyButton text={out === '-' ? '' : out} className="shrink-0 px-2 py-1 text-xs" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
