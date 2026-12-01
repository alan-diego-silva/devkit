import { LOCALES } from '../i18n';
import type { ToolDefinition } from '../types/tool';

/**
 * Search tools across ALL installed locales (so users can type Chinese or English
 * keywords regardless of which UI language is active).
 */
export function filterTools(tools: ToolDefinition[], query: string): ToolDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return tools;
  const terms = q.split(/\s+/).filter(Boolean);

  return tools.filter((tool) => {
    const haystackParts: string[] = [tool.id, tool.category, ...tool.keywords];
    for (const locale of Object.values(LOCALES)) {
      const tt = locale.tools[tool.id];
      if (tt) {
        haystackParts.push(tt.title, tt.summary, tt.description);
      }
      const cat = locale.categories[tool.category];
      if (cat) {
        haystackParts.push(cat.name);
      }
    }
    const haystack = haystackParts.join(' ').toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
