export interface DiffLine {
  type: 'equal' | 'add' | 'remove';
  text: string;
  oldLine?: number;
  newLine?: number;
}

export function computeLineDiff(
  oldText: string,
  newText: string,
  options?: { ignoreWhitespace?: boolean; ignoreCase?: boolean },
): DiffLine[] {
  const a = oldText.replace(/\r\n/g, '\n').split('\n');
  const b = newText.replace(/\r\n/g, '\n').split('\n');
  const norm = (s: string) => {
    let v = s;
    if (options?.ignoreWhitespace) v = v.trim().replace(/\s+/g, ' ');
    if (options?.ignoreCase) v = v.toLowerCase();
    return v;
  };
  const na = a.map(norm);
  const nb = b.map(norm);

  const m = a.length;
  const n = b.length;
  // Guard huge inputs to keep browser responsive
  if (m * n > 2_000_000) {
    const fallback: DiffLine[] = [];
    const maxLen = Math.max(m, n);
    for (let i = 0; i < maxLen; i++) {
      if (i < m && i < n && na[i] === nb[i]) {
        fallback.push({ type: 'equal', text: b[i], oldLine: i + 1, newLine: i + 1 });
      } else {
        if (i < m) fallback.push({ type: 'remove', text: a[i], oldLine: i + 1 });
        if (i < n) fallback.push({ type: 'add', text: b[i], newLine: i + 1 });
      }
    }
    return fallback;
  }

  const dp: Uint32Array[] = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (na[i] === nb[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (na[i] === nb[j]) {
      out.push({ type: 'equal', text: b[j], oldLine: i + 1, newLine: j + 1 });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: 'remove', text: a[i], oldLine: i + 1 });
      i++;
    } else {
      out.push({ type: 'add', text: b[j], newLine: j + 1 });
      j++;
    }
  }
  while (i < m) {
    out.push({ type: 'remove', text: a[i], oldLine: i + 1 });
    i++;
  }
  while (j < n) {
    out.push({ type: 'add', text: b[j], newLine: j + 1 });
    j++;
  }
  return out;
}

export function markdownToHtml(md: string): string {
  const escaped = md
    .replace(/\r\n/g, '\n')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const codeBlocks: string[] = [];
  const withPlaceholders = escaped.replace(/```(\w*)\n([\s\S]*?)```/g, (_m, lang: string, code: string) => {
    const idx = codeBlocks.length;
    codeBlocks.push(`<pre><code class="language-${lang || 'text'}">${code.trimEnd()}</code></pre>`);
    return `@@CODEBLOCK_${idx}@@`;
  });

  const renderInline = (line: string): string =>
    line
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/__([^_]+)__/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/~~([^~]+)~~/g, '<del>$1</del>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  const lines = withPlaceholders.split('\n');
  const html: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      html.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      html.push('</ol>');
      inOl = false;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const codeMatch = /^@@CODEBLOCK_(\d+)@@$/.exec(line.trim());
    if (codeMatch) {
      closeLists();
      html.push(codeBlocks[Number(codeMatch[1])]);
      continue;
    }
    if (/^\s*$/.test(line)) {
      closeLists();
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      closeLists();
      html.push('<hr />');
      continue;
    }
    const hMatch = /^(#{1,6})\s+(.+)$/.exec(line);
    if (hMatch) {
      closeLists();
      const lvl = hMatch[1].length;
      html.push(`<h${lvl}>${renderInline(hMatch[2])}</h${lvl}>`);
      continue;
    }
    if (line.startsWith('&gt; ')) {
      closeLists();
      html.push(`<blockquote>${renderInline(line.slice(5))}</blockquote>`);
      continue;
    }
    const ulMatch = /^\s*[-*+]\s+(.+)$/.exec(line);
    if (ulMatch) {
      if (inOl) {
        html.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        html.push('<ul>');
        inUl = true;
      }
      html.push(`<li>${renderInline(ulMatch[1])}</li>`);
      continue;
    }
    const olMatch = /^\s*\d+\.\s+(.+)$/.exec(line);
    if (olMatch) {
      if (inUl) {
        html.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        html.push('<ol>');
        inOl = true;
      }
      html.push(`<li>${renderInline(olMatch[1])}</li>`);
      continue;
    }
    closeLists();
    html.push(`<p>${renderInline(line)}</p>`);
  }
  closeLists();
  return html.join('\n');
}
