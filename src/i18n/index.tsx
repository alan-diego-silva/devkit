import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en } from './locales/en';
import { fr } from './locales/fr';
import { de } from './locales/de';
import { es } from './locales/es';
import { pt } from './locales/pt';
import { UI_STRINGS } from './ui-strings';
import type { LocaleCode, LocaleMessages } from './types';

export const LOCALES: Record<LocaleCode, LocaleMessages> = { en, fr, de, es, pt };

export const SUPPORTED_LOCALES: LocaleCode[] = ['en', 'fr', 'de', 'es', 'pt'];

const STORAGE_KEY = 'devkit-locale';

function detectInitialLocale(): LocaleCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as LocaleCode | null;
    if (saved && saved in LOCALES) return saved;
  } catch {
    // Ignore storage access failures in private/restricted modes.
  }
  if (typeof navigator !== 'undefined') {
    const lang = navigator.language.toLowerCase().slice(0, 2);
    if (lang in LOCALES) return lang as LocaleCode;
  }
  return 'en';
}

export type TrVars = Record<string, string | number>;

export { msg } from './msg';

/** Translate an in-tool label. Falls back to the English key when no translation exists. */
export function translate(locale: LocaleCode, text: string, vars?: TrVars): string {
  const translated = locale === 'en' ? text : (UI_STRINGS[text]?.[locale] ?? text);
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

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>(detectInitialLocale);

  const setLocale = useCallback((next: LocaleCode) => {
    if (!(next in LOCALES)) return;
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures.
    }
  }, []);

  const t = LOCALES[locale];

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
