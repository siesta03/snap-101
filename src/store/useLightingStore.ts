import { create } from 'zustand';
import { getLightingPreset, type LightingPresetId } from '../data';
import {
  clamp,
  clampKelvin,
  normalizeAngleDeg,
  STUDIO_MAX_DISTANCE_M,
  STUDIO_MAX_ELEVATION_DEG,
  STUDIO_MAX_POWER_STOPS,
  STUDIO_MIN_DISTANCE_M,
  STUDIO_MIN_ELEVATION_DEG,
  STUDIO_MIN_POWER_STOPS,
} from '../engine';
import type { StudioLight } from '../types/photography';

function clonePresetLights(presetId: LightingPresetId): StudioLight[] {
  return getLightingPreset(presetId).lights.map((light) => ({ ...light }));
}

export interface LightingState {
  lights: StudioLight[];
  selectedLightId: string;
  activePresetId: LightingPresetId | 'custom';
  selectLight: (lightId: string) => void;
  toggleLight: (lightId: string) => void;
  updateLight: (
    lightId: string,
    partial: Partial<Omit<StudioLight, 'id' | 'role' | 'name'>>,
  ) => void;
  applyPreset: (presetId: LightingPresetId) => void;
  resetStudio: () => void;
}

export const useLightingStore = create<LightingState>((set) => ({
  lights: clonePresetLights('rembrandt'),
  selectedLightId: 'key',
  activePresetId: 'rembrandt',

  selectLight: (lightId) => set({ selectedLightId: lightId }),

  toggleLight: (lightId) =>
    set((state) => ({
      activePresetId: 'custom',
      lights: state.lights.map((light) =>
        light.id === lightId ? { ...light, enabled: !light.enabled } : light,
      ),
    })),

  updateLight: (lightId, partial) =>
    set((state) => ({
      activePresetId: 'custom',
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

  applyPreset: (presetId) =>
    set({
      lights: clonePresetLights(presetId),
      activePresetId: presetId,
    }),

  resetStudio: () =>
    set({
      lights: clonePresetLights('rembrandt'),
      selectedLightId: 'key',
      activePresetId: 'rembrandt',
    }),
}));
