/** Run CSS or XPath selectors against pasted HTML, and suggest a Playwright locator for a match. */

export type SelectorMode = 'css' | 'xpath';

export interface SelectorMatch {
  html: string;
  text: string;
  locator: string;
}

const MAX_HTML = 300;

function cssEscape(value: string): string {
  return value.replace(/(["\\])/g, '\\$1');
}

const IMPLICIT_ROLE: Record<string, string> = {
  button: 'button',
  a: 'link',
  h1: 'heading',
  h2: 'heading',
  h3: 'heading',
  h4: 'heading',
  h5: 'heading',
  h6: 'heading',
  select: 'combobox',
  textarea: 'textbox',
  img: 'img',
  nav: 'navigation',
  table: 'table',
};

function roleOf(el: Element): string | null {
  const explicit = el.getAttribute('role');
  if (explicit) return explicit;
  const tag = el.tagName.toLowerCase();
  if (tag === 'a' && !el.hasAttribute('href')) return null;
  if (tag === 'input') {
    const type = (el.getAttribute('type') ?? 'text').toLowerCase();
    if (['button', 'submit', 'reset'].includes(type)) return 'button';
    if (type === 'checkbox') return 'checkbox';
    if (type === 'radio') return 'radio';
    if (['text', 'email', 'search', 'tel', 'url', 'password', 'number'].includes(type)) return 'textbox';
    return null;
  }
  return IMPLICIT_ROLE[tag] ?? null;
}

const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
const q = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

function accessibleName(el: Element, doc: Document): string {
  const aria = el.getAttribute('aria-label');
  if (aria) return clean(aria);
  const id = el.getAttribute('id');
  if (id) {
    const label = doc.querySelector(`label[for="${cssEscape(id)}"]`);
    if (label) return clean(label.textContent);
  }
  const wrapping = el.closest('label');
  if (wrapping && wrapping !== el) return clean(wrapping.textContent);
  if (el.tagName.toLowerCase() === 'img') return clean(el.getAttribute('alt'));
  if (el.tagName.toLowerCase() === 'input') return clean(el.getAttribute('value') ?? el.getAttribute('placeholder'));
  return clean(el.textContent);
}

/** Pick the most robust Playwright locator, in the order Playwright recommends. */
export function suggestLocator(el: Element, doc: Document): string {
  const testId = el.getAttribute('data-testid') ?? el.getAttribute('data-test-id') ?? el.getAttribute('data-test');
  if (testId) return `page.getByTestId(${q(testId)})`;

  const role = roleOf(el);
  const name = accessibleName(el, doc);
  if (role && name && name.length <= 60) return `page.getByRole(${q(role)}, { name: ${q(name)} })`;

  const tag = el.tagName.toLowerCase();
  if (['input', 'textarea', 'select'].includes(tag)) {
    if (name) return `page.getByLabel(${q(name)})`;
    const placeholder = el.getAttribute('placeholder');
    if (placeholder) return `page.getByPlaceholder(${q(placeholder)})`;
  }
  const alt = el.getAttribute('alt');
  if (alt) return `page.getByAltText(${q(alt)})`;

  const id = el.getAttribute('id');
  if (id && /^[A-Za-z][\w-]*$/.test(id)) return `page.locator('#${id}')`;

  const text = clean(el.textContent);
  if (text && text.length <= 40 && el.children.length === 0) return `page.getByText(${q(text)})`;

  return `page.locator(${q(cssPath(el))})`;
}

/** A short CSS path using ids and :nth-of-type where needed. */
export function cssPath(el: Element): string {
  const parts: string[] = [];
  let node: Element | null = el;
  while (node && node.tagName.toLowerCase() !== 'html' && node.tagName.toLowerCase() !== 'body') {
    const tag = node.tagName.toLowerCase();
    const id = node.getAttribute('id');
    if (id && /^[A-Za-z][\w-]*$/.test(id)) {
      parts.unshift(`#${id}`);
      break;
    }
    const parent: Element | null = node.parentElement;
    const siblings = parent ? [...parent.children].filter((c) => c.tagName === node!.tagName) : [];
    parts.unshift(siblings.length > 1 ? `${tag}:nth-of-type(${siblings.indexOf(node) + 1})` : tag);
    node = parent;
  }
  return parts.join(' > ');
}

export function runSelector(doc: Document, selector: string, mode: SelectorMode): Element[] {
  if (!selector.trim()) return [];
  if (mode === 'css') return [...doc.querySelectorAll(selector)];
  const result = doc.evaluate(selector, doc, null, 7 /* ORDERED_NODE_SNAPSHOT_TYPE */, null);
  const out: Element[] = [];
  for (let i = 0; i < result.snapshotLength; i++) {
    const n = result.snapshotItem(i);
    if (n && n.nodeType === 1) out.push(n as Element);
    else if (n?.parentElement) out.push(n.parentElement);
  }
  return [...new Set(out)];
}

export function describeMatches(doc: Document, elements: Element[]): SelectorMatch[] {
  return elements.map((el) => {
    const html = el.outerHTML;
    return {
      html: html.length > MAX_HTML ? `${html.slice(0, MAX_HTML)}…` : html,
      text: clean(el.textContent).slice(0, 120),
      locator: suggestLocator(el, doc),
    };
  });
}
