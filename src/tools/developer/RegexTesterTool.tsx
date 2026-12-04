import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';
import { RegexExamplesPanel } from './RegexExamplesPanel';

interface Incoming {
  pattern: string;
  testText: string;
  /** Changes on every hand-off so the same pattern can be sent twice. */
  nonce: number;
}

const PRESETS = [
  { label: 'Email', pattern: '[\\w.-]+@[\\w.-]+\\.[a-zA-Z]{2,}', flags: 'g' },
  { label: 'IPv4', pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', flags: 'g' },
  { label: 'URL', pattern: 'https?:\\/\\/[^\\s]+', flags: 'g' },
  { label: 'Hex Color', pattern: '#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})\\b', flags: 'g' },
];

function TestPanel({ incoming }: { incoming: Incoming | null }) {
  const { tr } = useI18n();
  const [pattern, setPattern] = useToolState('pattern', '([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})');
  const [flags, setFlags] = useToolState('flags', 'g');
  const [testText, setTestText] = useToolState('testText', 
    'Contact support@devkit.test or dev@example.com for feedback.\nIP: 192.168.1.42  Color: #ffd84d',
  );
  const [replacement, setReplacement] = useToolState('replacement', '$1 [at] $2');

  useEffect(() => {
    if (!incoming) return;
    setPattern(incoming.pattern);
    setFlags('gm');
    setTestText(incoming.testText);
  }, [incoming, setPattern, setFlags, setTestText]);

  const toggleFlag = (f: string) => {
    setFlags((prev) => (prev.includes(f) ? prev.replace(f, '') : prev + f));
  };

  const result = useMemo(() => {
    if (!pattern) return { ok: true as const, matches: [], replaced: testText };
    try {
      const effectiveFlags = flags.includes('g') ? flags : `${flags}g`;
      const rx = new RegExp(pattern, effectiveFlags);
      const matches: Array<{ index: number; value: string; groups: string[] }> = [];
      let m: RegExpExecArray | null;
      let guard = 0;
      while ((m = rx.exec(testText)) !== null && guard < 500) {
        guard++;
        matches.push({ index: m.index, value: m[0], groups: m.slice(1) });
        if (m[0] === '') rx.lastIndex++;
        if (!flags.includes('g')) break;
      }
      const replaceRx = new RegExp(pattern, flags);
      const replaced = testText.replace(replaceRx, replacement);
      return { ok: true as const, matches, replaced };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) };
    }
  }, [pattern, flags, testText, replacement]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setPattern(p.pattern);
              setFlags(p.flags);
            }}
            className="jk-badge cursor-pointer hover:bg-[var(--yellow)] hover:text-[#111]"
          >
            {tr(p.label)}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-1 items-center rounded-md border-2 border-[var(--ink)] bg-[var(--field)] px-3">
          <span className="font-mono text-sm font-bold text-[var(--ink-3)]">/</span>
          <input
            type="text"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            className="w-full bg-transparent px-1.5 py-2 font-mono text-sm outline-none"
          />
          <span className="font-mono text-sm font-bold text-[var(--ink-3)]">/{flags}</span>
        </div>

        <div className="flex gap-1">
          {['g', 'i', 'm', 's', 'u'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => toggleFlag(f)}
              className={`jk-btn px-2.5 py-1.5 font-mono text-xs ${flags.includes(f) ? 'jk-btn-primary' : ''}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {!result.ok && (
        <div className="rounded-md border-2 border-[var(--danger)] bg-[var(--danger-soft)] p-3 font-mono text-xs text-[var(--danger)]">
          {result.error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label className="jk-label">{tr('Test Text')}</label>
          <textarea
            rows={7}
            value={testText}
            onChange={(e) => setTestText(e.target.value)}
            className="jk-textarea"
          />
        </div>

        <div className="space-y-1.5">
          <label className="jk-label">{tr('Replace Template & Preview')}</label>
          <input
            type="text"
            value={replacement}
            onChange={(e) => setReplacement(e.target.value)}
            className="jk-input font-mono"
          />
          <textarea rows={4} readOnly value={result.ok ? result.replaced : ''} className="jk-textarea" />
        </div>
      </div>

      {result.ok && (
        <div className="space-y-2">
          <div className="jk-label">
            {tr('Matches ({count})', { count: result.matches.length })}
          </div>
          {result.matches.length === 0 ? (
            <div className="text-xs text-[var(--ink-3)]">{tr('No matches')}</div>
          ) : (
            <div className="overflow-x-auto rounded-lg border-2 border-[var(--ink)]">
              <table className="w-full text-left font-mono text-xs">
                <thead className="border-b-2 border-[var(--ink)] bg-[var(--paper-2)]">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">{tr('Index')}</th>
                    <th className="px-3 py-2">{tr('Match')}</th>
                    <th className="px-3 py-2">{tr('Groups')}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.matches.map((m, idx) => (
                    <tr key={idx} className="border-t border-[var(--line-soft)]">
                      <td className="px-3 py-1.5">{idx + 1}</td>
                      <td className="px-3 py-1.5">{m.index}</td>
                      <td className="px-3 py-1.5 font-bold">{m.value}</td>
                      <td className="px-3 py-1.5">{m.groups.length > 0 ? m.groups.join(' | ') : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

type Tab = 'test' | 'examples';

export default function RegexTesterTool() {
  const { tr } = useI18n();
  const [tab, setTab] = useToolState<Tab>('tab', 'test');
  const [incoming, setIncoming] = useState<Incoming | null>(null);

  const tabs: Array<[Tab, string]> = [
    ['test', tr('Test a pattern')],
    ['examples', tr('Generate from examples')],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`jk-btn text-xs ${tab === id ? 'jk-btn-primary' : ''}`}>
            {label}
          </button>
        ))}
      </div>
      {/* Both panels stay mounted so each keeps its inputs while switching tabs. */}
      <div hidden={tab !== 'test'}>
        <TestPanel incoming={incoming} />
      </div>
      <div hidden={tab !== 'examples'}>
        <RegexExamplesPanel
          onUse={(pattern, testText) => {
            setIncoming({ pattern, testText, nonce: Date.now() });
            setTab('test');
          }}
        />
      </div>
    </div>
  );
}
