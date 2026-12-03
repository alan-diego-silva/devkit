# DevKit

Developer and QA tools that run entirely in your browser. Format, decode, diff, validate and generate test data without pasting tokens or customer data into someone else's server. No sign-up, nothing uploaded.

## Tools

| Category | Tools |
| --- | --- |
| Developer | JSON formatter, JWT decoder, regex tester, regex from examples, Base64/URL/HTML codec, cron parser, timestamp converter, cURL to code, JSON to TypeScript/Zod, URL parser, HTTP status codes |
| AI | Prompt builder, prompt library, token and cost calculator, AI output cleaner, AI JSON repair and validator |
| QA & Testing | Fake data generator, JSON Schema validator/generator, edge-case test data, HAR viewer, JUnit XML viewer, Gherkin formatter/linter, CSS/XPath selector tester with Playwright locators |
| Data | CSV ↔ JSON, YAML ↔ JSON, XML ↔ JSON, SQL formatter, JSON compare, number base converter, diff checker |
| Text | Word counter, case converter, line cleaner, Markdown preview |
| Security | Password generator, hash generator, UUID/ULID/NanoID, AES-256-GCM |
| Files | File inspector (magic bytes, hex dump) |

Every tool can copy a **share link** that carries its current input in the URL fragment (`#s=…`). Browsers never send the fragment to a server. Each tool also keeps a **history** of your last 20 inputs in this browser only. Passphrases are never included in either.

Available in English, French, German, Spanish and Portuguese.

## Run locally

Requires Node.js 22+.

```bash
npm ci
npm run dev        # dev server
npm run test       # unit tests (Vitest)
npm run build      # typecheck, build, prerender one HTML page per tool into dist/
npm run e2e        # Playwright smoke tests against the production build
```

Every tool has its own URL (`/tools/<id>/`) with its own title, description and canonical link, plus a generated `sitemap.xml`.

## Adding a tool

1. Put the logic in a pure function under `src/lib/` and test it in `src/lib/__tests__/`.
2. Add the component under `src/tools/<category>/`.
3. Register it in `src/tools/registry.ts` and add its title and description to every file in `src/i18n/locales/`.
4. Wrap labels in `tr('English text')` (or `trn(one, other, count)` for counts) and add a row to `src/i18n/ui-strings*.ts`. Labels defined in `src/lib` are marked with `msg()`. A test fails if a translation is missing.
5. Use `useToolState('key', initial)` instead of `useState` for inputs that belong in share links and history. Keep secrets on `useState`.

## Deploy

Vercel picks up `vercel.json`: static output in `dist/`, SPA fallback, long-lived caching for hashed assets.

## Credits

Forked from [paipiange/jellykit-i18n](https://github.com/paipiange/jellykit-i18n) (MIT) and inspired by [jellykit.site](https://jellykit.site/). This project is not affiliated with either.

## License

[MIT](./LICENSE)
