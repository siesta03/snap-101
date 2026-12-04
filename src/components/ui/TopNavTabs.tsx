import { BookOpen, Camera, Crop, Lightbulb, Users } from 'lucide-react';
import type { ComponentType } from 'react';
import { NAV_TABS } from '../../data';
import type { AppTabId } from '../../types/photography';

interface TopNavTabsProps {
  activeTab: AppTabId;
  onSelectTab: (tab: AppTabId) => void;
}

const TAB_ICONS: Record<AppTabId, ComponentType<{ className?: string }>> = {
  simulator: Camera,
  knowledge: BookOpen,
  framing: Crop,
  posing: Users,
  lighting: Lightbulb,
};

export function TopNavTabs({ activeTab, onSelectTab }: TopNavTabsProps) {
  return (
    <nav aria-label="Primary" className="min-w-0 max-w-full">
      <ul className="soft-bar-shadow flex flex-nowrap items-center gap-1 overflow-x-auto rounded-full border border-slate-700/70 bg-panel/90 p-1">
        {NAV_TABS.map((tab) => {
          const Icon = TAB_ICONS[tab.id];
          const isCurrent = tab.id === activeTab;

          return (
            <li key={tab.id} className="shrink-0">
              <a
                href={`#${tab.id}`}
                aria-current={isCurrent ? 'page' : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  onSelectTab(tab.id);
                }}
                className={`nav-tab-link inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 ${
                  isCurrent
                    ? 'bg-card text-sky-300 shadow-xs ring-1 ring-sky-400/30'
                    : 'text-ink-muted hover:bg-slate-800/75 hover:text-ink'
                }`}
              >
                <Icon
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 ${
                    isCurrent ? 'text-sky-300' : 'text-slate-400'
                  }`}
                />
                <span>{tab.label}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
