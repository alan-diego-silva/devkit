/**
 * Post-build step: writes one static HTML file per tool and category so each page has its own
 * title, description and canonical URL for search engines and link previews. The SPA still boots
 * from the same bundle and replaces the placeholder content inside #root.
 *
 * Run with: vite-node scripts/prerender.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { BRAND_NAME, SITE_URL } from '../src/brand';
import { en } from '../src/i18n/locales/en';
import { CATEGORIES, TOOLS } from '../src/tools/registry';

const DIST = path.resolve('dist');
const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

interface Page {
  route: string;
  title: string;
  description: string;
  heading: string;
  body: string;
  index: boolean;
}

function render(page: Page): string {
  const url = SITE_URL + page.route;
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const meta = [
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${BRAND_NAME}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta name="twitter:card" content="summary" />`,
    page.index ? '' : `<meta name="robots" content="noindex" />`,
  ]
    .filter(Boolean)
    .join('\n    ');

  return template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, `<meta name="description" content="${description}" />\n    ${meta}`)
    .replace(
      '<div id="root"></div>',
      `<div id="root"><main style="max-width:720px;margin:48px auto;padding:0 16px;font-family:system-ui,sans-serif"><h1>${escapeHtml(page.heading)}</h1><p>${escapeHtml(page.body)}</p></main></div>`,
    );
}

function write(page: Page) {
  const file = path.join(DIST, page.route, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, render(page));
}

const pages: Page[] = [
  {
    route: '/',
    title: en.meta.appTitle,
    description: en.meta.appDescription,
    heading: en.home.heroTitle,
    body: en.meta.appDescription,
    index: true,
  },
  ...TOOLS.map((tool) => {
    const text = en.tools[tool.id];
    if (!text) throw new Error(`Missing English text for tool "${tool.id}"`);
    return {
      route: `/tools/${tool.id}/`,
      title: `${text.title} · ${BRAND_NAME}`,
      description: text.description,
      heading: text.title,
      body: text.description,
      index: true,
    };
  }),
  ...CATEGORIES.map((cat) => {
    const text = en.categories[cat.id];
    return {
      route: `/category/${cat.id}/`,
      title: `${text.name} tools · ${BRAND_NAME}`,
      description: text.description,
      heading: `${text.name} tools`,
      body: text.description,
      index: true,
    };
  }),
  ...(['favorites', 'recent'] as const).map((id) => ({
    route: `/${id}/`,
    title: `${en.nav[id]} · ${BRAND_NAME}`,
    description: en.meta.appDescription,
    heading: en.nav[id],
    body: en.meta.appDescription,
    index: false,
  })),
];

for (const page of pages) write(page);

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .filter((p) => p.index)
  .map((p) => `  <url><loc>${SITE_URL}${p.route}</loc></url>`)
  .join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

console.log(`prerendered ${pages.length} pages`);
