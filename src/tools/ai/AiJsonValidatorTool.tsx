import { useMemo } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { FIX_MESSAGES, repairJson } from '../../lib/json-repair';
import { validateJson } from '../../lib/json-schema';
import { useI18n } from '../../i18n';
import { useToolOutput, useToolState } from '../../hooks/useToolState';

const SAMPLE_JSON = `\`\`\`json
{
  // customer data
  "customer": {name: 'Ana Silva', email: "ana@example"},
  "items": [
    {"sku": "PEN-01", "qty": 2,},
    {"sku": "NOTE-05", "qty": "three"}
  ],
  "gift": True,
  "total": 12.5,
\`\`\``;

const SAMPLE_SCHEMA = `{
  "type": "object",
  "properties": {
    "customer": {
      "type": "object",
      "properties": {
        "name": { "type": "string" },
        "email": { "type": "string", "format": "email" }
      },
      "required": ["name", "email"]
    },
    "items": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "properties": { "sku": { "type": "string" }, "qty": { "type": "integer", "minimum": 1 } },
        "required": ["sku", "qty"]
      }
    },
    "gift": { "type": "boolean" },
    "total": { "type": "number" }
  },
  "required": ["customer", "items", "total"]
}`;

export default function AiJsonValidatorTool() {
  const { t, tr, trn } = useI18n();
  const [reply, setReply] = useToolState('reply', () => `${tr('Here is the extracted order:')}\n\n${SAMPLE_JSON}`);
  const [schemaText, setSchemaText] = useToolState('schema', SAMPLE_SCHEMA);

  const repaired = useMemo(() => repairJson(reply), [reply]);
  useToolOutput('json', repaired.error ? '' : repaired.output);

  const validation = useMemo(() => {
    if (repaired.error || repaired.value === undefined || !schemaText.trim()) return null;
    try {
      return validateJson(JSON.parse(schemaText) as Record<string, unknown>, repaired.value);
    } catch (e) {
      return { valid: false, errors: [], schemaError: e instanceof Error ? e.message : String(e) };
    }
  }, [repaired, schemaText]);

  const errorsForPrompt = validation && !validation.valid && validation.errors.length
    ? tr('Your previous answer did not match the required JSON schema. Fix these problems and answer again with only the corrected JSON:\n{list}', {
        list: validation.errors.map((e) => `- ${e.path}: ${e.message}`).join('\n'),
      })
    : '';

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label htmlFor="aj-reply" className="jk-label mb-1.5 block">{tr('Model reply')}</label>
          <textarea id="aj-reply" rows={14} value={reply} onChange={(e) => setReply(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
        </div>
        <div>
          <label htmlFor="aj-schema" className="jk-label mb-1.5 block">{tr('Expected JSON Schema (optional)')}</label>
          <textarea id="aj-schema" rows={14} value={schemaText} onChange={(e) => setSchemaText(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="space-y-2" data-testid="repair-result">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-black">
              {repaired.error ? (
                <span className="text-[var(--danger)]">✗ {tr('Could not repair the JSON')}</span>
              ) : repaired.fixes.length ? (
                <span className="text-[var(--warning)]">{trn('Repaired: {count} fix', 'Repaired: {count} fixes', repaired.fixes.length)}</span>
              ) : (
                <span className="text-[var(--success)]">✓ {tr('Already valid JSON')}</span>
              )}
            </h2>
            <CopyButton text={repaired.error ? '' : repaired.output} className="px-2.5 py-1 text-xs" />
          </div>
          {repaired.fixes.length > 0 && (
            <ul className="space-y-0.5 text-xs text-[var(--ink-2)]">
              {repaired.fixes.map((f) => (
                <li key={f}>✓ {tr(FIX_MESSAGES[f])}</li>
              ))}
            </ul>
          )}
          {repaired.error && <p className="font-mono text-xs text-[var(--danger)]">{repaired.error}</p>}
          <textarea readOnly rows={14} value={repaired.output} data-testid="repaired-json" className="jk-textarea font-mono text-xs" />
        </section>

        <section className="space-y-2" data-testid="ai-schema-result">
          <h2 className="font-black">{tr('Schema check')}</h2>
          {!schemaText.trim() ? (
            <p className="text-sm text-[var(--ink-3)]">{tr('Add a schema to check the structure, not only the syntax.')}</p>
          ) : !validation ? (
            <p className="text-sm text-[var(--ink-3)]">{tr('Fix the JSON first.')}</p>
          ) : 'schemaError' in validation ? (
            <p className="font-mono text-xs text-[var(--danger)]">{tr('Invalid schema')}: {validation.schemaError}</p>
          ) : validation.valid ? (
            <p className="font-bold text-[var(--success)]">✓ {tr('Valid: the JSON matches the schema')}</p>
          ) : (
            <>
              <p className="font-bold text-[var(--danger)]">✗ {trn('{count} problem found', '{count} problems found', validation.errors.length)}</p>
              <ul className="space-y-1 font-mono text-xs">
                {validation.errors.map((e, i) => (
                  <li key={i}>
                    <span className="font-bold">{e.path}</span> {e.message}
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="jk-label">{tr('Message to send back to the model')}</span>
                  <CopyButton text={errorsForPrompt} className="px-2.5 py-1 text-xs" />
                </div>
                <textarea readOnly rows={6} value={errorsForPrompt} className="jk-textarea text-xs" data-testid="retry-prompt" />
              </div>
            </>
          )}
          <p className="text-xs text-[var(--ink-3)]">{t.nav.localBadge}</p>
        </section>
      </div>
    </div>
  );
}
