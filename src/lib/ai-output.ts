/** Clean up text copied from AI chat replies. */

export interface CodeBlock {
  lang: string;
  code: string;
}

/** Fenced code blocks (``` or ~~~), including an unclosed last block from a cut-off reply. */
export function extractCodeBlocks(text: string): CodeBlock[] {
  const blocks: CodeBlock[] = [];
  const re = /^([ \t]*)(```+|~~~+)[ \t]*([\w+#.-]*)[^\n]*\n([\s\S]*?)(?:^\1\2[ \t]*$|(?![\s\S]))/gm;
  for (const m of text.matchAll(re)) {
    const indent = m[1];
    const code = m[4]
      .split('\n')
      .map((l) => (indent && l.startsWith(indent) ? l.slice(indent.length) : l))
      .join('\n')
      .replace(/\n$/, '');
    blocks.push({ lang: m[3].toLowerCase(), code });
  }
  return blocks;
}

/** Turn Markdown into readable plain text, keeping list structure and code contents. */
export function stripMarkdown(text: string): string {
  return text
    .replace(/^([ \t]*)(```+|~~~+)[^\n]*\n([\s\S]*?)^\1\2[ \t]*$/gm, '$3')
    // [ \t] rather than \s so a pattern never swallows the line breaks around it.
    .replace(/^#{1,6}[ \t]+/gm, '')
    .replace(/^[ \t]*>[ \t]?/gm, '')
    .replace(/^[ \t]*([-*_])([ \t]*\1){2,}[ \t]*$/gm, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, '$1 ($2)')
    .replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, '$2')
    .replace(/(^|[^\w*])\*(?=\S)([^*\n]*?\S)\*(?!\w)/g, '$1$2')
    .replace(/(^|[^\w_])_(?=\S)([^_\n]*?\S)_(?!\w)/g, '$1$2')
    .replace(/~~(?=\S)([\s\S]*?\S)~~/g, '$1')
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/^([ \t]*)[*+][ \t]+/gm, '$1- ')
    .replace(/^\|?[ \t]*:?-{3,}:?[ \t]*(\|[ \t]*:?-{3,}:?[ \t]*)*\|?[ \t]*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export interface CleanOptions {
  straightQuotes: boolean;
  removeInvisible: boolean;
  collapseBlankLines: boolean;
  trimLines: boolean;
}

// U+200D (zero-width joiner) is kept: removing it would split emoji such as families and flags.
const ZERO_WIDTH = new RegExp(`[${String.fromCharCode(0x200b, 0x200c, 0x2060, 0xfeff, 0xad)}]`, 'g');
const NBSP = new RegExp(`[${String.fromCharCode(0xa0, 0x202f)}]`, 'g');

export function cleanText(text: string, o: CleanOptions): string {
  let s = text;
  if (o.straightQuotes) {
    s = s
      .replace(/[‘’‚′]/g, "'")
      .replace(/[“”„″]/g, '"')
      .replace(/…/g, '...');
  }
  if (o.removeInvisible) s = s.replace(ZERO_WIDTH, '').replace(NBSP, ' ');
  if (o.trimLines) s = s.split('\n').map((l) => l.replace(/[ \t]+$/, '')).join('\n');
  if (o.collapseBlankLines) s = s.replace(/\n{3,}/g, '\n\n');
  return s;
}

/** How many characters each option would change, so the UI can show what was found. */
export function countIssues(text: string) {
  return {
    smartQuotes: (text.match(/[‘’‚“”„…]/g) ?? []).length,
    invisible: (text.match(ZERO_WIDTH) ?? []).length + (text.match(NBSP) ?? []).length,
  };
}
