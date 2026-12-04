import { create } from 'zustand';
import {
  DEFAULT_SIMULATOR_SCENE_ID,
  getSimulatorScene,
  type LessonSimulatorPreset,
  type SimulatorSceneId,
} from '../data';
import {
  APERTURE_STOPS,
  BASELINE_CAMERA_SETTINGS,
  clamp,
  clampKelvin,
  DEFAULT_AMBIENT_EV,
  DEFAULT_AMBIENT_KELVIN,
  DEFAULT_SUBJECT_MOTION_SPEED,
  findBalancedSettingsForScene,
  FOCAL_LENGTH_STOPS_MM,
  getDefaultFocusPointForPlane,
  getWhiteBalancePreset,
  ISO_STOPS,
  SHUTTER_SPEED_SECONDS,
  snapToNearestLogStop,
  snapToNearestStop,
  stepDiscreteStop,
  WHITE_BALANCE_PRESETS,
  type WhiteBalancePresetId,
} from '../engine';
import type {
  CameraSettings,
  FocusPlane,
  FocusPoint,
  SensorFormat,
  ShootingMode,
  StabilizationMode,
} from '../types/photography';

export interface SceneEnvironmentUpdate {
  ambientEv?: number;
  ambientKelvin?: number;
  subjectMotionSpeed?: number;
}

export interface CameraState {
  activeSceneId: SimulatorSceneId;
  settings: CameraSettings;
  ambientEv: number;
  ambientKelvin: number;
  subjectMotionSpeed: number;
  stabilization: StabilizationMode;
  focusPlane: FocusPlane;
  focusPoint: FocusPoint;
  focusLockId: number;
  activeWhiteBalancePresetId: WhiteBalancePresetId | 'custom';
  selectScene: (sceneId: SimulatorSceneId) => void;
  applyPreset: (preset: LessonSimulatorPreset) => void;
  setAperture: (aperture: number) => void;
  stepAperture: (delta: number) => void;
  setShutterSpeed: (shutterSeconds: number) => void;
  stepShutterSpeed: (delta: number) => void;
  setIso: (iso: number) => void;
  stepIso: (delta: number) => void;
  setWhiteBalanceK: (kelvin: number) => void;
  setWhiteBalancePreset: (presetId: WhiteBalancePresetId) => void;
  setFocalLength: (focalLengthMm: number) => void;
  stepFocalLength: (delta: number) => void;
  setSensorFormat: (sensorFormat: SensorFormat) => void;
  setShootingMode: (mode: ShootingMode) => void;
  setStabilization: (mode: StabilizationMode) => void;
  setFocusPlane: (plane: FocusPlane) => void;
  setFocusAtPoint: (point: FocusPoint, plane: FocusPlane) => void;
  setSceneEnvironment: (env: SceneEnvironmentUpdate) => void;
  updateSettings: (partial: Partial<CameraSettings>) => void;
  resetToBalanced: () => void;
}

function resolveWhiteBalancePresetId(
  kelvin: number,
): WhiteBalancePresetId | 'custom' {
  const match = WHITE_BALANCE_PRESETS.find((preset) => preset.kelvin === kelvin);
  return match ? match.id : 'custom';
}

function sanitizePartialSettings(
  current: CameraSettings,
  partial: Partial<CameraSettings>,
): CameraSettings {
  return {
    aperture:
      partial.aperture !== undefined
        ? snapToNearestStop(partial.aperture, APERTURE_STOPS)
        : current.aperture,
    shutterSeconds:
      partial.shutterSeconds !== undefined
        ? snapToNearestLogStop(partial.shutterSeconds, SHUTTER_SPEED_SECONDS)
        : current.shutterSeconds,
    iso:
      partial.iso !== undefined
        ? snapToNearestLogStop(partial.iso, ISO_STOPS)
        : current.iso,
    whiteBalanceK:
      partial.whiteBalanceK !== undefined
        ? clampKelvin(partial.whiteBalanceK)
        : current.whiteBalanceK,
    focalLengthMm:
      partial.focalLengthMm !== undefined
        ? snapToNearestStop(partial.focalLengthMm, FOCAL_LENGTH_STOPS_MM)
        : current.focalLengthMm,
    sensorFormat: partial.sensorFormat ?? current.sensorFormat,
    mode: partial.mode ?? current.mode,
  };
}

const initialScene = getSimulatorScene(DEFAULT_SIMULATOR_SCENE_ID);

export const useCameraStore = create<CameraState>((set) => ({
  activeSceneId: DEFAULT_SIMULATOR_SCENE_ID,
  settings: { ...BASELINE_CAMERA_SETTINGS },
  ambientEv: DEFAULT_AMBIENT_EV,
  ambientKelvin: DEFAULT_AMBIENT_KELVIN,
  subjectMotionSpeed: DEFAULT_SUBJECT_MOTION_SPEED,
  stabilization: 'handheld',
  focusPlane: initialScene.defaultFocusPlane,
  focusPoint: getDefaultFocusPointForPlane(
    initialScene.defaultFocusPlane,
    initialScene.focusLayout,
  ),
  focusLockId: 0,
  activeWhiteBalancePresetId: resolveWhiteBalancePresetId(
    BASELINE_CAMERA_SETTINGS.whiteBalanceK,
  ),

  selectScene: (sceneId) =>
    set((state) => {
      const scene = getSimulatorScene(sceneId);
      const balanced = findBalancedSettingsForScene(
        scene.ambientEv,
        scene.ambientKelvin,
        { isNightSky: scene.isNightSky },
      );
      return {
        activeSceneId: scene.id,
        ambientEv: scene.ambientEv,
        ambientKelvin: scene.ambientKelvin,
        subjectMotionSpeed: scene.subjectMotionSpeed,
        settings: balanced,
        focusPlane: scene.defaultFocusPlane,
        focusPoint: getDefaultFocusPointForPlane(
          scene.defaultFocusPlane,
          scene.focusLayout,
        ),
        focusLockId: state.focusLockId + 1,
        activeWhiteBalancePresetId: resolveWhiteBalancePresetId(
          balanced.whiteBalanceK,
        ),
      };
    }),

  applyPreset: (preset) =>
    set((state) => {
      const scene = getSimulatorScene(preset.sceneId);
      const baseForScene = findBalancedSettingsForScene(
        scene.ambientEv,
        scene.ambientKelvin,
        { isNightSky: scene.isNightSky },
      );
      const nextSettings = sanitizePartialSettings(
        baseForScene,
        preset.settings,
      );
      const nextFocusPlane = preset.focusPlane ?? scene.defaultFocusPlane;
      const nextStabilization = preset.stabilization ?? 'handheld';
      return {
        activeSceneId: scene.id,
        ambientEv: scene.ambientEv,
        ambientKelvin: scene.ambientKelvin,
        subjectMotionSpeed: scene.subjectMotionSpeed,
        settings: nextSettings,
        stabilization: nextStabilization,
        focusPlane: nextFocusPlane,
        focusPoint: getDefaultFocusPointForPlane(
          nextFocusPlane,
          scene.focusLayout,
        ),
        focusLockId: state.focusLockId + 1,
        activeWhiteBalancePresetId: resolveWhiteBalancePresetId(
          nextSettings.whiteBalanceK,
        ),
      };
    }),

  setAperture: (aperture) =>
    set((state) => ({
      settings: {
        ...state.settings,
        aperture: snapToNearestStop(aperture, APERTURE_STOPS),
      },
    })),

  stepAperture: (delta) =>
    set((state) => ({
      settings: {
        ...state.settings,
        aperture: stepDiscreteStop(
          state.settings.aperture,
          delta,
          APERTURE_STOPS,
        ),
      },
    })),

  setShutterSpeed: (shutterSeconds) =>
    set((state) => ({
      settings: {
        ...state.settings,
        shutterSeconds: snapToNearestLogStop(
          shutterSeconds,
          SHUTTER_SPEED_SECONDS,
        ),
      },
    })),

  stepShutterSpeed: (delta) =>
    set((state) => ({
      settings: {
        ...state.settings,
        shutterSeconds: stepDiscreteStop(
          state.settings.shutterSeconds,
          delta,
          SHUTTER_SPEED_SECONDS,
          true,
        ),
      },
    })),

  setIso: (iso) =>
    set((state) => ({
      settings: {
        ...state.settings,
        iso: snapToNearestLogStop(iso, ISO_STOPS),
      },
    })),

  stepIso: (delta) =>
    set((state) => ({
      settings: {
        ...state.settings,
        iso: stepDiscreteStop(state.settings.iso, delta, ISO_STOPS, true),
      },
    })),

  setWhiteBalanceK: (kelvin) =>
    set((state) => {
      const clampedK = clampKelvin(kelvin);
      return {
        settings: {
          ...state.settings,
          whiteBalanceK: clampedK,
        },
        activeWhiteBalancePresetId: resolveWhiteBalancePresetId(clampedK),
      };
    }),

  setWhiteBalancePreset: (presetId) =>
    set((state) => {
      const preset = getWhiteBalancePreset(presetId);
      return {
        settings: {
          ...state.settings,
          whiteBalanceK: preset.kelvin,
        },
        activeWhiteBalancePresetId: preset.id,
      };
    }),

  setFocalLength: (focalLengthMm) =>
    set((state) => ({
      settings: {
        ...state.settings,
        focalLengthMm: snapToNearestStop(focalLengthMm, FOCAL_LENGTH_STOPS_MM),
      },
    })),

  stepFocalLength: (delta) =>
    set((state) => ({
      settings: {
        ...state.settings,
        focalLengthMm: stepDiscreteStop(
          state.settings.focalLengthMm,
          delta,
          FOCAL_LENGTH_STOPS_MM,
        ),
      },
    })),

  setSensorFormat: (sensorFormat) =>
    set((state) => ({
      settings: {
        ...state.settings,
        sensorFormat,
      },
    })),

  setShootingMode: (mode) =>
    set((state) => ({
      settings: {
        ...state.settings,
        mode,
      },
    })),

  setStabilization: (stabilization) => set({ stabilization }),

  setFocusPlane: (plane) =>
    set((state) => {
      const scene = getSimulatorScene(state.activeSceneId);
      return {
        focusPlane: plane,
        focusPoint: getDefaultFocusPointForPlane(plane, scene.focusLayout),
        focusLockId: state.focusLockId + 1,
      };
    }),

  setFocusAtPoint: (point, plane) =>
    set((state) => ({
      focusPlane: plane,
      focusPoint: {
        x: clamp(point.x, 0.05, 0.95),
        y: clamp(point.y, 0.05, 0.95),
      },
      focusLockId: state.focusLockId + 1,
    })),

  setSceneEnvironment: (env) =>
    set((state) => ({
      ambientEv: env.ambientEv ?? state.ambientEv,
      ambientKelvin:
        env.ambientKelvin !== undefined
          ? clampKelvin(env.ambientKelvin)
          : state.ambientKelvin,
      subjectMotionSpeed:
        env.subjectMotionSpeed !== undefined
          ? clamp(env.subjectMotionSpeed, 0, 10)
          : state.subjectMotionSpeed,
    })),

  updateSettings: (partial) =>
    set((state) => {
      const nextSettings = sanitizePartialSettings(state.settings, partial);
      return {
        settings: nextSettings,
        activeWhiteBalancePresetId: resolveWhiteBalancePresetId(
          nextSettings.whiteBalanceK,
        ),
      };
    }),

  resetToBalanced: () =>
    set((state) => {
      const scene = getSimulatorScene(state.activeSceneId);
      const balanced = findBalancedSettingsForScene(
        state.ambientEv,
        state.ambientKelvin,
        { isNightSky: scene.isNightSky },
      );
      return {
        settings: balanced,
        focusPlane: scene.defaultFocusPlane,
        focusPoint: getDefaultFocusPointForPlane(
          scene.defaultFocusPlane,
          scene.focusLayout,
        ),
        focusLockId: state.focusLockId + 1,
        activeWhiteBalancePresetId: resolveWhiteBalancePresetId(
          balanced.whiteBalanceK,
        ),
      };
    }),
}));
