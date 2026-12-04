import { lazy, Suspense, useEffect } from 'react';
import { SurfaceCard, TopNavTabs } from './components/ui';
import { NAV_TABS } from './data';
import { SimulatorView } from './features/simulator/SimulatorView';
import { useAppStore } from './store';
import type { AppTabId } from './types/photography';

const KnowledgeView = lazy(() =>
  import('./features/knowledge/KnowledgeView').then((mod) => ({
    default: mod.KnowledgeView,
  })),
);
const FramingView = lazy(() =>
  import('./features/framing/FramingView').then((mod) => ({
    default: mod.FramingView,
  })),
);
const PosingView = lazy(() =>
  import('./features/posing/PosingView').then((mod) => ({
    default: mod.PosingView,
  })),
);
const LightingView = lazy(() => import('./features/lighting/LightingView'));

const VALID_TABS = new Set<string>(NAV_TABS.map((tab) => tab.id));

const LOGO_URL = `${import.meta.env.BASE_URL}images/snap101-logo.png`;
const COPYRIGHT_YEAR = new Date().getFullYear();

function TabLoadingFallback({
  eyebrow,
  message,
}: {
  eyebrow: string;
  message: string;
}) {
  return (
    <SurfaceCard
      radius="hero"
      className="flex min-h-[24rem] flex-col items-center justify-center gap-3 p-10 text-center"
    >
      <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
        {eyebrow}
      </p>
      <p className="text-sm text-ink-muted">{message}</p>
    </SurfaceCard>
  );
}

function readTabFromHash(): AppTabId | null {
  const hash = window.location.hash.replace(/^#/, '');
  return VALID_TABS.has(hash) ? (hash as AppTabId) : null;
}

export function App() {
  const activeTab = useAppStore((state) => state.activeTab);
  const setActiveTab = useAppStore((state) => state.setActiveTab);

  useEffect(() => {
    const initialTab = readTabFromHash();
    if (initialTab) {
      setActiveTab(initialTab);
    }

    const handleHashChange = () => {
      const nextTab = readTabFromHash();
      if (nextTab) {
        setActiveTab(nextTab);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [setActiveTab]);

  useEffect(() => {
    const activeDefinition = NAV_TABS.find((tab) => tab.id === activeTab);
    if (activeDefinition) {
      document.title = activeDefinition.pageTitle;
    }
    if (window.location.hash !== `#${activeTab}`) {
      window.history.replaceState(null, '', `#${activeTab}`);
    }
  }, [activeTab]);

  const handleSelectTab = (tab: AppTabId) => {
    setActiveTab(tab);
  };

  return (
    <div className="flex min-h-dvh flex-col text-ink">
      <a
        href="#main-content"
        className="visually-hidden fixed left-4 top-4 z-50 rounded-full bg-accent px-4 py-2 text-sm font-medium text-white shadow-md"
      >
        Skip to main content
      </a>

      <header className="soft-chrome-bar z-40 border-b border-slate-700/60 md:sticky md:top-0">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <a
            href="#simulator"
            onClick={(event) => {
              event.preventDefault();
              handleSelectTab('simulator');
            }}
            className="group inline-flex items-center gap-3 rounded-2xl py-0.5 pr-2 text-ink transition-opacity hover:opacity-95"
          >
            <span className="flex items-center justify-center rounded-2xl bg-sky-100/10 p-1.5 ring-1 ring-sky-300/20">
              <img
                src={LOGO_URL}
                alt=""
                width={40}
                height={36}
                data-testid="brand-logo"
                className="logo-mark-shadow h-9 w-auto shrink-0 object-contain transition-transform duration-200 group-hover:scale-[1.04] sm:h-10"
              />
            </span>
            <span className="flex flex-col">
              <span className="text-base font-bold leading-snug tracking-tight text-ink sm:text-[1.0625rem]">
                Snap 101
              </span>
              <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-medium leading-snug text-ink-muted">
                <span>Photography Sandbox</span>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-sky-200 ring-1 ring-sky-400/25">
                  by Lazy Sleep
                </span>
              </span>
            </span>
          </a>

          <TopNavTabs activeTab={activeTab} onSelectTab={handleSelectTab} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div key={activeTab} className="view-enter">
          {activeTab === 'simulator' && <SimulatorView />}
          {activeTab === 'knowledge' && (
            <Suspense
              fallback={
                <TabLoadingFallback
                  eyebrow="Loading Knowledge Hub"
                  message="Preparing interactive optical lessons and motion widgets…"
                />
              }
            >
              <KnowledgeView />
            </Suspense>
          )}
          {activeTab === 'framing' && (
            <Suspense
              fallback={
                <TabLoadingFallback
                  eyebrow="Loading Framing Sandbox"
                  message="Preparing composition guides and local framing viewfinder…"
                />
              }
            >
              <FramingView />
            </Suspense>
          )}
          {activeTab === 'posing' && (
            <Suspense
              fallback={
                <TabLoadingFallback
                  eyebrow="Loading Posing Assistant"
                  message="Preparing Studio & Outdoor director reference guides…"
                />
              }
            >
              <PosingView />
            </Suspense>
          )}
          {activeTab === 'lighting' && (
            <Suspense
              fallback={
                <TabLoadingFallback
                  eyebrow="Loading 3D Studio"
                  message="Initializing Three.js lighting rig and studio cyclorama…"
                />
              }
            >
              <LightingView />
            </Suspense>
          )}
        </div>
      </main>

      <footer className="soft-chrome-bar mt-10 border-t border-slate-700/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-ink-muted sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center rounded-xl bg-sky-100/10 p-1 ring-1 ring-sky-300/20">
              <img
                src={LOGO_URL}
                alt=""
                width={26}
                height={24}
                className="logo-mark-shadow h-5 w-auto shrink-0 object-contain"
              />
            </span>
            <span className="font-semibold text-ink">Snap 101</span>
            <span aria-hidden="true" className="text-slate-500">
              ·
            </span>
            <span>Interactive Photography Sandbox</span>
          </div>
          <p className="text-xs font-medium text-ink-muted">
            © {COPYRIGHT_YEAR} Lazy Sleep. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
