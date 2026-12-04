import { create } from 'zustand';
import type { SimulatorSceneId } from '../data';
import type {
  CameraSettings,
  FocusPlane,
  StabilizationMode,
} from '../types/photography';

export const MAX_SESSION_CAPTURES = 8;

export interface CapturedShot {
  id: string;
  shotNumber: number;
  capturedAt: string;
  dataUrl: string;
  sceneId: SimulatorSceneId;
  sceneName: string;
  settings: CameraSettings;
  equivalentFocalMm: number;
  stabilization: StabilizationMode;
  focusPlane: FocusPlane;
  focusZoneLabel: string;
  evFormatted: string;
  diagnosticSummary: string;
  diagnosticTone: 'balanced' | 'warning';
  coachingTip: string;
}

export interface CaptureState {
  shots: CapturedShot[];
  nextShotNumber: number;
  previewShotId: string | null;
  toastShotId: string | null;
  addShot: (
    shot: Omit<CapturedShot, 'id' | 'shotNumber' | 'capturedAt'>,
  ) => CapturedShot;
  openPreview: (shotId: string) => void;
  closePreview: () => void;
  dismissToast: () => void;
  removeShot: (shotId: string) => void;
  clearShots: () => void;
}

export const useCaptureStore = create<CaptureState>((set, get) => ({
  shots: [],
  nextShotNumber: 1,
  previewShotId: null,
  toastShotId: null,

  addShot: (payload) => {
    const num = get().nextShotNumber;
    const shot: CapturedShot = {
      ...payload,
      id: `shot-${num}-${Date.now()}`,
      shotNumber: num,
      capturedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    };

    set((state) => ({
      shots: [shot, ...state.shots].slice(0, MAX_SESSION_CAPTURES),
      nextShotNumber: state.nextShotNumber + 1,
      // Suppress toast if modal preview is already open
      toastShotId: state.previewShotId ? null : shot.id,
    }));

    return shot;
  },

  openPreview: (shotId) =>
    set({
      previewShotId: shotId,
      toastShotId: null,
    }),

  closePreview: () => set({ previewShotId: null }),

  dismissToast: () => set({ toastShotId: null }),

  removeShot: (shotId) =>
    set((state) => ({
      shots: state.shots.filter((shot) => shot.id !== shotId),
      previewShotId:
        state.previewShotId === shotId ? null : state.previewShotId,
      toastShotId: state.toastShotId === shotId ? null : state.toastShotId,
    })),

  clearShots: () =>
    set({
      shots: [],
      previewShotId: null,
      toastShotId: null,
    }),
}));
