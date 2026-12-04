import type { StudioLight } from '../types/photography';

export type LightingPresetId =
  | 'rembrandt'
  | 'butterfly'
  | 'split'
  | 'loop'
  | 'rim-backlight';

export interface LightingPresetDefinition {
  id: LightingPresetId;
  name: string;
  shortNote: string;
  lights: readonly StudioLight[];
}

export interface StudioGelOption {
  id: string;
  label: string;
  hex: string;
}

export const STUDIO_GEL_SWATCHES: readonly StudioGelOption[] = [
  { id: 'neutral', label: 'Neutral', hex: '#FFFFFF' },
  { id: 'warm-cto', label: 'Warm CTO', hex: '#FFBE76' },
  { id: 'cool-ctb', label: 'Cool CTB', hex: '#74B9FF' },
  { id: 'studio-teal', label: 'Cyan Teal', hex: '#81ECEC' },
  { id: 'warm-coral', label: 'Soft Rose', hex: '#FAB1A0' },
] as const;

export const LIGHTING_PRESETS: readonly LightingPresetDefinition[] = [
  {
    id: 'rembrandt',
    name: 'Rembrandt',
    shortNote: '45° elevated key · classic cheek triangle',
    lights: [
      {
        id: 'key',
        name: 'Key Light',
        role: 'key',
        enabled: true,
        angleDeg: 45,
        elevationDeg: 38,
        distanceM: 2.0,
        powerStops: 0.8,
        softness: 0.55,
        kelvin: 5500,
        modifier: 'softbox',
        gelColorHex: '#FFFFFF',
      },
      {
        id: 'fill',
        name: 'Fill Light',
        role: 'fill',
        enabled: true,
        angleDeg: -45,
        elevationDeg: 10,
        distanceM: 2.5,
        powerStops: -1.8,
        softness: 0.85,
        kelvin: 5600,
        modifier: 'umbrella',
        gelColorHex: '#FFFFFF',
      },
      {
        id: 'rim',
        name: 'Rim / Hair Light',
        role: 'rim',
        enabled: true,
        angleDeg: -140,
        elevationDeg: 42,
        distanceM: 2.1,
        powerStops: 0.2,
        softness: 0.35,
        kelvin: 5800,
        modifier: 'snoot',
        gelColorHex: '#FFFFFF',
      },
    ],
  },
  {
    id: 'butterfly',
    name: 'Butterfly / Paramount',
    shortNote: 'High centered key · beauty glamour shadow',
    lights: [
      {
        id: 'key',
        name: 'Key Light',
        role: 'key',
        enabled: true,
        angleDeg: 0,
        elevationDeg: 42,
        distanceM: 1.9,
        powerStops: 0.9,
        softness: 0.65,
        kelvin: 5500,
        modifier: 'softbox',
        gelColorHex: '#FFFFFF',
      },
      {
        id: 'fill',
        name: 'Fill Light',
        role: 'fill',
        enabled: true,
        angleDeg: 0,
        elevationDeg: -10,
        distanceM: 2.2,
        powerStops: -1.2,
        softness: 0.9,
        kelvin: 5500,
        modifier: 'umbrella',
        gelColorHex: '#FFFFFF',
      },
      {
        id: 'rim',
        name: 'Rim / Hair Light',
        role: 'rim',
        enabled: true,
        angleDeg: 175,
        elevationDeg: 48,
        distanceM: 2.2,
        powerStops: 0.1,
        softness: 0.45,
        kelvin: 6000,
        modifier: 'softbox',
        gelColorHex: '#FFFFFF',
      },
    ],
  },
  {
    id: 'split',
    name: 'Split',
    shortNote: '90° side key · dramatic 50/50 contrast',
    lights: [
      {
        id: 'key',
        name: 'Key Light',
        role: 'key',
        enabled: true,
        angleDeg: 90,
        elevationDeg: 8,
        distanceM: 1.85,
        powerStops: 1.0,
        softness: 0.25,
        kelvin: 5200,
        modifier: 'bare',
        gelColorHex: '#FFFFFF',
      },
      {
        id: 'fill',
        name: 'Fill Light',
        role: 'fill',
        enabled: false,
        angleDeg: -60,
        elevationDeg: 8,
        distanceM: 2.6,
        powerStops: -2.5,
        softness: 0.8,
        kelvin: 5800,
        modifier: 'umbrella',
        gelColorHex: '#FFFFFF',
      },
      {
        id: 'rim',
        name: 'Rim / Hair Light',
        role: 'rim',
        enabled: true,
        angleDeg: -135,
        elevationDeg: 32,
        distanceM: 2.2,
        powerStops: -0.2,
        softness: 0.3,
        kelvin: 6800,
        modifier: 'snoot',
        gelColorHex: '#74B9FF',
      },
    ],
  },
  {
    id: 'loop',
    name: 'Loop',
    shortNote: '30° key · soft cheek loop & approachable fill',
    lights: [
      {
        id: 'key',
        name: 'Key Light',
        role: 'key',
        enabled: true,
        angleDeg: 30,
        elevationDeg: 30,
        distanceM: 2.0,
        powerStops: 0.7,
        softness: 0.7,
        kelvin: 5500,
        modifier: 'softbox',
        gelColorHex: '#FFFFFF',
      },
      {
        id: 'fill',
        name: 'Fill Light',
        role: 'fill',
        enabled: true,
        angleDeg: -40,
        elevationDeg: 14,
        distanceM: 2.4,
        powerStops: -1.1,
        softness: 0.85,
        kelvin: 5500,
        modifier: 'umbrella',
        gelColorHex: '#FFFFFF',
      },
      {
        id: 'rim',
        name: 'Rim / Hair Light',
        role: 'rim',
        enabled: true,
        angleDeg: -150,
        elevationDeg: 36,
        distanceM: 2.3,
        powerStops: -0.4,
        softness: 0.5,
        kelvin: 5600,
        modifier: 'softbox',
        gelColorHex: '#FFFFFF',
      },
    ],
  },
  {
    id: 'rim-backlight',
    name: 'Rim Backlight',
    shortNote: 'Dominant rear lights · crisp silhouette halo',
    lights: [
      {
        id: 'key',
        name: 'Key Light',
        role: 'key',
        enabled: false,
        angleDeg: 35,
        elevationDeg: 25,
        distanceM: 2.4,
        powerStops: -2.2,
        softness: 0.8,
        kelvin: 5500,
        modifier: 'softbox',
        gelColorHex: '#FFFFFF',
      },
      {
        id: 'fill',
        name: 'Fill Light',
        role: 'fill',
        enabled: true,
        angleDeg: -145,
        elevationDeg: 28,
        distanceM: 1.9,
        powerStops: 0.8,
        softness: 0.3,
        kelvin: 6800,
        modifier: 'snoot',
        gelColorHex: '#74B9FF',
      },
      {
        id: 'rim',
        name: 'Rim / Hair Light',
        role: 'rim',
        enabled: true,
        angleDeg: 145,
        elevationDeg: 35,
        distanceM: 1.8,
        powerStops: 1.3,
        softness: 0.25,
        kelvin: 3800,
        modifier: 'snoot',
        gelColorHex: '#FFBE76',
      },
    ],
  },
] as const;

export function getLightingPreset(
  id: LightingPresetId,
): LightingPresetDefinition {
  return (
    LIGHTING_PRESETS.find((preset) => preset.id === id) ?? LIGHTING_PRESETS[0]
  );
}
