import {
  clamp,
  DEFAULT_AMBIENT_KELVIN,
  WHITE_BALANCE_MAX_K,
  WHITE_BALANCE_MIN_K,
  WHITE_BALANCE_PRESETS,
  type WhiteBalancePreset,
  type WhiteBalancePresetId,
} from './constants';

export interface RgbMultipliers {
  r: number;
  g: number;
  b: number;
}

export type WhiteBalanceCastLabel =
  | 'Strong Cool Cast'
  | 'Slightly Cool'
  | 'Neutral'
  | 'Slightly Warm'
  | 'Strong Warm Cast';

export interface WhiteBalanceTintResult {
  cameraKelvin: number;
  ambientKelvin: number;
  deltaKelvin: number;
  rgb: RgbMultipliers;
  castLabel: WhiteBalanceCastLabel;
}

// Rec. 709 relative luminance weights for brightness-preserving white balance tinting
const LUMA_R = 0.2126;
const LUMA_G = 0.7152;
const LUMA_B = 0.0722;

export function clampKelvin(kelvin: number): number {
  if (!Number.isFinite(kelvin)) {
    return DEFAULT_AMBIENT_KELVIN;
  }
  return Math.round(clamp(kelvin, WHITE_BALANCE_MIN_K, WHITE_BALANCE_MAX_K));
}

export function getWhiteBalancePreset(
  presetId: WhiteBalancePresetId,
): WhiteBalancePreset {
  const match = WHITE_BALANCE_PRESETS.find((preset) => preset.id === presetId);
  if (!match) {
    throw new RangeError(`Unknown white balance preset: ${presetId}`);
  }
  return match;
}

/**
 * Approximates normalized sRGB light chromaticity [0..1] along the Planckian locus
 * using Tanner Helland's blackbody curve approximation.
 */
export function kelvinToRgb(kelvin: number): RgbMultipliers {
  if (!Number.isFinite(kelvin) || kelvin <= 0) {
    throw new RangeError('Kelvin temperature must be a finite positive number.');
  }

  const clampedK = clamp(kelvin, 1000, 40000);
  const temp = clampedK / 100;

  let red: number;
  let green: number;
  let blue: number;

  if (temp <= 66) {
    red = 255;
    green = 99.4708025861 * Math.log(temp) - 161.1195681661;
    blue =
      temp <= 19
        ? 0
        : 138.5177312231 * Math.log(temp - 10) - 305.0447927307;
  } else {
    red = 329.698727446 * Math.pow(temp - 60, -0.1332047592);
    green = 288.1221695283 * Math.pow(temp - 60, -0.0755148492);
    blue = 255;
  }

  return {
    r: clamp(red, 0, 255) / 255,
    g: clamp(green, 0, 255) / 255,
    b: clamp(blue, 0, 255) / 255,
  };
}

export function getWhiteBalanceCastLabel(
  cameraKelvin: number,
  ambientKelvin: number = DEFAULT_AMBIENT_KELVIN,
): WhiteBalanceCastLabel {
  const deltaK = cameraKelvin - ambientKelvin;

  if (Math.abs(deltaK) <= 300) {
    return 'Neutral';
  }
  if (deltaK < -1200) {
    return 'Strong Cool Cast';
  }
  if (deltaK < 0) {
    return 'Slightly Cool';
  }
  if (deltaK > 1200) {
    return 'Strong Warm Cast';
  }
  return 'Slightly Warm';
}

/**
 * Computes luminance-preserving RGB tint multipliers applied to a scene lit by
 * `ambientKelvin` when photographed with white balance set to `cameraKelvin`.
 *
 * Physics: A camera neutralizes its assumed illuminant `L(cameraKelvin)` by
 * scaling channels by `1 / L(cameraKelvin)`. Multiplying actual scene light
 * `L(ambientKelvin)` by that white-balance gain gives `L(ambient) / L(camera)`:
 * - Setting camera WB lower than ambient shifts the image cooler (more blue).
 * - Setting camera WB higher than ambient shifts the image warmer (more red/amber).
 * - Matching camera WB to ambient yields neutral `(1, 1, 1)`.
 */
export function calculateWhiteBalanceTint(
  cameraKelvin: number,
  ambientKelvin: number = DEFAULT_AMBIENT_KELVIN,
): WhiteBalanceTintResult {
  const safeCameraK = clampKelvin(cameraKelvin);
  const safeAmbientK = clampKelvin(ambientKelvin);

  const ambientRgb = kelvinToRgb(safeAmbientK);
  const cameraRgb = kelvinToRgb(safeCameraK);

  const rawR = ambientRgb.r / Math.max(cameraRgb.r, 0.05);
  const rawG = ambientRgb.g / Math.max(cameraRgb.g, 0.05);
  const rawB = ambientRgb.b / Math.max(cameraRgb.b, 0.05);

  const luma = LUMA_R * rawR + LUMA_G * rawG + LUMA_B * rawB;
  const norm = luma > 0 ? luma : 1;

  return {
    cameraKelvin: safeCameraK,
    ambientKelvin: safeAmbientK,
    deltaKelvin: safeCameraK - safeAmbientK,
    rgb: {
      r: rawR / norm,
      g: rawG / norm,
      b: rawB / norm,
    },
    castLabel: getWhiteBalanceCastLabel(safeCameraK, safeAmbientK),
  };
}
