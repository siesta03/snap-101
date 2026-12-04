import { Aperture } from 'lucide-react';
import { lazy, Suspense, useEffect } from 'react';
import { SurfaceCard, TopNavTabs } from './components/ui';
import { NAV_TABS } from './data';
import { FramingView } from './features/framing/FramingView';
import { KnowledgeView } from './features/knowledge/KnowledgeView';
import { PosingView } from './features/posing/PosingView';
import { SimulatorView } from './features/simulator/SimulatorView';
import { useAppStore } from './store';
import type { AppTabId } from './types/photography';

const LightingView = lazy(() => import('./features/lighting/LightingView'));

const VALID_TABS = new Set<string>(NAV_TABS.map((tab) => tab.id));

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
    <div className="min-h-dvh bg-canvas text-ink">
      <a
        href="#main-content"
        className="visually-hidden fixed left-4 top-4 z-50 rounded-full bg-accent px-4 py-2 text-sm font-medium text-white shadow-md"
      >
        Skip to main content
      </a>

      <header className="z-40 border-b border-slate-200/80 bg-white/80 backdrop-blur-md md:sticky md:top-0">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <a
            href="#simulator"
            onClick={(event) => {
              event.preventDefault();
              handleSelectTab('simulator');
            }}
            className="inline-flex items-center gap-2.5 rounded-full py-1 pr-2 text-ink"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-accent text-white shadow-xs">
              <Aperture aria-hidden="true" className="h-5 w-5" />
            </span>
            <span className="flex flex-col">
              <span className="text-base font-semibold leading-tight tracking-tight">
                Snap 101
              </span>
              <span className="text-[11px] font-medium leading-tight text-ink-muted">
                Photography Sandbox
              </span>
            </span>
          </a>

          <TopNavTabs activeTab={activeTab} onSelectTab={handleSelectTab} />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div key={activeTab} className="view-enter">
          {activeTab === 'simulator' && <SimulatorView />}
          {activeTab === 'knowledge' && <KnowledgeView />}
          {activeTab === 'framing' && <FramingView />}
          {activeTab === 'posing' && <PosingView />}
          {activeTab === 'lighting' && (
            <Suspense
              fallback={
                <SurfaceCard
                  radius="hero"
                  className="flex min-h-[24rem] flex-col items-center justify-center gap-3 p-10 text-center"
                >
                  <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
                    Loading 3D Studio
                  </p>
                  <p className="text-sm text-ink-muted">
                    Initializing Three.js lighting rig and studio cyclorama…
                  </p>
                </SurfaceCard>
              }
            >
              <LightingView />
            </Suspense>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
