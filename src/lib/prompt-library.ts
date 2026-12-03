/** Saved prompts with {{variables}}. Stored in the browser only. */

export interface SavedPrompt {
  id: string;
  title: string;
  body: string;
  tags: string[];
  updatedAt: number;
}

const VAR_RE = /\{\{\s*([\p{L}\p{N}_.-]+)\s*\}\}/gu;

/** Unique variable names in order of first appearance. */
export function extractVariables(body: string): string[] {
  return [...new Set([...body.matchAll(VAR_RE)].map((m) => m[1]))];
}

/** Replace {{name}} with its value; unknown or empty variables stay visible so nothing is lost silently. */
export function fillTemplate(body: string, values: Record<string, string>): string {
  return body.replace(VAR_RE, (whole, name: string) => (values[name] ? values[name] : whole));
}

export function newId(): string {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function parseTags(text: string): string[] {
  return [...new Set(text.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))];
}

export function searchPrompts(prompts: SavedPrompt[], query: string, tag: string): SavedPrompt[] {
  const q = query.trim().toLowerCase();
  return prompts
    .filter((p) => !tag || p.tags.includes(tag))
    .filter((p) => !q || `${p.title}\n${p.body}\n${p.tags.join(' ')}`.toLowerCase().includes(q))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export const EXPORT_FORMAT = 'devkit-prompts';

export function exportLibrary(prompts: SavedPrompt[]): string {
  return JSON.stringify({ format: EXPORT_FORMAT, version: 1, prompts }, null, 2);
}

/**
 * Accepts our export format or a plain array of {title, body}. Imported prompts get fresh ids so
 * they never overwrite existing ones.
 */
export function importLibrary(json: string): SavedPrompt[] {
  const data: unknown = JSON.parse(json);
  const list = Array.isArray(data) ? data : (data as { prompts?: unknown })?.prompts;
  if (!Array.isArray(list)) throw new Error('No prompts found in this file');
  const now = Date.now();
  return list
    .filter((p): p is Record<string, unknown> => typeof p === 'object' && p !== null)
    .filter((p) => typeof p.body === 'string' && p.body.trim())
    .map((p, i) => ({
      id: newId(),
      title: typeof p.title === 'string' && p.title.trim() ? p.title.trim() : `Prompt ${i + 1}`,
      body: p.body as string,
      tags: Array.isArray(p.tags) ? p.tags.filter((t): t is string => typeof t === 'string').map((t) => t.toLowerCase()) : [],
      updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : now,
    }));
}

/** Validate what comes back from localStorage. */
export function parseStored(raw: string | null): SavedPrompt[] | null {
  if (!raw) return null;
  try {
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return null;
    return list.filter(
      (p): p is SavedPrompt =>
        typeof p === 'object' && p !== null && typeof p.id === 'string' && typeof p.title === 'string' && typeof p.body === 'string' && Array.isArray(p.tags),
    );
  } catch {
    return null;
  }
}
