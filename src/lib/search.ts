import type { LocaleMessages } from '../i18n/types';
import type { ToolDefinition } from '../types/tool';

/** Search tools by id, keywords and their titles/descriptions in the given languages. */
export function filterTools(tools: ToolDefinition[], query: string, packs: LocaleMessages[]): ToolDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return tools;
  const terms = q.split(/\s+/).filter(Boolean);

  return tools.filter((tool) => {
    const haystackParts: string[] = [tool.id, tool.category, ...tool.keywords];
    for (const locale of packs) {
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
