import { useMemo, useState } from 'react';
import { analyzeText } from '../../lib/text-diff';
import { formatBytes } from '../../lib/format';
import { useI18n } from '../../i18n';

export default function WordCounterTool() {
  const { t, pick } = useI18n();
  const [text, setText] = useState(
    'Jellykit 多语言离线工具箱：所有计算都在浏览器本地完成，支持中文与 English 无缝切换。',
  );

  const stats = useMemo(() => analyzeText(text), [text]);

  const cards = [
    { label: pick('总字符数', 'Characters'), value: stats.chars },
    { label: pick('不含空白字符', 'No Whitespace'), value: stats.charsNoSpaces },
    { label: pick('中文汉字', 'CJK Chars'), value: stats.cjkChars },
    { label: pick('英文词/数字', 'Words'), value: stats.latinWords },
    { label: pick('行数', 'Lines'), value: stats.lines },
    { label: pick('段落数', 'Paragraphs'), value: stats.paragraphs },
    { label: pick('UTF-8 体积', 'UTF-8 Size'), value: formatBytes(stats.utf8Bytes) },
    {
      label: pick('预计阅读', 'Read Time'),
      value: pick(`约 ${stats.readingMinutes} 分钟`, `~${stats.readingMinutes} min`),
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
          placeholder={pick('在此粘贴或输入任意文本…', 'Type or paste text here…')}
          className="jk-textarea"
        />
      </div>

      {stats.topKeywords.length > 0 && (
        <div className="space-y-2">
          <div className="jk-label">{pick('高频词 Top 10', 'Top Keywords')}</div>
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
