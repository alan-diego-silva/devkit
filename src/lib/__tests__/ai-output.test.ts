import { describe, expect, it } from 'vitest';
import { cleanText, countIssues, extractCodeBlocks, stripMarkdown } from '../ai-output';

const cp = (...c: number[]) => String.fromCodePoint(...c);

const REPLY = `Sure! Here's the fix:

\`\`\`ts
export const add = (a: number, b: number) => a + b;
\`\`\`

And a test:

\`\`\`python
def test_add():
    assert add(1, 2) == 3
\`\`\`
`;

describe('ai output', () => {
  it('extracts fenced code blocks with their language', () => {
    expect(extractCodeBlocks(REPLY)).toEqual([
      { lang: 'ts', code: 'export const add = (a: number, b: number) => a + b;' },
      { lang: 'python', code: 'def test_add():\n    assert add(1, 2) == 3' },
    ]);
  });

  it('keeps an unclosed last block from a cut-off reply and handles indented fences', () => {
    expect(extractCodeBlocks('text\n```js\nconst a = 1;\nconst b')).toEqual([{ lang: 'js', code: 'const a = 1;\nconst b' }]);
    expect(extractCodeBlocks('1. Step\n   ```bash\n   npm test\n   ```')).toEqual([{ lang: 'bash', code: 'npm test' }]);
    expect(extractCodeBlocks('no code here')).toEqual([]);
  });

  it('turns Markdown into plain text', () => {
    const md = `# Title

Some **bold**, *italic*, \`code\` and a [link](https://example.com).

> quoted

* one
* two

---

| a | b |
|---|---|
| 1 | 2 |`;
    expect(stripMarkdown(md)).toBe(
      'Title\n\nSome bold, italic, code and a link (https://example.com).\n\nquoted\n\n- one\n- two\n\n| a | b |\n\n| 1 | 2 |',
    );
    expect(stripMarkdown('snake_case_name and 2*3*4')).toBe('snake_case_name and 2*3*4');
  });

  it('straightens quotes, removes invisible characters but keeps emoji joiners', () => {
    const family = cp(0x1f468, 0x200d, 0x1f469, 0x200d, 0x1f467);
    const text = `“It’s ready”…${cp(0x200b)} 10${cp(0xa0)}EUR ${family}  \n\n\n\nend`;
    expect(countIssues(text)).toEqual({ smartQuotes: 4, invisible: 2 });
    expect(cleanText(text, { straightQuotes: true, removeInvisible: true, collapseBlankLines: true, trimLines: true })).toBe(
      `"It's ready"... 10 EUR ${family}\n\nend`,
    );
    expect(cleanText(text, { straightQuotes: false, removeInvisible: false, collapseBlankLines: false, trimLines: false })).toBe(text);
  });
});
