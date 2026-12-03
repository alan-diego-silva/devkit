import { useMemo } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { ISSUE_MESSAGES, detectLanguage, formatGherkin, lintGherkin } from '../../lib/gherkin';
import { useI18n, type LocaleCode } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

const SAMPLES: Record<LocaleCode, string> = {
  en: `@checkout
Feature: Checkout
Scenario: Pay with a saved card
Given I have 2 items in my cart
  When I pay with my saved card
Then the order is confirmed
Scenario: Expired card
Given my saved card has expired
When I pay with it
Scenario Outline: Coupons
Given a cart worth <total>
When I apply the coupon "<code>"
Then I pay <final>
Examples:
|total|code|final|
|100|SAVE10|90|
`,
  pt: `# language: pt
@checkout
Funcionalidade: Pagamento
Cenário: Pagar com cartão salvo
Dado que tenho 2 itens no carrinho
  Quando pago com meu cartão salvo
Então o pedido é confirmado
Cenário: Cartão vencido
Dado que meu cartão salvo venceu
Quando pago com ele
Esquema do Cenário: Cupons
Dado um carrinho de <total>
Quando aplico o cupom "<codigo>"
Então pago <final>
Exemplos:
|total|codigo|final|
|100|DESC10|90|
`,
  es: `# language: es
@checkout
Característica: Pago
Escenario: Pagar con tarjeta guardada
Dado que tengo 2 artículos en el carrito
  Cuando pago con mi tarjeta guardada
Entonces el pedido se confirma
Escenario: Tarjeta caducada
Dado que mi tarjeta guardada caducó
Cuando pago con ella
Esquema del escenario: Cupones
Dado un carrito de <total>
Cuando aplico el cupón "<codigo>"
Entonces pago <final>
Ejemplos:
|total|codigo|final|
|100|DESC10|90|
`,
  fr: `# language: fr
@checkout
Fonctionnalité: Paiement
Scénario: Payer avec une carte enregistrée
Soit un panier avec 2 articles
  Quand je paie avec ma carte enregistrée
Alors la commande est confirmée
Scénario: Carte expirée
Soit ma carte enregistrée a expiré
Quand je paie avec
Plan du scénario: Codes promo
Soit un panier de <total>
Quand j'applique le code "<code>"
Alors je paie <final>
Exemples:
|total|code|final|
|100|REMISE10|90|
`,
  de: `# language: de
@checkout
Funktionalität: Bezahlen
Szenario: Mit gespeicherter Karte bezahlen
Angenommen ich habe 2 Artikel im Warenkorb
  Wenn ich mit meiner gespeicherten Karte bezahle
Dann ist die Bestellung bestätigt
Szenario: Abgelaufene Karte
Angenommen meine gespeicherte Karte ist abgelaufen
Wenn ich damit bezahle
Szenariogrundriss: Gutscheine
Angenommen ein Warenkorb über <summe>
Wenn ich den Gutschein "<code>" einlöse
Dann zahle ich <ende>
Beispiele:
|summe|code|ende|
|100|RABATT10|90|
`,
};

export default function GherkinTool() {
  const { t, tr, locale, trn } = useI18n();
  const [source, setSource] = useToolState('source', () => SAMPLES[locale]);

  const lang = useMemo(() => detectLanguage(source), [source]);
  const formatted = useMemo(() => (source.trim() ? formatGherkin(source) : ''), [source]);
  const issues = useMemo(() => (source.trim() ? lintGherkin(source) : []), [source]);
  const errors = issues.filter((i) => i.severity === 'error').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="jk-btn jk-btn-primary text-xs" disabled={!formatted || formatted === source} onClick={() => setSource(formatted)}>
          {tr('Format in place')}
        </button>
        <CopyButton text={formatted} label={tr('Copy formatted')} className="text-xs" />
        <span className="jk-badge">{tr('Keywords')}: {lang.toUpperCase()}</span>
        <span className="text-xs text-[var(--ink-3)]">{tr('Add "# language: pt" (or es, fr, de) on the first line for other languages.')}</span>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label htmlFor="gh-source" className="jk-label mb-1.5 block">{tr('Feature file')}</label>
          <textarea id="gh-source" rows={22} value={source} onChange={(e) => setSource(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
        </div>
        <div>
          <span className="jk-label mb-1.5 block">{tr('Formatted')}</span>
          <textarea readOnly rows={22} value={formatted} data-testid="gherkin-formatted" className="jk-textarea font-mono text-xs" />
        </div>
      </div>

      <section className="jk-card-flat p-4" data-testid="gherkin-issues">
        {issues.length === 0 ? (
          <p className="font-bold text-[var(--success)]">✓ {tr('No problems found')}</p>
        ) : (
          <>
            <p className="mb-2 font-bold">
              {trn('{count} problem found', '{count} problems found', issues.length)}
              {errors > 0 && <span className="text-[var(--danger)]"> · {trn('{count} error', '{count} errors', errors)}</span>}
            </p>
            <ul className="space-y-1 text-sm">
              {issues.map((issue, i) => (
                <li key={i} className="flex gap-3">
                  <span className="w-16 shrink-0 font-mono text-xs text-[var(--ink-3)]">{tr('line {n}', { n: issue.line })}</span>
                  <span className={`w-20 shrink-0 text-xs font-black uppercase ${issue.severity === 'error' ? 'text-[var(--danger)]' : 'text-[var(--warning)]'}`}>
                    {issue.severity === 'error' ? t.common.error : tr('Warning')}
                  </span>
                  <span>{tr(ISSUE_MESSAGES[issue.code], issue.params)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
