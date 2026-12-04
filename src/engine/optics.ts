import type { SensorFormat } from '../types/photography';
import {
  clamp,
  FULL_FRAME_SENSOR_WIDTH_MM,
  REFERENCE_FOCAL_LENGTH_MM,
  SENSOR_CROP_FACTORS,
} from './constants';

/**
 * Calibrated so f/1.4 at 50mm (full-frame) produces 24px background blur:
 * 24 = k_dof * (50 / (1.4 * 50)) => k_dof = 33.6
 */
export const DOF_BLUR_CONSTANT = 33.6;
export const MAX_BACKGROUND_BLUR_PX = 48;

/**
 * Pinhole perspective depth ratios relative to camera-to-subject distance at 50mm:
 * - Background sits 4x the reference subject distance behind the focal plane.
 * - Near foreground sits 0.12x the reference subject distance in front of the focal plane.
 */
const BACKGROUND_DEPTH_RATIO = 4.0;
const FOREGROUND_DEPTH_RATIO = 0.12;
const MIN_FOREGROUND_DENOMINATOR = 0.25;

export type DepthOfFieldLabel =
  | 'Very Shallow'
  | 'Shallow'
  | 'Moderate'
  | 'Deep';

export interface DepthOfFieldResult {
  blurRadiusPx: number;
  label: DepthOfFieldLabel;
  summaryPhrase: string;
}

export type PerspectiveCompressionLabel =
  | 'Wide-Angle Expansion'
  | 'Natural Perspective'
  | 'Telephoto Compression';

export interface LensCompressionResult {
  equivalentFocalMm: number;
  horizontalFovDeg: number;
  backgroundScale: number;
  foregroundScale: number;
  subjectScale: number;
  compressionRatio: number;
  perspectiveLabel: PerspectiveCompressionLabel;
}

function assertPositive(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a finite number greater than 0.`);
  }
}

export function getCropFactor(sensorFormat: SensorFormat): number {
  return SENSOR_CROP_FACTORS[sensorFormat];
}

export function calculateEquivalentFocalLength(
  focalLengthMm: number,
  sensorFormat: SensorFormat = 'full-frame',
): number {
  assertPositive(focalLengthMm, 'Focal length');
  return focalLengthMm * getCropFactor(sensorFormat);
}

export function calculateHorizontalFovDeg(equivalentFocalMm: number): number {
  assertPositive(equivalentFocalMm, 'Equivalent focal length');

  const radians =
    2 * Math.atan(FULL_FRAME_SENSOR_WIDTH_MM / (2 * equivalentFocalMm));
  return (radians * 180) / Math.PI;
}

export function calculateBackgroundBlurPx(
  aperture: number,
  focalLengthMm: number = REFERENCE_FOCAL_LENGTH_MM,
  sensorFormat: SensorFormat = 'full-frame',
): number {
  assertPositive(aperture, 'Aperture');
  const equivalentFocalMm = calculateEquivalentFocalLength(
    focalLengthMm,
    sensorFormat,
  );
  const rawBlur =
    (DOF_BLUR_CONSTANT * equivalentFocalMm) /
    (aperture * REFERENCE_FOCAL_LENGTH_MM);

  return clamp(rawBlur, 0, MAX_BACKGROUND_BLUR_PX);
}

export function getDepthOfFieldLabel(aperture: number): DepthOfFieldLabel {
  assertPositive(aperture, 'Aperture');

  if (aperture <= 2.0) {
    return 'Very Shallow';
  }
  if (aperture <= 4.0) {
    return 'Shallow';
  }
  if (aperture <= 8.0) {
    return 'Moderate';
  }
  return 'Deep';
}

export function calculateDepthOfField(
  aperture: number,
  focalLengthMm: number = REFERENCE_FOCAL_LENGTH_MM,
  sensorFormat: SensorFormat = 'full-frame',
): DepthOfFieldResult {
  const blurRadiusPx = calculateBackgroundBlurPx(
    aperture,
    focalLengthMm,
    sensorFormat,
  );
  const label = getDepthOfFieldLabel(aperture);

  const summaryMap: Record<DepthOfFieldLabel, string> = {
    'Very Shallow': 'Very shallow depth of field',
    Shallow: 'Shallow depth of field',
    Moderate: 'Moderate depth of field',
    Deep: 'Deep depth of field',
  };

  return {
    blurRadiusPx,
    label,
    summaryPhrase: summaryMap[label],
  };
}

export function calculateLensCompression(
  focalLengthMm: number,
  sensorFormat: SensorFormat = 'full-frame',
): LensCompressionResult {
  const equivalentFocalMm = calculateEquivalentFocalLength(
    focalLengthMm,
    sensorFormat,
  );
  const horizontalFovDeg = calculateHorizontalFovDeg(equivalentFocalMm);
  const inverseFocalRatio = REFERENCE_FOCAL_LENGTH_MM / equivalentFocalMm;

  const backgroundScale =
    (1 + BACKGROUND_DEPTH_RATIO) /
    (1 + BACKGROUND_DEPTH_RATIO * inverseFocalRatio);

  const foregroundDenominator = Math.max(
    MIN_FOREGROUND_DENOMINATOR,
    1 - FOREGROUND_DEPTH_RATIO * inverseFocalRatio,
  );
  const foregroundScale = (1 - FOREGROUND_DEPTH_RATIO) / foregroundDenominator;

  const subjectScale = 1.0;
  const compressionRatio = backgroundScale / foregroundScale;

  let perspectiveLabel: PerspectiveCompressionLabel;
  if (equivalentFocalMm <= 35) {
    perspectiveLabel = 'Wide-Angle Expansion';
  } else if (equivalentFocalMm >= 75) {
    perspectiveLabel = 'Telephoto Compression';
  } else {
    perspectiveLabel = 'Natural Perspective';
  }

  return {
    equivalentFocalMm,
    horizontalFovDeg,
    backgroundScale,
    foregroundScale,
    subjectScale,
    compressionRatio,
    perspectiveLabel,
  };
}

export function formatAperture(aperture: number): string {
  assertPositive(aperture, 'Aperture');
  const formatted = Number.isInteger(aperture)
    ? aperture.toString()
    : aperture.toFixed(1);
  return `f/${formatted}`;
}

export function formatShutterSpeed(shutterSeconds: number): string {
  assertPositive(shutterSeconds, 'Shutter speed');

  if (shutterSeconds >= 1) {
    return `${shutterSeconds}s`;
  }

  const denominator = Math.round(1 / shutterSeconds);
  return `1/${denominator}s`;
}
