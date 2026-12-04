import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Plus, Trash2, Upload } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { downloadText } from '../../lib/format';
import {
  exportLibrary,
  extractVariables,
  fillTemplate,
  importLibrary,
  newId,
  parseStored,
  parseTags,
  searchPrompts,
  type SavedPrompt,
} from '../../lib/prompt-library';
import { msg, useI18n } from '../../i18n';

const STORAGE_KEY = 'devkit-prompt-library';

const SEEDS = [
  {
    title: msg('Review a pull request'),
    body: msg('You are a senior {{language}} developer. Review this pull request for bugs, security problems and readability. Focus especially on: {{focus}}.\n\n{{diff}}'),
    tags: ['dev', 'review'],
  },
  {
    title: msg('Test cases from a user story'),
    body: msg('You are a QA engineer. Write test cases for this user story, including negative and boundary cases. Answer with a table: ID, steps, expected result.\n\nUser story:\n{{story}}'),
    tags: ['qa'],
  },
  {
    title: msg('Explain an error'),
    body: msg('Explain this {{language}} error in simple words, list the most likely causes and how to check each one.\n\n{{error}}'),
    tags: ['dev', 'debug'],
  },
];

function load(): SavedPrompt[] | null {
  try {
    return parseStored(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function save(prompts: SavedPrompt[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prompts));
  } catch {
    // Storage blocked or full: the library keeps working for this visit.
  }
}

/** A prompt sent from the Build tab; `nonce` changes on every save. */
export interface IncomingPrompt {
  title: string;
  body: string;
  nonce: number;
}

export function PromptLibraryPanel({ incoming }: { incoming: IncomingPrompt | null }) {
  const { t, tr } = useI18n();
  const [prompts, setPrompts] = useState<SavedPrompt[]>(
    () => load() ?? SEEDS.map((s, i) => ({ id: newId(), title: tr(s.title), body: tr(s.body), tags: s.tags, updatedAt: Date.now() - i })),
  );
  const [selectedId, setSelectedId] = useState<string | null>(() => prompts[0]?.id ?? null);
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [importError, setImportError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => save(prompts), [prompts]);
  useEffect(() => {
    if (!incoming) return;
    const prompt: SavedPrompt = { id: newId(), title: incoming.title, body: incoming.body, tags: [], updatedAt: Date.now() };
    setPrompts((list) => [prompt, ...list]);
    setSelectedId(prompt.id);
    setQuery('');
    setTag('');
  }, [incoming]);
  useEffect(() => setConfirmDelete(false), [selectedId]);

  const selected = prompts.find((p) => p.id === selectedId);
  const visible = useMemo(() => searchPrompts(prompts, query, tag), [prompts, query, tag]);
  const allTags = useMemo(() => [...new Set(prompts.flatMap((p) => p.tags))].sort(), [prompts]);
  const variables = useMemo(() => (selected ? extractVariables(selected.body) : []), [selected]);
  const filled = selected ? fillTemplate(selected.body, values) : '';

  const update = (patch: Partial<SavedPrompt>) =>
    setPrompts((list) => list.map((p) => (p.id === selectedId ? { ...p, ...patch, updatedAt: Date.now() } : p)));

  const create = () => {
    const prompt: SavedPrompt = { id: newId(), title: tr('New prompt'), body: '', tags: [], updatedAt: Date.now() };
    setPrompts((list) => [prompt, ...list]);
    setSelectedId(prompt.id);
    setQuery('');
    setTag('');
  };

  const remove = () => {
    setPrompts((list) => list.filter((p) => p.id !== selectedId));
    setSelectedId(visible.find((p) => p.id !== selectedId)?.id ?? null);
  };

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const imported = importLibrary(await file.text());
      setPrompts((list) => [...imported, ...list]);
      setSelectedId(imported[0]?.id ?? selectedId);
      setImportError('');
    } catch (e) {
      setImportError(e instanceof Error ? e.message : String(e));
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
      <aside className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="jk-btn jk-btn-primary text-xs" onClick={create}>
            <Plus className="size-4" />
            <span>{tr('New prompt')}</span>
          </button>
          <button type="button" className="jk-btn text-xs" onClick={() => downloadText(exportLibrary(prompts), 'prompts.json', 'application/json')}>
            <Download className="size-4" />
            <span>{tr('Export')}</span>
          </button>
          <button type="button" className="jk-btn text-xs" onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" />
            <span>{tr('Import')}</span>
          </button>
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => onImport(e.target.files?.[0])} data-testid="import-file" />
        </div>
        {importError && <p className="font-mono text-xs text-[var(--danger)]">{importError}</p>}
        <input
          aria-label={tr('Search prompts')}
          placeholder={tr('Search prompts')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="jk-input w-full"
        />
        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {['', ...allTags].map((tg) => (
              <button
                key={tg || '_all'}
                type="button"
                onClick={() => setTag(tg)}
                aria-pressed={tag === tg}
                className={`jk-badge cursor-pointer ${tag === tg ? 'bg-[var(--yellow)] text-[#111]' : ''}`}
              >
                {tg || tr('All')}
              </button>
            ))}
          </div>
        )}
        <ul className="space-y-1" data-testid="prompt-list">
          {visible.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setSelectedId(p.id)}
                aria-current={p.id === selectedId}
                className={`w-full rounded-md border-2 px-2.5 py-1.5 text-start text-sm ${p.id === selectedId ? 'border-[var(--ink)] bg-[var(--hover)] font-bold' : 'border-transparent hover:border-[var(--ink)]'}`}
              >
                {p.title || tr('Untitled')}
              </button>
            </li>
          ))}
          {!visible.length && <li className="text-xs text-[var(--ink-3)]">{tr('No prompts match.')}</li>}
        </ul>
        <p className="text-xs text-[var(--ink-3)]">{tr('Saved only in this browser. Use Export to back up or share with your team.')}</p>
      </aside>

      {selected ? (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
            <div>
              <label htmlFor="pl-title" className="jk-label mb-1.5 block">{tr('Title')}</label>
              <input id="pl-title" value={selected.title} onChange={(e) => update({ title: e.target.value })} className="jk-input w-full font-bold" />
            </div>
            <div>
              <label htmlFor="pl-tags" className="jk-label mb-1.5 block">{tr('Tags (comma separated)')}</label>
              <input
                id="pl-tags"
                key={selected.id}
                defaultValue={selected.tags.join(', ')}
                onBlur={(e) => update({ tags: parseTags(e.target.value) })}
                className="jk-input w-full"
              />
            </div>
          </div>
          <div>
            <label htmlFor="pl-body" className="jk-label mb-1.5 block">{tr('Prompt (use {{variable}} for parts that change)')}</label>
            <textarea id="pl-body" rows={8} value={selected.body} onChange={(e) => update({ body: e.target.value })} className="jk-textarea font-mono text-xs" />
          </div>

          {variables.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2" data-testid="variables">
              {variables.map((v) => (
                <div key={v}>
                  <label htmlFor={`pl-var-${v}`} className="jk-label mb-1.5 block font-mono">{v}</label>
                  <textarea id={`pl-var-${v}`} rows={2} value={values[v] ?? ''} onChange={(e) => setValues((vals) => ({ ...vals, [v]: e.target.value }))} className="jk-textarea text-sm" />
                </div>
              ))}
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="jk-label">{tr('Ready to paste')}</span>
              <CopyButton text={filled} className="px-2.5 py-1 text-xs" />
            </div>
            <textarea readOnly rows={8} value={filled} data-testid="filled-prompt" className="jk-textarea font-mono text-xs" />
          </div>

          <div className="flex justify-end">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs">{tr('Delete this prompt?')}</span>
                <button type="button" className="jk-btn text-xs text-[var(--danger)]" onClick={remove}>
                  {tr('Yes, delete')}
                </button>
                <button type="button" className="jk-btn text-xs" onClick={() => setConfirmDelete(false)}>
                  {tr('Cancel')}
                </button>
              </div>
            ) : (
              <button type="button" className="jk-btn text-xs" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="size-4" />
                <span>{t.common.remove}</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <p className="text-sm text-[var(--ink-3)]">{tr('Create a prompt to get started.')}</p>
      )}
    </div>
  );
}
