import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Github, Languages, Menu, Moon, Search, Sun } from 'lucide-react';
import { LOCALES, SUPPORTED_LOCALES, useI18n } from '../i18n';
import type { ThemeMode } from '../hooks/usePreferences';

const GITHUB_REPO_URL = 'https://github.com/paipiange/jellykit-i18n';

interface HeaderProps {
  title: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onOpenMobileMenu: () => void;
}

export function Header({
  title,
  theme,
  onToggleTheme,
  onOpenSearch,
  onOpenMobileMenu,
}: HeaderProps) {
  const { locale, t, setLocale } = useI18n();
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!langMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [langMenuOpen]);

  return (
    <header className="flex h-[var(--header-height)] shrink-0 items-center gap-2.5 border-b-2 border-[var(--ink)] bg-[var(--paper-2)] px-4">
      <button
        type="button"
        onClick={onOpenMobileMenu}
        aria-label={t.nav.openMenu}
        className="flex size-9 items-center justify-center rounded-md border-2 border-[var(--ink)] bg-[var(--surface)] shadow-[var(--sh-sm)] md:hidden"
      >
        <Menu className="size-4" />
      </button>

      <div className="min-w-0 flex-1">
        <span className="block truncate text-sm font-black tracking-tight">{title}</span>
      </div>

      <button
        type="button"
        onClick={onOpenSearch}
        className="flex h-9 w-36 items-center gap-2 rounded-md border-2 border-[var(--ink)] bg-[var(--field)] px-3 text-xs font-medium text-[var(--ink-3)] shadow-[var(--sh-sm)] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 sm:w-60 lg:w-76"
      >
        <Search className="size-3.5 shrink-0 text-[var(--ink)]" />
        <span className="truncate">{t.nav.searchPlaceholder}</span>
        <kbd className="ms-auto hidden rounded border border-[var(--ink)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--ink)] sm:inline-block">
          {t.nav.searchShortcut}
        </kbd>
      </button>

      <div ref={langMenuRef} className="relative">
        <button
          type="button"
          onClick={() => setLangMenuOpen((open) => !open)}
          aria-label={t.nav.switchLanguage}
          aria-haspopup="menu"
          aria-expanded={langMenuOpen}
          title={t.nav.switchLanguage}
          className="jk-btn h-9 gap-1.5 px-2.5 text-xs"
        >
          <Languages className="size-4 shrink-0" />
          <span className="hidden sm:inline">{t.meta.label}</span>
          <span className="sm:hidden">{t.meta.shortLabel}</span>
          <ChevronDown className="size-3.5 shrink-0 opacity-75" />
        </button>

        {langMenuOpen && (
          <div
            role="menu"
            aria-label={t.nav.switchLanguage}
            className="jk-card absolute end-0 z-50 mt-2 w-48 overflow-hidden p-1.5"
          >
            {SUPPORTED_LOCALES.map((code) => {
              const item = LOCALES[code];
              const active = code === locale;
              return (
                <button
                  key={code}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    setLocale(code);
                    setLangMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-md border-2 px-2.5 py-1.5 text-start text-xs font-bold transition-colors ${
                    active
                      ? 'border-[var(--ink)] bg-[var(--yellow)] text-[#111111]'
                      : 'border-transparent text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--hover)]'
                  }`}
                >
                  <span>{item.meta.label}</span>
                  <span className="flex items-center gap-1 font-mono text-[10px] opacity-75">
                    <span>{code.toUpperCase()}</span>
                    {active && <Check className="size-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <a
        href={GITHUB_REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t.nav.githubRepo}
        title={t.nav.githubRepo}
        className="jk-btn size-9 p-0"
      >
        <Github className="size-4" />
      </a>

      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={t.nav.toggleTheme}
        title={t.nav.toggleTheme}
        className="jk-btn size-9 p-0"
      >
        {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </button>
    </header>
  );
}
