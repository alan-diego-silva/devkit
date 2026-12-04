import { useMemo } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { jsonToXml, xmlToJson } from '../../lib/xml-json';
import { useI18n } from '../../i18n';
import { useToolOutput, useToolState } from '../../hooks/useToolState';

const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<order id="1042" status="paid">
  <customer>
    <name>Ana Silva</name>
    <email>ana@example.com</email>
  </customer>
  <item sku="PEN-01" qty="2">Blue pen</item>
  <item sku="NOTE-05" qty="1">Notebook</item>
  <total currency="EUR">12.50</total>
</order>`;

type Direction = 'xml2json' | 'json2xml';

export default function XmlJsonTool() {
  const { t, tr } = useI18n();
  const [direction, setDirection] = useToolState<Direction>('direction', 'xml2json');
  const [input, setInput] = useToolState('input', SAMPLE_XML);
  const [attributes, setAttributes] = useToolState('attributes', true);
  const [parseValues, setParseValues] = useToolState('parseValues', true);

  const result = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' };
    try {
      if (direction === 'xml2json') return { output: JSON.stringify(xmlToJson(input, { attributes, parseValues }), null, 2), error: '' };
      return { output: jsonToXml(JSON.parse(input)), error: '' };
    } catch (e) {
      return { output: '', error: e instanceof Error ? e.message : String(e) };
    }
  }, [input, direction, attributes, parseValues]);
  useToolOutput(direction === 'xml2json' ? 'json' : 'xml', result.output);

  const swap = () => {
    if (result.output) setInput(result.output);
    setDirection(direction === 'xml2json' ? 'json2xml' : 'xml2json');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        {(
          [
            ['xml2json', 'XML → JSON'],
            ['json2xml', 'JSON → XML'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={direction === id} onClick={() => setDirection(id)} className={`jk-btn text-xs ${direction === id ? 'jk-btn-primary' : ''}`}>
            {label}
          </button>
        ))}
        <button type="button" className="jk-btn text-xs" onClick={swap} disabled={!result.output}>
          {t.common.swap}
        </button>
        {direction === 'xml2json' && (
          <>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
              <input type="checkbox" checked={attributes} onChange={(e) => setAttributes(e.target.checked)} />
              <span>{tr('Keep attributes (as @_name)')}</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
              <input type="checkbox" checked={parseValues} onChange={(e) => setParseValues(e.target.checked)} />
              <span>{tr('Convert numbers and booleans')}</span>
            </label>
          </>
        )}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label htmlFor="xj-input" className="jk-label mb-1.5 block">{direction === 'xml2json' ? 'XML' : 'JSON'}</label>
          <textarea id="xj-input" rows={18} value={input} onChange={(e) => setInput(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="jk-label">{direction === 'xml2json' ? 'JSON' : 'XML'}</span>
            <CopyButton text={result.output} className="px-2.5 py-1 text-xs" />
          </div>
          <textarea readOnly rows={18} value={result.output} data-testid="xml-output" className="jk-textarea font-mono text-xs" />
          {result.error && <p className="mt-2 font-mono text-xs text-[var(--danger)]" role="alert">{t.common.error}: {result.error}</p>}
        </div>
      </div>
    </div>
  );
}
