import type { CameraSettings, SensorFormat } from '../types/photography';

export const FULL_FRAME_SENSOR_WIDTH_MM = 36;
export const REFERENCE_FOCAL_LENGTH_MM = 50;

export const DEFAULT_AMBIENT_EV = 10;
export const DEFAULT_AMBIENT_KELVIN = 5500;
export const DEFAULT_SUBJECT_MOTION_SPEED = 5;

export const WHITE_BALANCE_MIN_K = 2500;
export const WHITE_BALANCE_MAX_K = 9000;

export const APERTURE_STOPS = [
  1.4, 1.8, 2.0, 2.8, 4.0, 5.6, 6.3, 8.0, 11, 16, 22,
] as const;

export const SHUTTER_SPEED_SECONDS = [
  1 / 4000,
  1 / 2000,
  1 / 1000,
  1 / 500,
  1 / 250,
  1 / 160,
  1 / 125,
  1 / 60,
  1 / 30,
  1 / 15,
  1 / 8,
  1 / 4,
  1 / 2,
  1,
  5,
  10,
  15,
  20,
] as const;

export const ISO_STOPS = [
  100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600,
] as const;

export const FOCAL_LENGTH_STOPS_MM = [18, 24, 35, 50, 85, 135] as const;

export type ApertureStop = (typeof APERTURE_STOPS)[number];
export type ShutterSpeedStop = (typeof SHUTTER_SPEED_SECONDS)[number];
export type IsoStop = (typeof ISO_STOPS)[number];
export type FocalLengthStop = (typeof FOCAL_LENGTH_STOPS_MM)[number];

export const SENSOR_CROP_FACTORS: Record<SensorFormat, number> = {
  'full-frame': 1.0,
  'apsc-1.5': 1.5,
  'apsc-1.6': 1.6,
};

export type WhiteBalancePresetId =
  | 'tungsten'
  | 'fluorescent'
  | 'daylight'
  | 'cloudy'
  | 'shade';

export interface WhiteBalancePreset {
  id: WhiteBalancePresetId;
  label: string;
  kelvin: number;
}

export const WHITE_BALANCE_PRESETS: readonly WhiteBalancePreset[] = [
  { id: 'tungsten', label: 'Tungsten', kelvin: 3200 },
  { id: 'fluorescent', label: 'Fluorescent', kelvin: 4000 },
  { id: 'daylight', label: 'Daylight', kelvin: 5500 },
  { id: 'cloudy', label: 'Cloudy', kelvin: 6500 },
  { id: 'shade', label: 'Shade', kelvin: 7500 },
] as const;

export const BASELINE_CAMERA_SETTINGS: CameraSettings = {
  aperture: 2.8,
  shutterSeconds: 1 / 250,
  iso: 200,
  whiteBalanceK: DEFAULT_AMBIENT_KELVIN,
  focalLengthMm: REFERENCE_FOCAL_LENGTH_MM,
  sensorFormat: 'full-frame',
  mode: 'M',
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function snapToNearestStop<T extends number>(
  value: number,
  stops: readonly T[],
): T {
  let closest = stops[0];
  let bestDistance = Math.abs(value - closest);

  for (let i = 1; i < stops.length; i += 1) {
    const candidate = stops[i];
    const distance = Math.abs(value - candidate);
    if (distance < bestDistance) {
      closest = candidate;
      bestDistance = distance;
    }
  }

  return closest;
}

export function snapToNearestLogStop<T extends number>(
  value: number,
  stops: readonly T[],
): T {
  const safeValue = Math.max(value, Number.EPSILON);
  const targetLog = Math.log2(safeValue);
  let closest = stops[0];
  let bestDistance = Math.abs(targetLog - Math.log2(closest));

  for (let i = 1; i < stops.length; i += 1) {
    const candidate = stops[i];
    const distance = Math.abs(targetLog - Math.log2(candidate));
    if (distance < bestDistance) {
      closest = candidate;
      bestDistance = distance;
    }
  }

  return closest;
}

export function stepDiscreteStop<T extends number>(
  currentValue: number,
  delta: number,
  stops: readonly T[],
  useLogScale = false,
): T {
  const snapped = useLogScale
    ? snapToNearestLogStop(currentValue, stops)
    : snapToNearestStop(currentValue, stops);
  const currentIndex = stops.indexOf(snapped);
  const nextIndex = clamp(currentIndex + delta, 0, stops.length - 1);
  return stops[nextIndex];
}
