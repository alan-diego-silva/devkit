import { useMemo } from 'react';
import { analyzeText } from '../../lib/text-diff';
import { formatBytes } from '../../lib/format';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

export default function WordCounterTool() {
  const { t, tr } = useI18n();
  const [text, setText] = useToolState('text', 
    'DevKit is a toolkit for developers and testers. Everything runs locally in your browser, so nothing you paste here is uploaded.',
  );

  const stats = useMemo(() => analyzeText(text), [text]);

  const cards = [
    { label: tr('Characters'), value: stats.chars },
    { label: tr('No Whitespace'), value: stats.charsNoSpaces },
    { label: tr('Words'), value: stats.latinWords },
    { label: tr('Lines'), value: stats.lines },
    { label: tr('Paragraphs'), value: stats.paragraphs },
    { label: tr('UTF-8 Size'), value: formatBytes(stats.utf8Bytes) },
    {
      label: tr('Read Time'),
      value: tr('~{minutes} min', { minutes: stats.readingMinutes }),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="jk-card-flat bg-[var(--paper-2)] p-3">
            <div className="jk-label">{c.label}</div>
            <div className="mt-1 font-mono text-xl font-black">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="jk-label">{t.common.input}</label>
          <button type="button" onClick={() => setText('')} className="jk-btn px-2.5 py-1 text-xs">
            {t.common.clear}
          </button>
        </div>
        <textarea
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={tr('Type or paste text here…')}
          className="jk-textarea"
        />
      </div>

      {stats.topKeywords.length > 0 && (
        <div className="space-y-2">
          <div className="jk-label">{tr('Top Keywords')}</div>
          <div className="flex flex-wrap gap-2">
            {stats.topKeywords.map((kw) => (
              <span key={kw.word} className="jk-badge">
                <span>{kw.word}</span>
                <span className="text-[var(--ink-3)]">×{kw.count}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
