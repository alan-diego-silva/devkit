import { useCallback, useEffect, useState } from 'react';
import { BRAND_NAME } from './brand';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { SearchModal } from './components/SearchModal';
import { HomeView } from './components/HomeView';
import { ToolShell } from './components/ToolShell';
import { UpdatePrompt } from './components/UpdatePrompt';
import { useTheme, useToolCollections } from './hooks/usePreferences';
import { useI18n } from './i18n';
import { type ActiveRoute, parseLegacyHash, parsePath, redirectPath, routeToPath } from './lib/routes';
import { CATEGORIES, getToolById } from './tools/registry';

const routeContext = {
  isTool: (id: string) => Boolean(getToolById(id)),
  isCategory: (id: string) => CATEGORIES.some((c) => c.id === id),
};

function readLocation(): ActiveRoute {
  const legacy = parseLegacyHash(window.location.hash);
  if (legacy) window.history.replaceState(null, '', legacy);
  const moved = redirectPath(window.location.pathname);
  if (moved) window.history.replaceState(null, '', moved + window.location.hash);
  return parsePath(window.location.pathname, routeContext);
}

export default function App() {
  const { t } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const { favorites, recent, toggleFavorite, recordRecent, clearRecent } = useToolCollections();

  const [route, setRoute] = useState<ActiveRoute>(readLocation);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const navigate = useCallback(
    (next: ActiveRoute) => {
      setRoute(next);
      const path = routeToPath(next);
      if (window.location.pathname !== path) {
        window.history.pushState(null, '', path);
      }
      document.getElementById('main')?.scrollTo(0, 0);
      if (next.type === 'tool') {
        recordRecent(next.toolId);
      }
    },
    [recordRecent],
  );

  useEffect(() => {
    const onPopState = () => {
      const next = readLocation();
      setRoute(next);
      if (next.type === 'tool') recordRecent(next.toolId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [recordRecent]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentTool = route.type === 'tool' ? getToolById(route.toolId) : undefined;

  const headerTitle =
    route.type === 'tool' && currentTool
      ? t.tools[currentTool.id]?.title ?? currentTool.id
      : route.type === 'category'
        ? t.categories[route.category].name
        : route.type === 'favorites'
          ? t.nav.favorites
          : route.type === 'recent'
            ? t.nav.recent
            : t.meta.appTagline;

  useEffect(() => {
    document.title =
      route.type === 'tool' && currentTool
        ? `${t.tools[currentTool.id]?.title ?? currentTool.id} · ${BRAND_NAME}`
        : t.meta.appTitle;
  }, [route, currentTool, t]);

  return (
    <div className="flex h-dvh overflow-hidden bg-[var(--paper)] text-[var(--ink)]">
      <Sidebar
        route={route}
        onNavigate={navigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        favoritesCount={favorites.length}
        recentCount={recent.length}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          title={headerTitle}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main id="main" className="flex-1 overflow-y-auto">
          {route.type === 'tool' && currentTool ? (
            <ToolShell
              key={currentTool.id}
              tool={currentTool}
              isFavorite={favorites.includes(currentTool.id)}
              onToggleFavorite={() => toggleFavorite(currentTool.id)}
              onBackHome={() => navigate({ type: 'home' })}
              onOpenTool={(toolId) => navigate({ type: 'tool', toolId })}
            />
          ) : (
            <HomeView
              mode={route.type === 'tool' ? 'home' : route.type}
              selectedCategory={route.type === 'category' ? route.category : undefined}
              favorites={favorites}
              recent={recent}
              onSelectTool={(toolId) => navigate({ type: 'tool', toolId })}
              onToggleFavorite={toggleFavorite}
              onSelectCategory={(category) =>
                navigate(category ? { type: 'category', category } : { type: 'home' })
              }
              onClearRecent={clearRecent}
            />
          )}
        </main>
      </div>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectTool={(toolId) => navigate({ type: 'tool', toolId })}
      />
      <UpdatePrompt />
    </div>
  );
}
