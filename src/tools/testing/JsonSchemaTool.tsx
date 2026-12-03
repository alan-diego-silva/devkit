import { useMemo } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { generateSchema, validateJson, type ValidationResult } from '../../lib/json-schema';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

const SAMPLE_SCHEMA = `{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "id": { "type": "integer", "minimum": 1 },
    "email": { "type": "string", "format": "email" },
    "role": { "enum": ["admin", "qa", "viewer"] },
    "tags": { "type": "array", "items": { "type": "string" }, "uniqueItems": true }
  },
  "required": ["id", "email", "role"],
  "additionalProperties": false
}`;

const SAMPLE_DATA = `{
  "id": 0,
  "email": "ana.example.com",
  "role": "owner",
  "tags": ["a", "a"],
  "nickname": "ana"
}`;

type Mode = 'validate' | 'generate';

function parse(label: string, text: string): { value?: unknown; error?: string } {
  try {
    return { value: JSON.parse(text) };
  } catch (e) {
    return { error: `${label}: ${e instanceof Error ? e.message : String(e)}` };
  }
}

export default function JsonSchemaTool() {
  const { t, tr, trn } = useI18n();
  const [mode, setMode] = useToolState<Mode>('mode', 'validate');
  const [schemaText, setSchemaText] = useToolState('schema', SAMPLE_SCHEMA);
  const [dataText, setDataText] = useToolState('data', SAMPLE_DATA);
  const [sampleText, setSampleText] = useToolState('sample', SAMPLE_DATA);

  const validation = useMemo((): { result?: ValidationResult; error?: string } => {
    const schema = parse(tr('Schema'), schemaText);
    if (schema.error) return { error: schema.error };
    const data = parse(tr('Data'), dataText);
    if (data.error) return { error: data.error };
    try {
      return { result: validateJson(schema.value as Record<string, unknown>, data.value) };
    } catch (e) {
      return { error: `${tr('Invalid schema')}: ${e instanceof Error ? e.message : String(e)}` };
    }
  }, [schemaText, dataText, tr]);

  const generated = useMemo(() => {
    const sample = parse(tr('Sample'), sampleText);
    return sample.error ? { error: sample.error, text: '' } : { error: '', text: JSON.stringify(generateSchema(sample.value), null, 2) };
  }, [sampleText, tr]);

  const tab = (id: Mode, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === id}
      onClick={() => setMode(id)}
      className={`jk-btn text-xs ${mode === id ? 'jk-btn-primary' : ''}`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-5">
      <div className="flex gap-2" role="tablist">
        {tab('validate', tr('Validate JSON'))}
        {tab('generate', tr('Generate schema from JSON'))}
      </div>

      {mode === 'validate' ? (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <label htmlFor="js-schema" className="jk-label mb-1.5 block">JSON Schema</label>
              <textarea id="js-schema" rows={18} value={schemaText} onChange={(e) => setSchemaText(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
            </div>
            <div>
              <label htmlFor="js-data" className="jk-label mb-1.5 block">{tr('JSON to validate')}</label>
              <textarea id="js-data" rows={18} value={dataText} onChange={(e) => setDataText(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
            </div>
          </div>

          <div className="jk-card-flat p-4" data-testid="schema-result" role="status">
            {validation.error ? (
              <p className="font-mono text-xs text-[var(--danger)]">{validation.error}</p>
            ) : validation.result?.valid ? (
              <p className="font-bold text-[var(--success)]">✓ {tr('Valid: the JSON matches the schema')}</p>
            ) : (
              <>
                <p className="mb-2 font-bold text-[var(--danger)]">
                  ✗ {trn('{count} problem found', '{count} problems found', validation.result?.errors.length ?? 0)}
                </p>
                <ul className="space-y-1 font-mono text-xs">
                  {validation.result?.errors.map((e, i) => (
                    <li key={i}>
                      <span className="font-bold">{e.path}</span> {e.message} <span className="text-[var(--ink-3)]">({e.keyword})</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <p className="text-xs text-[var(--ink-3)]">{tr('Supports draft-07 and draft 2020-12, including formats such as email, date-time, uri and uuid.')}</p>
        </>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <label htmlFor="js-sample" className="jk-label mb-1.5 block">{tr('Sample JSON')}</label>
            <textarea id="js-sample" rows={18} value={sampleText} onChange={(e) => setSampleText(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
            {generated.error && <p className="mt-2 font-mono text-xs text-[var(--danger)]">{generated.error}</p>}
          </div>
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="jk-label">{t.common.output}</span>
              <div className="flex gap-2">
                <CopyButton text={generated.text} className="px-2.5 py-1 text-xs" />
                <button
                  type="button"
                  className="jk-btn px-2.5 py-1 text-xs"
                  disabled={!generated.text}
                  onClick={() => {
                    setSchemaText(generated.text);
                    setDataText(sampleText);
                    setMode('validate');
                  }}
                >
                  {tr('Use to validate')}
                </button>
              </div>
            </div>
            <textarea readOnly rows={18} value={generated.text} data-testid="generated-schema" className="jk-textarea font-mono text-xs" />
            <p className="mt-2 text-xs text-[var(--ink-3)]">
              {tr('Generated from one sample: add formats, limits and enums before using it in tests.')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
