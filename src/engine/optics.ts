import type {
  FocusPlane,
  FocusPoint,
  SensorFormat,
  StabilizationMode,
} from '../types/photography';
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
export const MAX_CAMERA_SHAKE_BLUR_PX = 22;
export const MAX_STAR_TRAIL_LENGTH_PX = 42;
export const ASTRO_500_RULE_CONSTANT = 500;

/**
 * Normalized optical depth planes:
 * - 0.00 = near foreground edge (foliage / glass railing / palm frond)
 * - 0.45 = close portrait subject standing on the near sidewalk
 * - 0.74 = middle-distance street lane (passing cyclist / city car / boardwalk runner)
 * - 1.00 = distant background (skyline / horizon / stars)
 * Default subject-to-background separation (0.55) preserves exact background blur calibration.
 */
export const FOCUS_PLANE_DEPTHS: Record<FocusPlane, number> = {
  foreground: 0.0,
  subject: 0.45,
  midground: 0.74,
  background: 1.0,
};

export const MIDGROUND_MOVING_DEPTH = FOCUS_PLANE_DEPTHS.midground;

const REFERENCE_PLANE_SEPARATION =
  FOCUS_PLANE_DEPTHS.background - FOCUS_PLANE_DEPTHS.subject;

/**
 * Pinhole perspective depth ratios relative to camera-to-subject distance at 50mm:
 * - Background sits 4x the reference subject distance behind the focal plane.
 * - Middle street lane (cyclist / car / runner) sits 1.2x behind the portrait subject.
 * - Near foreground sits 0.12x the reference subject distance in front of the focal plane.
 */
const BACKGROUND_DEPTH_RATIO = 4.0;
const MIDGROUND_DEPTH_RATIO = 1.2;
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

export interface MultiPlaneBlurResult {
  foregroundBlurPx: number;
  subjectBlurPx: number;
  midgroundBlurPx: number;
  backgroundBlurPx: number;
}

export interface CameraShakeResult {
  hasShake: boolean;
  cameraShakeBlurPx: number;
  safeShutterSeconds: number;
  stopsTooSlow: number;
}

export interface StarTrailResult {
  hasStarTrails: boolean;
  starTrailLength: number;
  maxSharpShutterSeconds: number;
}

export type PerspectiveCompressionLabel =
  | 'Wide-Angle Expansion'
  | 'Natural Perspective'
  | 'Telephoto Compression';

export interface LensCompressionResult {
  equivalentFocalMm: number;
  horizontalFovDeg: number;
  backgroundScale: number;
  midgroundScale: number;
  foregroundScale: number;
  subjectScale: number;
  compressionRatio: number;
  perspectiveLabel: PerspectiveCompressionLabel;
}

export type SceneFocusLayout = 'portrait' | 'astro' | 'plaza';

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

/**
 * Computes depth-of-field blur radius (px) for a specific depth plane relative to the
 * active focus plane, proportional to |planeDepth - focusDepth| scaled by aperture & lens.
 */
export function calculatePlaneBlurPx(
  plane: FocusPlane,
  focusPlane: FocusPlane,
  aperture: number,
  focalLengthMm: number = REFERENCE_FOCAL_LENGTH_MM,
  sensorFormat: SensorFormat = 'full-frame',
): number {
  const depthDelta = Math.abs(
    FOCUS_PLANE_DEPTHS[plane] - FOCUS_PLANE_DEPTHS[focusPlane],
  );
  if (depthDelta === 0) {
    return 0;
  }

  const baseBlur = calculateBackgroundBlurPx(
    aperture,
    focalLengthMm,
    sensorFormat,
  );
  const scaled = baseBlur * (depthDelta / REFERENCE_PLANE_SEPARATION);
  return clamp(scaled, 0, MAX_BACKGROUND_BLUR_PX);
}

/**
 * Computes depth-of-field blur radius (px) for the middle-distance moving lane
 * (bicycle / car / boardwalk runner) situated between the close portrait subject
 * and the distant background horizon.
 */
export function calculateMidgroundBlurPx(
  focusPlane: FocusPlane,
  aperture: number,
  focalLengthMm: number = REFERENCE_FOCAL_LENGTH_MM,
  sensorFormat: SensorFormat = 'full-frame',
): number {
  return calculatePlaneBlurPx(
    'midground',
    focusPlane,
    aperture,
    focalLengthMm,
    sensorFormat,
  );
}

export function calculateAllPlaneBlurs(
  focusPlane: FocusPlane,
  aperture: number,
  focalLengthMm: number = REFERENCE_FOCAL_LENGTH_MM,
  sensorFormat: SensorFormat = 'full-frame',
): MultiPlaneBlurResult {
  return {
    foregroundBlurPx: calculatePlaneBlurPx(
      'foreground',
      focusPlane,
      aperture,
      focalLengthMm,
      sensorFormat,
    ),
    subjectBlurPx: calculatePlaneBlurPx(
      'subject',
      focusPlane,
      aperture,
      focalLengthMm,
      sensorFormat,
    ),
    midgroundBlurPx: calculateMidgroundBlurPx(
      focusPlane,
      aperture,
      focalLengthMm,
      sensorFormat,
    ),
    backgroundBlurPx: calculatePlaneBlurPx(
      'background',
      focusPlane,
      aperture,
      focalLengthMm,
      sensorFormat,
    ),
  };
}

/**
 * Reciprocal Rule camera shake calculation:
 * - On a tripod, camera shake is always 0 regardless of shutter duration.
 * - Handheld, any shutter slower than 1 / equivalentFocalMm induces cameraShakeBlurPx.
 */
export function calculateCameraShake(
  shutterSeconds: number,
  focalLengthMm: number,
  sensorFormat: SensorFormat = 'full-frame',
  stabilization: StabilizationMode = 'handheld',
): CameraShakeResult {
  assertPositive(shutterSeconds, 'Shutter speed');
  const equivalentFocalMm = calculateEquivalentFocalLength(
    focalLengthMm,
    sensorFormat,
  );
  const safeShutterSeconds = 1 / equivalentFocalMm;

  if (stabilization === 'tripod' || shutterSeconds <= safeShutterSeconds) {
    return {
      hasShake: false,
      cameraShakeBlurPx: 0,
      safeShutterSeconds,
      stopsTooSlow: 0,
    };
  }

  const stopsTooSlow = Math.log2(shutterSeconds / safeShutterSeconds);
  const cameraShakeBlurPx = clamp(
    stopsTooSlow * 2.8,
    0.8,
    MAX_CAMERA_SHAKE_BLUR_PX,
  );

  return {
    hasShake: true,
    cameraShakeBlurPx,
    safeShutterSeconds,
    stopsTooSlow,
  };
}

/**
 * Astrophotography 500 Rule (500 / equivalentFocalMm):
 * Shutter speeds exceeding 500 / f_eq produce visible Earth-rotation star trails.
 */
export function calculateStarTrails(
  shutterSeconds: number,
  focalLengthMm: number,
  sensorFormat: SensorFormat = 'full-frame',
  isNightSky = true,
): StarTrailResult {
  assertPositive(shutterSeconds, 'Shutter speed');
  const equivalentFocalMm = calculateEquivalentFocalLength(
    focalLengthMm,
    sensorFormat,
  );
  const maxSharpShutterSeconds = ASTRO_500_RULE_CONSTANT / equivalentFocalMm;

  if (!isNightSky || shutterSeconds <= maxSharpShutterSeconds) {
    return {
      hasStarTrails: false,
      starTrailLength: 0,
      maxSharpShutterSeconds,
    };
  }

  const excessSeconds = shutterSeconds - maxSharpShutterSeconds;
  const starTrailLength = clamp(
    excessSeconds * (equivalentFocalMm / 18) * 1.4,
    1.5,
    MAX_STAR_TRAIL_LENGTH_PX,
  );

  return {
    hasStarTrails: true,
    starTrailLength,
    maxSharpShutterSeconds,
  };
}

export function resolveFocusPlaneFromPoint(
  point: FocusPoint,
  layout: SceneFocusLayout = 'portrait',
): FocusPlane {
  const x = clamp(point.x, 0, 1);
  const y = clamp(point.y, 0, 1);

  if (layout === 'astro') {
    // Lower-left pine & glowing camper tent occupy the foreground plane
    if ((x <= 0.46 && y >= 0.62) || y >= 0.8) {
      return 'foreground';
    }
    // Distant alpine mountain ridge occupies the midground subject plane
    if (y >= 0.5) {
      return 'subject';
    }
    // Starry cosmos & Milky Way occupy infinity / background
    return 'background';
  }

  // Portrait, Night City, and Bright Daylight Plaza scenes:
  // 1) Near foreground foliage / railing / palm in lower-left
  if ((x <= 0.26 && y >= 0.64) || (x <= 0.34 && y >= 0.84)) {
    return 'foreground';
  }
  // 2) Close main portrait subject anchored on right rule-of-thirds
  if (x >= 0.52 && x <= 0.86 && y >= 0.34) {
    return 'subject';
  }
  // 3) Middle-distance street / boardwalk lane (passing cyclist, car, or fast-walking runner)
  if (y >= 0.56 && y <= 0.86) {
    return 'midground';
  }
  // 4) Distant skyline / ocean / sky horizon
  return 'background';
}

export function getDefaultFocusPointForPlane(
  plane: FocusPlane,
  layout: SceneFocusLayout = 'portrait',
): FocusPoint {
  if (layout === 'astro') {
    switch (plane) {
      case 'foreground':
        return { x: 0.24, y: 0.78 };
      case 'subject':
      case 'midground':
        return { x: 0.62, y: 0.62 };
      case 'background':
        return { x: 0.52, y: 0.28 };
    }
  }

  switch (plane) {
    case 'foreground':
      return { x: 0.14, y: 0.78 };
    case 'subject':
      return { x: 0.67, y: 0.54 };
    case 'midground':
      return { x: 0.36, y: 0.71 };
    case 'background':
      return { x: 0.34, y: 0.30 };
  }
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

  const midgroundScale =
    (1 + MIDGROUND_DEPTH_RATIO) /
    (1 + MIDGROUND_DEPTH_RATIO * inverseFocalRatio);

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
    midgroundScale,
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
