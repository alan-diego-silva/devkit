import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { zhCN } from './locales/zh-CN';
import { en } from './locales/en';
import type { LocaleCode, LocaleMessages } from './types';

export const LOCALES: Record<LocaleCode, LocaleMessages> = {
  en,
  'zh-CN': zhCN,
};

export const SUPPORTED_LOCALES: LocaleCode[] = ['en', 'zh-CN'];

const STORAGE_KEY = 'devkit-locale';

function detectInitialLocale(): LocaleCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as LocaleCode | null;
    if (saved && saved in LOCALES) return saved;
  } catch {
    // Ignore storage access failures in private/restricted modes.
  }
  if (typeof navigator !== 'undefined') {
    const lang = navigator.language.toLowerCase();
    if (lang.startsWith('zh')) return 'zh-CN';
  }
  return 'en';
}

interface I18nContextValue {
  locale: LocaleCode;
  t: LocaleMessages;
  setLocale: (next: LocaleCode) => void;
  toggleLocale: () => void;
  /** Convenience helper for inline tool micro-labels (ZH for zh-CN, EN fallback for other locales) */
  pick: (zhText: string, enText: string) => string;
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

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const idx = SUPPORTED_LOCALES.indexOf(prev);
      const next = SUPPORTED_LOCALES[(idx + 1) % SUPPORTED_LOCALES.length];
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage failures.
      }
      return next;
    });
  }, []);

  const t = LOCALES[locale];

  useEffect(() => {
    document.documentElement.lang = t.meta.htmlLang;
    document.documentElement.dir = t.meta.dir;
  }, [t.meta.htmlLang, t.meta.dir]);

  const pick = useCallback(
    (zhText: string, enText: string) => (locale === 'zh-CN' ? zhText : enText),
    [locale],
  );

  const value = useMemo(
    () => ({ locale, t, setLocale, toggleLocale, pick }),
    [locale, t, setLocale, toggleLocale, pick],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

export type { LocaleCode, LocaleMessages };
