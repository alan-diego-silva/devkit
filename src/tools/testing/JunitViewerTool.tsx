import { useMemo, useState } from 'react';
import { FileDropZone } from '../../components/FileDropZone';
import { parseJunit, slowestCases, type CaseStatus, type TestCase } from '../../lib/junit';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

const SAMPLE = `<testsuites>
  <testsuite name="checkout.spec.ts" time="4.2">
    <testcase classname="Checkout" name="pays with a saved card" time="1.3"/>
    <testcase classname="Checkout" name="rejects an expired card" time="2.1">
      <failure message="Expected error banner to be visible">Error: expect(locator).toBeVisible()
    at checkout.spec.ts:57:31</failure>
    </testcase>
    <testcase classname="Checkout" name="applies gift card" time="0"><skipped/></testcase>
  </testsuite>
  <testsuite name="login.spec.ts" time="1.6">
    <testcase classname="Login" name="logs in with email" time="0.9"/>
    <testcase classname="Login" name="locks after 5 attempts" time="0.7"/>
  </testsuite>
</testsuites>`;

type Filter = 'all' | 'problems' | CaseStatus;

const STATUS_STYLE: Record<CaseStatus, string> = {
  passed: 'text-[var(--success)]',
  failed: 'text-[var(--danger)]',
  error: 'text-[var(--danger)]',
  skipped: 'text-[var(--warning)]',
};

export default function JunitViewerTool() {
  const { t, tr } = useI18n();
  const [xml, setXml] = useState(SAMPLE);
  const [filter, setFilter] = useToolState<Filter>('filter', 'all');
  const [search, setSearch] = useToolState('search', '');
  const [open, setOpen] = useState<string | null>(null);

  const parsed = useMemo(() => {
    try {
      return { report: parseJunit(xml), error: '' };
    } catch (e) {
      return { report: null, error: e instanceof Error ? e.message : String(e) };
    }
  }, [xml]);

  const statusLabel: Record<CaseStatus, string> = {
    passed: tr('Passed'),
    failed: tr('Failed'),
    error: t.common.error,
    skipped: tr('Skipped'),
  };

  const matches = (c: TestCase) => {
    if (filter === 'problems' && (c.status === 'passed' || c.status === 'skipped')) return false;
    if (filter !== 'all' && filter !== 'problems' && c.status !== filter) return false;
    const q = search.trim().toLowerCase();
    return !q || `${c.suite} ${c.classname} ${c.name} ${c.message}`.toLowerCase().includes(q);
  };

  const report = parsed.report;
  const passRate = report && report.totals.tests ? Math.round((report.totals.passed / (report.totals.tests - report.totals.skipped || 1)) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <FileDropZone
          accept=".xml,text/xml,application/xml"
          onFiles={async (files) => files[0] && setXml(await files[0].text())}
          hint={tr('Drop a JUnit XML report (Jest, pytest, Maven, Playwright, Cypress…)')}
        />
        <div>
          <label htmlFor="ju-xml" className="jk-label mb-1.5 block">{tr('Or paste the XML')}</label>
          <textarea id="ju-xml" rows={6} value={xml} onChange={(e) => setXml(e.target.value)} className="jk-textarea font-mono text-[11px]" spellCheck={false} />
        </div>
      </div>

      {parsed.error && (
        <p className="font-mono text-xs text-[var(--danger)]" role="alert">{t.common.error}: {parsed.error}</p>
      )}

      {report && (
        <>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6" data-testid="junit-totals">
            {(
              [
                [tr('Tests'), report.totals.tests, ''],
                [tr('Passed'), report.totals.passed, STATUS_STYLE.passed],
                [tr('Failed'), report.totals.failed, STATUS_STYLE.failed],
                [t.common.error, report.totals.errors, STATUS_STYLE.error],
                [tr('Skipped'), report.totals.skipped, STATUS_STYLE.skipped],
                [tr('Pass rate'), `${passRate}%`, ''],
              ] as const
            ).map(([label, value, style]) => (
              <div key={label} className="jk-card-flat p-3">
                <div className="jk-label">{label}</div>
                <div className={`mt-1 font-mono text-lg font-black ${style}`}>{value}</div>
              </div>
            ))}
          </div>
          <p className="text-xs text-[var(--ink-2)]">
            {tr('Total time')}: <span className="font-mono font-bold">{report.totals.time.toFixed(2)} s</span> · {tr('Slowest')}:{' '}
            {slowestCases(report, 3).map((c) => `${c.name} (${c.time.toFixed(2)} s)`).join(', ')}
          </p>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="ju-filter" className="jk-label mb-1.5 block">{tr('Show')}</label>
              <select id="ju-filter" value={filter} onChange={(e) => setFilter(e.target.value as Filter)} className="jk-select">
                <option value="all">{tr('All tests')}</option>
                <option value="problems">{tr('Failures and errors')}</option>
                <option value="failed">{statusLabel.failed}</option>
                <option value="error">{statusLabel.error}</option>
                <option value="skipped">{statusLabel.skipped}</option>
                <option value="passed">{statusLabel.passed}</option>
              </select>
            </div>
            <div className="min-w-56 flex-1">
              <label htmlFor="ju-search" className="jk-label mb-1.5 block">{tr('Search tests or messages')}</label>
              <input id="ju-search" value={search} onChange={(e) => setSearch(e.target.value)} className="jk-input w-full" />
            </div>
          </div>

          <div className="space-y-4" data-testid="junit-suites">
            {report.suites.map((suite) => {
              const cases = suite.cases.filter(matches);
              if (!cases.length) return null;
              return (
                <section key={suite.name} className="jk-card-flat p-3">
                  <h2 className="mb-2 font-mono text-sm font-black">
                    {suite.name} <span className="font-normal text-[var(--ink-3)]">· {suite.time.toFixed(2)} s</span>
                  </h2>
                  <ul className="divide-y divide-[var(--line-soft)]">
                    {cases.map((c) => {
                      const key = `${suite.name}::${c.classname}::${c.name}`;
                      const hasDetails = Boolean(c.message || c.details);
                      return (
                        <li key={key} className="py-1.5">
                          <button
                            type="button"
                            disabled={!hasDetails}
                            onClick={() => setOpen(open === key ? null : key)}
                            className="flex w-full items-baseline gap-3 text-start text-sm"
                          >
                            <span className={`w-20 shrink-0 text-xs font-black uppercase ${STATUS_STYLE[c.status]}`}>{statusLabel[c.status]}</span>
                            <span className="min-w-0 flex-1">
                              {c.name} {c.classname && <span className="text-xs text-[var(--ink-3)]">({c.classname})</span>}
                            </span>
                            <span className="font-mono text-xs text-[var(--ink-3)]">{c.time.toFixed(2)} s</span>
                          </button>
                          {c.message && <p className="mt-0.5 ps-[5.75rem] font-mono text-xs text-[var(--danger)]">{c.message}</p>}
                          {open === key && c.details && (
                            <pre className="mt-2 overflow-x-auto rounded-md bg-[var(--hover)] p-2 font-mono text-[11px] whitespace-pre-wrap">{c.details}</pre>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
