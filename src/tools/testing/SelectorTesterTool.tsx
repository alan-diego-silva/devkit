import { useMemo } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { describeMatches, runSelector, type SelectorMode } from '../../lib/selectors';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

const SAMPLE_HTML = `<form class="login">
  <label for="email">Email</label>
  <input id="email" type="email" name="email">
  <label for="password">Password</label>
  <input id="password" type="password" name="password">
  <label><input type="checkbox" name="remember"> Remember me</label>
  <button type="submit" data-testid="login-submit">Sign in</button>
  <a href="/forgot">Forgot password?</a>
</form>
<ul class="errors">
  <li class="error">Email is required</li>
  <li class="error">Password is too short</li>
</ul>`;

export default function SelectorTesterTool() {
  const { t, tr, trn } = useI18n();
  const [html, setHtml] = useToolState('html', SAMPLE_HTML);
  const [mode, setMode] = useToolState<SelectorMode>('mode', 'css');
  const [selector, setSelector] = useToolState('selector', 'form input');

  const result = useMemo(() => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    try {
      return { matches: describeMatches(doc, runSelector(doc, selector, mode)), error: '' };
    } catch (e) {
      return { matches: [], error: e instanceof Error ? e.message : String(e) };
    }
  }, [html, selector, mode]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex gap-2" role="tablist">
          {(
            [
              ['css', 'CSS'],
              ['xpath', 'XPath'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => setMode(id)} className={`jk-btn text-xs ${mode === id ? 'jk-btn-primary' : ''}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="min-w-64 flex-1">
          <label htmlFor="sel-input" className="jk-label mb-1.5 block">{tr('Selector')}</label>
          <input
            id="sel-input"
            value={selector}
            onChange={(e) => setSelector(e.target.value)}
            className="jk-input w-full font-mono"
            placeholder={mode === 'css' ? 'form button[type=submit]' : "//button[contains(., 'Sign in')]"}
            spellCheck={false}
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label htmlFor="sel-html" className="jk-label mb-1.5 block">HTML</label>
          <textarea id="sel-html" rows={18} value={html} onChange={(e) => setHtml(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
          <p className="mt-1.5 text-xs text-[var(--ink-3)]">{tr('Tip: in DevTools, right-click an element → Copy → Copy outerHTML.')}</p>
        </div>
        <section data-testid="selector-results">
          {result.error ? (
            <p className="font-mono text-xs text-[var(--danger)]" role="alert">{t.common.error}: {result.error}</p>
          ) : (
            <>
              <p className="mb-2 font-bold">
                {result.matches.length === 0 ? (
                  <span className="text-[var(--danger)]">{tr('No elements match')}</span>
                ) : (
                  <span className={result.matches.length === 1 ? 'text-[var(--success)]' : 'text-[var(--warning)]'}>
                    {trn('{count} element matches', '{count} elements match', result.matches.length)}
                  </span>
                )}
              </p>
              {result.matches.length > 1 && <p className="mb-2 text-xs text-[var(--ink-3)]">{tr('Tests are more stable when a selector matches exactly one element.')}</p>}
              <ol className="space-y-3">
                {result.matches.map((m, i) => (
                  <li key={i} className="jk-card-flat space-y-1.5 p-3">
                    <code className="block font-mono text-[11px] break-all text-[var(--ink-2)]">{m.html}</code>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <code className="font-mono text-xs font-bold break-all">{m.locator}</code>
                      <CopyButton text={m.locator} label={tr('Copy locator')} className="shrink-0 px-2 py-0.5 text-xs" />
                    </div>
                  </li>
                ))}
              </ol>
              {result.matches.length > 0 && (
                <p className="mt-2 text-xs text-[var(--ink-3)]">{tr('Suggested Playwright locators prefer test ids, roles and labels over CSS.')}</p>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
