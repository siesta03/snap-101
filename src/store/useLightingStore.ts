import { create } from 'zustand';
import { getLightingPreset, type LightingPresetId } from '../data';
import {
  clamp,
  clampKelvin,
  isHighKeySilhouetteSetup,
  normalizeAngleDeg,
  sanitizeHexColor,
  STUDIO_MAX_BACKDROP_BRIGHTNESS,
  STUDIO_MAX_DISTANCE_M,
  STUDIO_MAX_ELEVATION_DEG,
  STUDIO_MAX_POWER_STOPS,
  STUDIO_MIN_BACKDROP_BRIGHTNESS,
  STUDIO_MIN_DISTANCE_M,
  STUDIO_MIN_ELEVATION_DEG,
  STUDIO_MIN_POWER_STOPS,
} from '../engine';
import type {
  StudioBackdropSettings,
  StudioLight,
  StudioSubjectId,
} from '../types/photography';

function cloneLights(lights: readonly StudioLight[]): StudioLight[] {
  return lights.map((light) => ({ ...light }));
}

function clonePreset(presetId: LightingPresetId): {
  lights: StudioLight[];
  backdrop: StudioBackdropSettings;
} {
  const preset = getLightingPreset(presetId);
  return {
    lights: cloneLights(preset.lights),
    backdrop: { ...preset.backdrop },
  };
}

interface SilhouetteSnapshot {
  lights: StudioLight[];
  backdrop: StudioBackdropSettings;
  activePresetId: LightingPresetId | 'custom';
}

export interface LightingState {
  lights: StudioLight[];
  selectedLightId: string;
  activePresetId: LightingPresetId | 'custom';
  subjectId: StudioSubjectId;
  backdrop: StudioBackdropSettings;
  preSilhouetteSnapshot: SilhouetteSnapshot | null;
  selectLight: (lightId: string) => void;
  toggleLight: (lightId: string) => void;
  updateLight: (
    lightId: string,
    partial: Partial<Omit<StudioLight, 'id' | 'role' | 'name'>>,
  ) => void;
  setSubjectId: (subjectId: StudioSubjectId) => void;
  setBackdropColor: (colorHex: string) => void;
  setBackdropBrightness: (brightness: number) => void;
  toggleSilhouetteMode: () => void;
  applyPreset: (presetId: LightingPresetId) => void;
  resetStudio: () => void;
}

const initialRembrandt = clonePreset('rembrandt');

export const useLightingStore = create<LightingState>((set) => ({
  lights: initialRembrandt.lights,
  backdrop: initialRembrandt.backdrop,
  selectedLightId: 'key',
  activePresetId: 'rembrandt',
  subjectId: 'bust',
  preSilhouetteSnapshot: null,

  selectLight: (lightId) => set({ selectedLightId: lightId }),

  toggleLight: (lightId) =>
    set((state) => ({
      activePresetId: 'custom',
      preSilhouetteSnapshot: null,
      lights: state.lights.map((light) =>
        light.id === lightId ? { ...light, enabled: !light.enabled } : light,
      ),
    })),

  updateLight: (lightId, partial) =>
    set((state) => ({
      activePresetId: 'custom',
      preSilhouetteSnapshot: null,
      lights: state.lights.map((light) => {
        if (light.id !== lightId) {
          return light;
        }
        return {
          ...light,
          ...partial,
          angleDeg:
            partial.angleDeg !== undefined
              ? normalizeAngleDeg(partial.angleDeg)
              : light.angleDeg,
          elevationDeg:
            partial.elevationDeg !== undefined
              ? Math.round(
                  clamp(
                    partial.elevationDeg,
                    STUDIO_MIN_ELEVATION_DEG,
                    STUDIO_MAX_ELEVATION_DEG,
                  ),
                )
              : light.elevationDeg,
          distanceM:
            partial.distanceM !== undefined
              ? Number(
                  clamp(
                    partial.distanceM,
                    STUDIO_MIN_DISTANCE_M,
                    STUDIO_MAX_DISTANCE_M,
                  ).toFixed(2),
                )
              : light.distanceM,
          powerStops:
            partial.powerStops !== undefined
              ? Number(
                  clamp(
                    partial.powerStops,
                    STUDIO_MIN_POWER_STOPS,
                    STUDIO_MAX_POWER_STOPS,
                  ).toFixed(1),
                )
              : light.powerStops,
          softness:
            partial.softness !== undefined
              ? Number(clamp(partial.softness, 0, 1).toFixed(2))
              : light.softness,
          kelvin:
            partial.kelvin !== undefined
              ? clampKelvin(partial.kelvin)
              : light.kelvin,
        };
      }),
    })),

  setSubjectId: (subjectId) => set({ subjectId }),

  setBackdropColor: (colorHex) =>
    set((state) => ({
      activePresetId: 'custom',
      backdrop: {
        ...state.backdrop,
        colorHex: sanitizeHexColor(colorHex, state.backdrop.colorHex),
      },
    })),

  setBackdropBrightness: (brightness) =>
    set((state) => ({
      activePresetId: 'custom',
      backdrop: {
        ...state.backdrop,
        brightness: Number(
          clamp(
            brightness,
            STUDIO_MIN_BACKDROP_BRIGHTNESS,
            STUDIO_MAX_BACKDROP_BRIGHTNESS,
          ).toFixed(2),
        ),
      },
    })),

  toggleSilhouetteMode: () =>
    set((state) => {
      const currentlySilhouette = isHighKeySilhouetteSetup(
        state.lights,
        state.backdrop,
      );

      if (currentlySilhouette) {
        if (state.preSilhouetteSnapshot) {
          return {
            lights: cloneLights(state.preSilhouetteSnapshot.lights),
            backdrop: { ...state.preSilhouetteSnapshot.backdrop },
            activePresetId: state.preSilhouetteSnapshot.activePresetId,
            preSilhouetteSnapshot: null,
          };
        }
        const restored = clonePreset('rembrandt');
        return {
          lights: restored.lights,
          backdrop: restored.backdrop,
          activePresetId: 'rembrandt',
          preSilhouetteSnapshot: null,
        };
      }

      // Preserve colorful backdrops (Coral, Blue, Sand, etc.) while upgrading darkroom black to Pure White
      const isDarkBackdrop =
        sanitizeHexColor(state.backdrop.colorHex) === '#141619';
      const nextBackdropColor = isDarkBackdrop
        ? '#FFFFFF'
        : state.backdrop.colorHex;

      return {
        preSilhouetteSnapshot: {
          lights: cloneLights(state.lights),
          backdrop: { ...state.backdrop },
          activePresetId: state.activePresetId,
        },
        activePresetId: isDarkBackdrop ? 'high-key-silhouette' : 'custom',
        backdrop: {
          colorHex: nextBackdropColor,
          brightness: Math.max(state.backdrop.brightness, 2.2),
        },
        lights: state.lights.map((light) => {
          if (light.role === 'rim') {
            return {
              ...light,
              enabled: true,
              angleDeg: Math.abs(light.angleDeg) >= 120 ? light.angleDeg : 155,
              powerStops: -0.4,
            };
          }
          return { ...light, enabled: false };
        }),
      };
    }),

  applyPreset: (presetId) =>
    set(() => {
      const next = clonePreset(presetId);
      return {
        lights: next.lights,
        backdrop: next.backdrop,
        activePresetId: presetId,
        preSilhouetteSnapshot: null,
      };
    }),

  resetStudio: () =>
    set(() => {
      const next = clonePreset('rembrandt');
      return {
        lights: next.lights,
        backdrop: next.backdrop,
        selectedLightId: 'key',
        activePresetId: 'rembrandt',
        subjectId: 'bust',
        preSilhouetteSnapshot: null,
      };
    }),
}));
