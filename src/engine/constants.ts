import type { CameraSettings, SensorFormat } from '../types/photography';

export const FULL_FRAME_SENSOR_WIDTH_MM = 36;
export const REFERENCE_FOCAL_LENGTH_MM = 50;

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

export const FOCAL_LENGTH_STOPS_MM = [
  18, 24, 35, 50, 70, 85, 135, 200,
] as const;

export const SENSOR_CROP_FACTORS: Record<SensorFormat, number> = {
  'full-frame': 1.0,
  'apsc-1.5': 1.5,
  'apsc-1.6': 1.6,
};

export interface WhiteBalancePreset {
  id: string;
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
  whiteBalanceK: 5500,
  focalLengthMm: 50,
  sensorFormat: 'full-frame',
  mode: 'M',
};
