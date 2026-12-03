import { useMemo } from 'react';
import { computeLineDiff } from '../../lib/text-diff';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

const SAMPLE_OLD = `const config = {
  theme: "light",
  lang: "en",
  uploads: false,
  tools: 24
};`;

const SAMPLE_NEW = `const config = {
  theme: "dark",
  lang: "en",
  locales: ["en", "fr", "de"],
  uploads: false,
  tools: 33
};`;

export default function DiffCheckerTool() {
  const { tr } = useI18n();
  const [oldText, setOldText] = useToolState('oldText', SAMPLE_OLD);
  const [newText, setNewText] = useToolState('newText', SAMPLE_NEW);
  const [ignoreWhitespace, setIgnoreWhitespace] = useToolState('ignoreWhitespace', false);
  const [ignoreCase, setIgnoreCase] = useToolState('ignoreCase', false);

  const lines = useMemo(
    () => computeLineDiff(oldText, newText, { ignoreWhitespace, ignoreCase }),
    [oldText, newText, ignoreWhitespace, ignoreCase],
  );

  const added = lines.filter((l) => l.type === 'add').length;
  const removed = lines.filter((l) => l.type === 'remove').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
          <input
            type="checkbox"
            checked={ignoreWhitespace}
            onChange={(e) => setIgnoreWhitespace(e.target.checked)}
          />
          <span>{tr('Ignore whitespace')}</span>
        </label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
          <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} />
          <span>{tr('Ignore case')}</span>
        </label>
        <div className="ml-auto flex gap-2">
          <span className="jk-badge text-[var(--success)]">+{added}</span>
          <span className="jk-badge text-[var(--danger)]">-{removed}</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label className="jk-label">{tr('Original')}</label>
          <textarea rows={8} value={oldText} onChange={(e) => setOldText(e.target.value)} className="jk-textarea" />
        </div>
        <div className="space-y-1.5">
          <label className="jk-label">{tr('Modified')}</label>
          <textarea rows={8} value={newText} onChange={(e) => setNewText(e.target.value)} className="jk-textarea" />
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border-2 border-[var(--ink)] bg-[var(--field)] font-mono text-xs">
        {lines.map((line, idx) => (
          <div
            key={idx}
            className={`flex border-b border-[var(--line-soft)] px-3 py-1 whitespace-pre ${
              line.type === 'add'
                ? 'bg-[var(--success-soft)] text-[var(--success)]'
                : line.type === 'remove'
                  ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                  : ''
            }`}
          >
            <span className="w-8 shrink-0 select-none opacity-60">{line.oldLine ?? ''}</span>
            <span className="w-8 shrink-0 select-none opacity-60">{line.newLine ?? ''}</span>
            <span className="w-5 shrink-0 font-bold select-none">
              {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' '}
            </span>
            <span className="flex-1">{line.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
