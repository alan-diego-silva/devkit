import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en } from './locales/en';
import type { TranslatedLocale } from './ui-strings';
import type { LocaleCode, LocaleMessages } from './types';

/**
 * English ships in the main bundle. Other languages, and the dictionary of in-tool labels, load
 * on demand so English visitors download none of them and others download one language file.
 */
export const EN = en;

export const SUPPORTED_LOCALES: LocaleCode[] = ['en', 'fr', 'de', 'es', 'pt'];

/** Names for the language menu, so it works before any language file is loaded. */
export const LANGUAGE_NAMES: Record<LocaleCode, { label: string; short: string }> = {
  en: { label: 'English', short: 'EN' },
  fr: { label: 'Français', short: 'FR' },
  de: { label: 'Deutsch', short: 'DE' },
  es: { label: 'Español', short: 'ES' },
  pt: { label: 'Português', short: 'PT' },
};

const LOADERS: Record<TranslatedLocale, () => Promise<LocaleMessages>> = {
  fr: () => import('./locales/fr').then((m) => m.fr),
  de: () => import('./locales/de').then((m) => m.de),
  es: () => import('./locales/es').then((m) => m.es),
  pt: () => import('./locales/pt').then((m) => m.pt),
};

const loaded = new Map<LocaleCode, LocaleMessages>([['en', en]]);
let uiStrings: Record<string, Record<TranslatedLocale, string>> | null = null;

const isLocale = (v: unknown): v is LocaleCode => typeof v === 'string' && (SUPPORTED_LOCALES as string[]).includes(v);

/** Load a language (and, for non-English, the label dictionary). Safe to call repeatedly. */
export async function loadLocale(code: LocaleCode): Promise<LocaleMessages> {
  const cached = loaded.get(code);
  if (cached && (code === 'en' || uiStrings)) return cached;
  if (code === 'en') return en;
  const [messages, dict] = await Promise.all([LOADERS[code](), uiStrings ?? import('./ui-strings').then((m) => m.UI_STRINGS)]);
  uiStrings = dict;
  loaded.set(code, messages);
  return messages;
}

const STORAGE_KEY = 'devkit-locale';

export function detectInitialLocale(): LocaleCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Ignore storage access failures in private/restricted modes.
  }
  if (typeof navigator !== 'undefined') {
    const lang = navigator.language.toLowerCase().slice(0, 2);
    if (isLocale(lang)) return lang;
  }
  return 'en';
}

export type TrVars = Record<string, string | number>;

export { msg } from './msg';

/** Translate an in-tool label. Falls back to the English key when no translation exists or is loaded. */
export function translate(locale: LocaleCode, text: string, vars?: TrVars): string {
  const translated = locale === 'en' ? text : (uiStrings?.[text]?.[locale] ?? text);
  if (!vars) return translated;
  return translated.replace(/\{(\w+)\}/g, (m, key: string) => (key in vars ? String(vars[key]) : m));
}

interface I18nContextValue {
  locale: LocaleCode;
  t: LocaleMessages;
  setLocale: (next: LocaleCode) => void;
  /** Translate an in-tool label given in English, with optional `{name}` placeholders. */
  tr: (text: string, vars?: TrVars) => string;
  /** Singular or plural label for `count` (also available as {count}), following the locale's plural rules. */
  trn: (one: string, other: string, count: number, vars?: TrVars) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

/** `initialLocale` should already be loaded (see main.tsx) so the first paint is in the right language. */
export function I18nProvider({ children, initialLocale = 'en' }: { children: ReactNode; initialLocale?: LocaleCode }) {
  const [locale, setLocaleState] = useState<LocaleCode>(() => (loaded.has(initialLocale) ? initialLocale : 'en'));

  const setLocale = useCallback((next: LocaleCode) => {
    if (!isLocale(next)) return;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures.
    }
    loadLocale(next)
      .then(() => setLocaleState(next))
      .catch(() => {
        // Offline and not cached yet: stay on the current language.
      });
  }, []);

  const t = loaded.get(locale) ?? en;

  useEffect(() => {
    document.documentElement.lang = t.meta.htmlLang;
    document.documentElement.dir = t.meta.dir;
  }, [t.meta.htmlLang, t.meta.dir]);

  const tr = useCallback((text: string, vars?: TrVars) => translate(locale, text, vars), [locale]);
  const trn = useCallback(
    (one: string, other: string, count: number, vars?: TrVars) => {
      const form = new Intl.PluralRules(locale).select(count) === 'one' ? one : other;
      return translate(locale, form, { count, ...vars });
    },
    [locale],
  );

  const value = useMemo(() => ({ locale, t, setLocale, tr, trn }), [locale, t, setLocale, tr, trn]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

export type { LocaleCode, LocaleMessages };
