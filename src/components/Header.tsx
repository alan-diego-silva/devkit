import { Github, Languages, Menu, Moon, Search, Sun } from 'lucide-react';
import { useI18n } from '../i18n';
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
  const { t, toggleLocale } = useI18n();

  return (
    <header className="flex h-[var(--header-height)] shrink-0 items-center gap-3 border-b-2 border-[var(--ink)] bg-[var(--paper-2)] px-4">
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
        className="flex h-9 w-44 items-center gap-2 rounded-md border-2 border-[var(--ink)] bg-[var(--field)] px-3 text-xs font-medium text-[var(--ink-3)] shadow-[var(--sh-sm)] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 sm:w-64 lg:w-80"
      >
        <Search className="size-3.5 shrink-0 text-[var(--ink)]" />
        <span className="truncate">{t.nav.searchPlaceholder}</span>
        <kbd className="ml-auto hidden rounded border border-[var(--ink)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--ink)] sm:inline-block">
          {t.nav.searchShortcut}
        </kbd>
      </button>

      <button
        type="button"
        onClick={toggleLocale}
        aria-label={t.nav.switchLanguage}
        title={t.nav.switchLanguage}
        className="jk-btn h-9 px-3 text-xs"
      >
        <Languages className="size-4" />
        <span>{t.meta.code === 'zh-CN' ? '中文 / EN' : 'EN / 中文'}</span>
      </button>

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
