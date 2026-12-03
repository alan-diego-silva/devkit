import { useMemo } from 'react';
import { describeCron, getNextCronRuns } from '../../lib/cron';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

const PRESETS = [
  { expr: '*/5 * * * *', label: 'Every 5 min' },
  { expr: '0 * * * *', label: 'Hourly' },
  { expr: '0 9 * * 1-5', label: 'Weekdays 09:00' },
  { expr: '30 2 * * 0', label: 'Sundays 02:30' },
  { expr: '0 0 1 * *', label: 'Monthly 1st 00:00' },
];

export default function CronParserTool() {
  const { locale, t, tr } = useI18n();
  const [expr, setExpr] = useToolState('expr', '0 9 * * 1-5');

  const analysis = useMemo(() => {
    try {
      const runs = getNextCronRuns(expr, 10);
      const summary = describeCron(expr, locale);
      return { ok: true as const, runs, summary };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) };
    }
  }, [expr, locale]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.expr}
            type="button"
            onClick={() => setExpr(p.expr)}
            className="jk-badge cursor-pointer hover:bg-[var(--yellow)] hover:text-[#111]"
          >
            <span>{tr(p.label)}</span>
            <code className="opacity-75">{p.expr}</code>
          </button>
        ))}
      </div>

      <div>
        <label className="jk-label mb-1.5 block">
          {tr('5-Field Cron Expression (min hour dom month dow)')}
        </label>
        <input
          type="text"
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          className="jk-input font-mono text-base font-bold"
        />
      </div>

      {!analysis.ok ? (
        <div className="rounded-md border-2 border-[var(--danger)] bg-[var(--danger-soft)] p-3 font-mono text-xs text-[var(--danger)]">
          {analysis.error}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="jk-card-flat bg-[var(--paper-2)] p-4">
            <div className="jk-label">{tr('Human Summary')}</div>
            <div className="mt-1 text-base font-extrabold">{analysis.summary}</div>
          </div>

          <div className="space-y-2">
            <div className="jk-label">{tr('Next 10 Trigger Times (Local)')}</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {analysis.runs.map((d, idx) => (
                <div key={idx} className="jk-card-flat flex items-center justify-between px-3.5 py-2 font-mono text-xs">
                  <span className="font-bold text-[var(--ink-3)]">#{idx + 1}</span>
                  <span>{d.toLocaleString(t.meta.htmlLang)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
