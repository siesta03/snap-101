import { create } from 'zustand';

export const SHOT_LIST_STORAGE_KEY = 'snap101:shot-list';

function readStoredShotList(): string[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(SHOT_LIST_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

function writeStoredShotList(ids: readonly string[]): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  try {
    window.localStorage.setItem(SHOT_LIST_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage restriction errors gracefully
  }
}

export interface PosingState {
  savedPoseIds: string[];
  toggleSavedPose: (poseId: string) => void;
  clearShotList: () => void;
}

export const usePosingStore = create<PosingState>((set) => ({
  savedPoseIds: readStoredShotList(),

  toggleSavedPose: (poseId) =>
    set((state) => {
      const exists = state.savedPoseIds.includes(poseId);
      const next = exists
        ? state.savedPoseIds.filter((id) => id !== poseId)
        : [...state.savedPoseIds, poseId];
      writeStoredShotList(next);
      return { savedPoseIds: next };
    }),

  clearShotList: () =>
    set(() => {
      writeStoredShotList([]);
      return { savedPoseIds: [] };
    }),
}));
