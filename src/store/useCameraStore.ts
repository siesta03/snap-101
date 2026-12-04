import { create } from 'zustand';
import { BASELINE_CAMERA_SETTINGS } from '../engine';
import type { CameraSettings } from '../types/photography';

interface CameraState {
  settings: CameraSettings;
  updateSettings: (partial: Partial<CameraSettings>) => void;
  resetToBaseline: () => void;
}

export const useCameraStore = create<CameraState>((set) => ({
  settings: { ...BASELINE_CAMERA_SETTINGS },
  updateSettings: (partial) =>
    set((state) => ({
      settings: { ...state.settings, ...partial },
    })),
  resetToBaseline: () =>
    set({
      settings: { ...BASELINE_CAMERA_SETTINGS },
    }),
}));
