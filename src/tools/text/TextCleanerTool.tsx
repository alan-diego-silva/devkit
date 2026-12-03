import { useMemo } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

export default function TextCleanerTool() {
  const { t, tr } = useI18n();
  const [input, setInput] = useToolState('input', 'banana\napple\n  cherry  \napple\n\ndate\nbanana');
  const [trimLines, setTrimLines] = useToolState('trimLines', true);
  const [removeEmpty, setRemoveEmpty] = useToolState('removeEmpty', true);
  const [dedupe, setDedupe] = useToolState('dedupe', true);
  const [caseInsensitive, setCaseInsensitive] = useToolState('caseInsensitive', false);
  const [sortMode, setSortMode] = useToolState<'none' | 'asc' | 'desc' | 'len'>('sortMode', 'asc');
  const [prefix, setPrefix] = useToolState('prefix', '');
  const [suffix, setSuffix] = useToolState('suffix', '');

  const output = useMemo(() => {
    let lines = input.replace(/\r\n/g, '\n').split('\n');
    if (trimLines) lines = lines.map((l) => l.trim());
    if (removeEmpty) lines = lines.filter((l) => l.length > 0);
    if (dedupe) {
      const seen = new Set<string>();
      lines = lines.filter((l) => {
        const key = caseInsensitive ? l.toLowerCase() : l;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }
    if (sortMode === 'asc') lines = [...lines].sort((a, b) => a.localeCompare(b));
    else if (sortMode === 'desc') lines = [...lines].sort((a, b) => b.localeCompare(a));
    else if (sortMode === 'len') lines = [...lines].sort((a, b) => a.length - b.length);
    if (prefix || suffix) lines = lines.map((l) => `${prefix}${l}${suffix}`);
    return lines.join('\n');
  }, [input, trimLines, removeEmpty, dedupe, caseInsensitive, sortMode, prefix, suffix]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
          <input type="checkbox" checked={trimLines} onChange={(e) => setTrimLines(e.target.checked)} />
          <span>{tr('Trim lines')}</span>
        </label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
          <input type="checkbox" checked={removeEmpty} onChange={(e) => setRemoveEmpty(e.target.checked)} />
          <span>{tr('Remove empty lines')}</span>
        </label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
          <input type="checkbox" checked={dedupe} onChange={(e) => setDedupe(e.target.checked)} />
          <span>{tr('Deduplicate')}</span>
        </label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
          <input
            type="checkbox"
            checked={caseInsensitive}
            disabled={!dedupe}
            onChange={(e) => setCaseInsensitive(e.target.checked)}
          />
          <span>{tr('Case-insensitive')}</span>
        </label>

        <select value={sortMode} onChange={(e) => setSortMode(e.target.value as typeof sortMode)} className="jk-select w-auto text-xs">
          <option value="none">{tr('Keep order')}</option>
          <option value="asc">{tr('Sort A→Z')}</option>
          <option value="desc">{tr('Sort Z→A')}</option>
          <option value="len">{tr('Sort by length')}</option>
        </select>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <input
          type="text"
          value={prefix}
          onChange={(e) => setPrefix(e.target.value)}
          placeholder={tr('Line prefix (optional)')}
          className="jk-input font-mono text-xs"
        />
        <input
          type="text"
          value={suffix}
          onChange={(e) => setSuffix(e.target.value)}
          placeholder={tr('Line suffix (optional)')}
          className="jk-input font-mono text-xs"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label className="jk-label">{t.common.input}</label>
          <textarea rows={11} value={input} onChange={(e) => setInput(e.target.value)} className="jk-textarea" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="jk-label">
              {t.common.output} ({output ? output.split('\n').length : 0} {t.common.lines})
            </label>
            <CopyButton text={output} className="px-2.5 py-1 text-xs" />
          </div>
          <textarea rows={11} readOnly value={output} className="jk-textarea" />
        </div>
      </div>
    </div>
  );
}
