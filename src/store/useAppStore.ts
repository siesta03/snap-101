import { create } from 'zustand';
import type { AppTabId } from '../types/photography';

interface AppState {
  activeTab: AppTabId;
  setActiveTab: (tab: AppTabId) => void;
}

export const useAppStore = create<AppState>((set) => ({
  activeTab: 'simulator',
  setActiveTab: (tab) => set({ activeTab: tab }),
}));
