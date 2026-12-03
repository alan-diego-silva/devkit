import { useMemo } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  DEFAULT_PRICES,
  PRICES_AS_OF,
  PRICING_URL,
  costUsd,
  formatUsd,
  sanitizePrices,
  textStats,
  type ModelPrice,
} from '../../lib/token-cost';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

export default function TokenCounterTool() {
  const { tr, locale } = useI18n();
  const [text, setText] = useToolState('text', '');
  const [outputTokens, setOutputTokens] = useToolState('outputTokens', 1000);
  const [calls, setCalls] = useToolState('calls', 1);
  const [rawPrices, setPrices] = useToolState<ModelPrice[]>('prices', DEFAULT_PRICES);
  const prices = useMemo(() => sanitizePrices(rawPrices), [rawPrices]);

  const stats = useMemo(() => textStats(text), [text]);
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  const updateRow = (index: number, patch: Partial<ModelPrice>) =>
    setPrices(prices.map((p, i) => (i === index ? { ...p, ...patch } : p)));

  const statCards: Array<[string, string]> = [
    [tr('Estimated tokens'), `≈ ${number.format(stats.tokens)}`],
    [tr('Likely range'), `${number.format(stats.tokensLow)} – ${number.format(stats.tokensHigh)}`],
    [tr('Words'), number.format(stats.words)],
    [tr('Characters'), number.format(stats.characters)],
  ];

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="tc-text" className="jk-label mb-1.5 block">{tr('Text, prompt or document')}</label>
        <textarea
          id="tc-text"
          rows={10}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={tr('Paste the text you plan to send to the model…')}
          className="jk-textarea"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {statCards.map(([label, value]) => (
          <div key={label} className="jk-card-flat p-3">
            <div className="jk-label">{label}</div>
            <div className="mt-1 font-mono text-lg font-black" data-testid={label === statCards[0][0] ? 'token-total' : undefined}>
              {value}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="tc-out" className="jk-label mb-1.5 block">{tr('Expected output tokens')}</label>
          <input
            id="tc-out"
            type="number"
            min={0}
            value={outputTokens}
            onChange={(e) => setOutputTokens(Math.max(0, Number(e.target.value) || 0))}
            className="jk-input w-36"
          />
        </div>
        <div>
          <label htmlFor="tc-calls" className="jk-label mb-1.5 block">{tr('Number of requests')}</label>
          <input
            id="tc-calls"
            type="number"
            min={1}
            value={calls}
            onChange={(e) => setCalls(Math.max(1, Number(e.target.value) || 1))}
            className="jk-input w-36"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm" data-testid="cost-table">
          <thead>
            <tr className="text-start">
              <th className="jk-label px-2 py-2 text-start">{tr('Model')}</th>
              <th className="jk-label px-2 py-2 text-start">{tr('Input $ / 1M')}</th>
              <th className="jk-label px-2 py-2 text-start">{tr('Output $ / 1M')}</th>
              <th className="jk-label px-2 py-2 text-end">{tr('Estimated cost')}</th>
              <th className="px-2 py-2" />
            </tr>
          </thead>
          <tbody>
            {prices.map((p, i) => (
              <tr key={i} className="border-t-2 border-[var(--line-soft)]">
                <td className="px-2 py-1.5">
                  <input
                    aria-label={tr('Model')}
                    value={p.name}
                    onChange={(e) => updateRow(i, { name: e.target.value })}
                    className="jk-input w-full font-bold"
                  />
                </td>
                <td className="px-2 py-1.5">
                  <input
                    aria-label={tr('Input $ / 1M')}
                    type="number"
                    min={0}
                    step="0.01"
                    value={p.input}
                    onChange={(e) => updateRow(i, { input: Number(e.target.value) || 0 })}
                    className="jk-input w-24 font-mono"
                  />
                </td>
                <td className="px-2 py-1.5">
                  <input
                    aria-label={tr('Output $ / 1M')}
                    type="number"
                    min={0}
                    step="0.01"
                    value={p.output}
                    onChange={(e) => updateRow(i, { output: Number(e.target.value) || 0 })}
                    className="jk-input w-24 font-mono"
                  />
                </td>
                <td className="px-2 py-1.5 text-end font-mono font-black">
                  {formatUsd(costUsd(stats.tokens, outputTokens, p) * calls, locale)}
                </td>
                <td className="px-2 py-1.5 text-end">
                  <button
                    type="button"
                    onClick={() => setPrices(prices.filter((_, j) => j !== i))}
                    aria-label={tr('Remove model')}
                    className="jk-btn size-8 p-0"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="jk-btn text-xs" onClick={() => setPrices([...prices, { name: tr('Other model'), input: 0, output: 0 }])}>
          <Plus className="size-4" />
          <span>{tr('Add model')}</span>
        </button>
        <button type="button" className="jk-btn text-xs" onClick={() => setPrices(DEFAULT_PRICES)}>
          <RotateCcw className="size-4" />
          <span>{tr('Reset prices')}</span>
        </button>
      </div>

      <p className="text-xs text-[var(--ink-3)]">
        {tr('Token counts are estimates: each model has its own tokenizer, and code or non-English text usually needs more tokens. Default prices are Anthropic list prices from {date}; check the', { date: PRICES_AS_OF })}{' '}
        <a href={PRICING_URL} target="_blank" rel="noopener noreferrer" className="font-bold underline">
          {tr('official pricing page')}
        </a>
        .
      </p>
    </div>
  );
}
