import { create } from 'zustand';

export const COMPLETED_LESSONS_STORAGE_KEY = 'snap101:completed-lessons';

function readStoredCompletedLessons(): string[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(COMPLETED_LESSONS_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

function writeStoredCompletedLessons(lessonIds: readonly string[]): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  try {
    window.localStorage.setItem(
      COMPLETED_LESSONS_STORAGE_KEY,
      JSON.stringify(lessonIds),
    );
  } catch {
    // Ignore storage quota or private-mode restrictions gracefully
  }
}

export interface KnowledgeState {
  completedLessonIds: string[];
  toggleLessonComplete: (lessonId: string) => void;
  markLessonComplete: (lessonId: string) => void;
  resetProgress: () => void;
}

export const useKnowledgeStore = create<KnowledgeState>((set) => ({
  completedLessonIds: readStoredCompletedLessons(),

  toggleLessonComplete: (lessonId) =>
    set((state) => {
      const exists = state.completedLessonIds.includes(lessonId);
      const next = exists
        ? state.completedLessonIds.filter((id) => id !== lessonId)
        : [...state.completedLessonIds, lessonId];
      writeStoredCompletedLessons(next);
      return { completedLessonIds: next };
    }),

  markLessonComplete: (lessonId) =>
    set((state) => {
      if (state.completedLessonIds.includes(lessonId)) {
        return state;
      }
      const next = [...state.completedLessonIds, lessonId];
      writeStoredCompletedLessons(next);
      return { completedLessonIds: next };
    }),

  resetProgress: () =>
    set(() => {
      writeStoredCompletedLessons([]);
      return { completedLessonIds: [] };
    }),
}));
