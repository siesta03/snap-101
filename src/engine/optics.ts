import type { CameraSettings, SensorFormat } from '../types/photography';
import {
  FULL_FRAME_SENSOR_WIDTH_MM,
  SENSOR_CROP_FACTORS,
} from './constants';

export type ExposureTriangle = Pick<
  CameraSettings,
  'aperture' | 'shutterSeconds' | 'iso'
>;

export function getCropFactor(sensorFormat: SensorFormat): number {
  return SENSOR_CROP_FACTORS[sensorFormat];
}

export function calculateEquivalentFocalLength(
  focalLengthMm: number,
  sensorFormat: SensorFormat,
): number {
  return focalLengthMm * getCropFactor(sensorFormat);
}

export function calculateHorizontalFovDeg(equivalentFocalMm: number): number {
  if (equivalentFocalMm <= 0) {
    throw new RangeError('Equivalent focal length must be greater than 0.');
  }

  const radians =
    2 * Math.atan(FULL_FRAME_SENSOR_WIDTH_MM / (2 * equivalentFocalMm));
  return (radians * 180) / Math.PI;
}

export function calculateEvOffset(
  current: ExposureTriangle,
  baseline: ExposureTriangle,
): number {
  const isoTerm = Math.log2(current.iso / baseline.iso);
  const shutterTerm = Math.log2(
    current.shutterSeconds / baseline.shutterSeconds,
  );
  const apertureTerm = 2 * Math.log2(current.aperture / baseline.aperture);

  return isoTerm + shutterTerm - apertureTerm;
}

export function formatAperture(aperture: number): string {
  const formatted = Number.isInteger(aperture)
    ? aperture.toString()
    : aperture.toFixed(1);
  return `f/${formatted}`;
}

export function formatShutterSpeed(shutterSeconds: number): string {
  if (shutterSeconds >= 1) {
    return `${shutterSeconds}s`;
  }

  const denominator = Math.round(1 / shutterSeconds);
  return `1/${denominator}s`;
}
