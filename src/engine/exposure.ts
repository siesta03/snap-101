import type {
  CameraSettings,
  DerivedExposureMetrics,
  FocusPlane,
  StabilizationMode,
} from '../types/photography';
import {
  APERTURE_STOPS,
  BASELINE_CAMERA_SETTINGS,
  clamp,
  DEFAULT_AMBIENT_EV,
  DEFAULT_AMBIENT_KELVIN,
  DEFAULT_SUBJECT_MOTION_SPEED,
  ISO_STOPS,
  SHUTTER_SPEED_SECONDS,
} from './constants';
import {
  calculateCameraShake,
  calculateDepthOfField,
  calculateEquivalentFocalLength,
  calculateHorizontalFovDeg,
  calculateStarTrails,
} from './optics';
import { calculateWhiteBalanceTint, clampKelvin } from './whiteBalance';

export type ExposureTriangle = Pick<
  CameraSettings,
  'aperture' | 'shutterSeconds' | 'iso'
>;

export const MAX_NOISE_ALPHA = 0.55;
export const ISO_NOISE_CONSTANT = 0.075;
export const MOTION_STREAK_CONSTANT = 48;
export const MAX_MOTION_STREAK_PX = 96;
export const EV_METER_LIMIT = 3;

const FILMIC_MAX_GAIN = 3.2;

export type ExposureVerdict =
  | 'Severely Underexposed'
  | 'Underexposed'
  | 'Balanced exposure'
  | 'Overexposed'
  | 'Severely Overexposed';

export type MotionBlurLabel =
  | 'Motion frozen'
  | 'Slight motion blur'
  | 'Noticeable motion blur'
  | 'Heavy motion trails';

export type NoiseLabel =
  | 'Minimal noise'
  | 'Low grain'
  | 'Moderate grain'
  | 'Heavy noise';

export interface EvMeterReading {
  evOffset: number;
  clampedEv: number;
  underflow: boolean;
  overflow: boolean;
  formatted: string;
}

export interface MotionBlurResult {
  trailFactor: number; // 0 (frozen) to 1 (maximum trail)
  streakPx: number;
  label: MotionBlurLabel;
  cameraShakeWarning: boolean;
  cameraShakeBlurPx: number;
}

export interface IsoNoiseResult {
  noiseAlpha: number; // 0 to 0.55
  chromaNoiseAlpha: number; // 0 below ISO 3200
  shadowNoiseMultiplier: number; // 1.0 to 1.35
  label: NoiseLabel;
}

export interface DiagnosticFeedback {
  exposure: ExposureVerdict;
  depthOfField: string;
  motion: MotionBlurLabel;
  noise: NoiseLabel;
  cameraShakeWarning: boolean;
  cameraShakeBlurPx: number;
  starTrailWarning: boolean;
  starTrailLength: number;
  whiteBalanceNote: string | null;
  tone: 'balanced' | 'warning';
  summary: string;
}

export interface SceneSimulationContext {
  ambientEv: number;
  ambientKelvin?: number;
  subjectMotionSpeed?: number;
  stabilization?: StabilizationMode;
  focusPlane?: FocusPlane;
  isNightSky?: boolean;
}

function assertPositiveTriangle(triangle: ExposureTriangle): void {
  if (
    !Number.isFinite(triangle.aperture) ||
    triangle.aperture <= 0 ||
    !Number.isFinite(triangle.shutterSeconds) ||
    triangle.shutterSeconds <= 0 ||
    !Number.isFinite(triangle.iso) ||
    triangle.iso <= 0
  ) {
    throw new RangeError(
      'Aperture, shutterSeconds, and ISO must all be finite positive numbers.',
    );
  }
}

/**
 * Standard photographic exposure value normalized to ISO 100:
 * EV100 = log2(N^2 / t) - log2(ISO / 100)
 */
export function calculateCameraEv100(triangle: ExposureTriangle): number {
  assertPositiveTriangle(triangle);

  return (
    Math.log2((triangle.aperture * triangle.aperture) / triangle.shutterSeconds) -
    Math.log2(triangle.iso / 100)
  );
}

/**
 * Relative EV offset against a scene's ambient EV (ISO 100):
 * Positive => brighter / overexposed; Negative => darker / underexposed.
 */
export function calculateEvOffsetFromAmbient(
  triangle: ExposureTriangle,
  ambientEv: number = DEFAULT_AMBIENT_EV,
): number {
  if (!Number.isFinite(ambientEv)) {
    throw new RangeError('ambientEv must be a finite number.');
  }

  return ambientEv - calculateCameraEv100(triangle);
}

/**
 * Relative EV offset against a balanced baseline exposure triangle:
 * dEV = log2(ISO / ISO0) + log2(t / t0) - 2 * log2(N / N0)
 */
export function calculateEvOffset(
  current: ExposureTriangle,
  baseline: ExposureTriangle,
): number {
  assertPositiveTriangle(current);
  assertPositiveTriangle(baseline);

  const isoTerm = Math.log2(current.iso / baseline.iso);
  const shutterTerm = Math.log2(
    current.shutterSeconds / baseline.shutterSeconds,
  );
  const apertureTerm = 2 * Math.log2(current.aperture / baseline.aperture);

  return isoTerm + shutterTerm - apertureTerm;
}

/**
 * Maps EV offset to a display brightness multiplier with a filmic highlight
 * shoulder curve for smooth overexposure roll-off.
 */
export function calculateExposureBrightness(evOffset: number): number {
  if (!Number.isFinite(evOffset)) {
    throw new RangeError('evOffset must be a finite number.');
  }

  const linearGain = Math.pow(2, evOffset);
  if (evOffset <= 0) {
    return clamp(linearGain, 0.04, 1);
  }

  const headroom = FILMIC_MAX_GAIN - 1;
  const excess = linearGain - 1;
  return 1 + (headroom * excess) / (excess + headroom);
}

export function getEvMeterReading(evOffset: number): EvMeterReading {
  const clampedEv = clamp(evOffset, -EV_METER_LIMIT, EV_METER_LIMIT);
  const rounded = Math.abs(evOffset) < 0.05 ? 0 : evOffset;
  const sign = rounded > 0 ? '+' : '';

  return {
    evOffset,
    clampedEv,
    underflow: evOffset < -EV_METER_LIMIT,
    overflow: evOffset > EV_METER_LIMIT,
    formatted: `${sign}${rounded.toFixed(1)} EV`,
  };
}

export function hasCameraShakeRisk(
  shutterSeconds: number,
  equivalentFocalMm: number,
  stabilization: StabilizationMode = 'handheld',
): boolean {
  return calculateCameraShake(
    shutterSeconds,
    equivalentFocalMm,
    'full-frame',
    stabilization,
  ).hasShake;
}

/**
 * Maps shutter speed and subject motion speed (0..10) to a normalized motion-blur
 * trail factor (0..1), pixel streak length, and human-readable motion verdict.
 */
export function calculateMotionBlur(
  shutterSeconds: number,
  subjectMotionSpeed: number = DEFAULT_SUBJECT_MOTION_SPEED,
  equivalentFocalMm?: number,
  stabilization: StabilizationMode = 'handheld',
): MotionBlurResult {
  if (!Number.isFinite(shutterSeconds) || shutterSeconds <= 0) {
    throw new RangeError('shutterSeconds must be a finite positive number.');
  }

  const clampedSpeed = clamp(
    Number.isFinite(subjectMotionSpeed) ? subjectMotionSpeed : 0,
    0,
    10,
  );

  const rawStreak = MOTION_STREAK_CONSTANT * clampedSpeed * shutterSeconds;
  const streakPx = clamp(rawStreak, 0, MAX_MOTION_STREAK_PX);

  const trailFactor =
    clampedSpeed === 0 ? 0 : clamp(1 - Math.exp(-streakPx / 16), 0, 1);

  let label: MotionBlurLabel;
  if (
    clampedSpeed === 0 ||
    (shutterSeconds <= 1 / 500 && streakPx < 1.5) ||
    streakPx < 1.0
  ) {
    label = 'Motion frozen';
  } else if (streakPx < 4.0) {
    label = 'Slight motion blur';
  } else if (streakPx < 18.0) {
    label = 'Noticeable motion blur';
  } else {
    label = 'Heavy motion trails';
  }

  const shake =
    equivalentFocalMm !== undefined
      ? calculateCameraShake(
          shutterSeconds,
          equivalentFocalMm,
          'full-frame',
          stabilization,
        )
      : { hasShake: false, cameraShakeBlurPx: 0 };

  return {
    trailFactor,
    streakPx,
    label,
    cameraShakeWarning: shake.hasShake,
    cameraShakeBlurPx: shake.cameraShakeBlurPx,
  };
}

/**
 * Maps ISO sensitivity to luminance grain opacity (0..0.55) and high-ISO chroma noise.
 */
export function calculateIsoNoise(iso: number): IsoNoiseResult {
  if (!Number.isFinite(iso) || iso <= 0) {
    throw new RangeError('ISO must be a finite positive number.');
  }

  const stopsAboveBase = Math.max(0, Math.log2(iso / 200));
  const noiseAlpha = clamp(
    ISO_NOISE_CONSTANT * stopsAboveBase,
    0,
    MAX_NOISE_ALPHA,
  );

  const chromaStops = iso >= 3200 ? Math.log2(iso / 1600) : 0;
  const chromaNoiseAlpha = clamp(chromaStops * 0.055, 0, 0.22);
  const shadowNoiseMultiplier = clamp(1 + stopsAboveBase * 0.05, 1, 1.35);

  let label: NoiseLabel;
  if (iso <= 400) {
    label = 'Minimal noise';
  } else if (iso <= 1600) {
    label = 'Low grain';
  } else if (iso <= 6400) {
    label = 'Moderate grain';
  } else {
    label = 'Heavy noise';
  }

  return {
    noiseAlpha,
    chromaNoiseAlpha,
    shadowNoiseMultiplier,
    label,
  };
}

export function getExposureVerdict(evOffset: number): ExposureVerdict {
  if (evOffset <= -1.75) {
    return 'Severely Underexposed';
  }
  if (evOffset < -0.45) {
    return 'Underexposed';
  }
  if (evOffset > 1.75) {
    return 'Severely Overexposed';
  }
  if (evOffset > 0.45) {
    return 'Overexposed';
  }
  return 'Balanced exposure';
}

export function generateDiagnosticFeedback(
  settings: CameraSettings,
  scene: SceneSimulationContext = {
    ambientEv: DEFAULT_AMBIENT_EV,
    ambientKelvin: DEFAULT_AMBIENT_KELVIN,
    subjectMotionSpeed: DEFAULT_SUBJECT_MOTION_SPEED,
  },
): DiagnosticFeedback {
  const ambientKelvin = scene.ambientKelvin ?? DEFAULT_AMBIENT_KELVIN;
  const subjectMotionSpeed =
    scene.subjectMotionSpeed ?? DEFAULT_SUBJECT_MOTION_SPEED;
  const stabilization = scene.stabilization ?? 'handheld';
  const isNightSky = scene.isNightSky ?? false;

  const evOffset = calculateEvOffsetFromAmbient(settings, scene.ambientEv);
  const exposure = getExposureVerdict(evOffset);

  const equivalentFocalMm = calculateEquivalentFocalLength(
    settings.focalLengthMm,
    settings.sensorFormat,
  );
  const dof = calculateDepthOfField(
    settings.aperture,
    settings.focalLengthMm,
    settings.sensorFormat,
  );
  const motion = calculateMotionBlur(
    settings.shutterSeconds,
    subjectMotionSpeed,
    equivalentFocalMm,
    stabilization,
  );
  const starTrails = calculateStarTrails(
    settings.shutterSeconds,
    settings.focalLengthMm,
    settings.sensorFormat,
    isNightSky,
  );
  const noise = calculateIsoNoise(settings.iso);
  const wb = calculateWhiteBalanceTint(settings.whiteBalanceK, ambientKelvin);

  const whiteBalanceNote =
    wb.castLabel === 'Neutral' ? null : `${wb.castLabel} white balance`;

  const parts: string[] = [
    exposure,
    dof.summaryPhrase,
    isNightSky && starTrails.hasStarTrails
      ? 'Star trails (exceeds 500 Rule)'
      : motion.label,
    noise.label,
  ];

  if (motion.cameraShakeWarning) {
    parts.push('Camera shake risk');
  }
  if (whiteBalanceNote) {
    parts.push(whiteBalanceNote);
  }

  const hasWarning =
    exposure !== 'Balanced exposure' ||
    motion.cameraShakeWarning ||
    starTrails.hasStarTrails ||
    noise.label === 'Heavy noise';

  return {
    exposure,
    depthOfField: dof.summaryPhrase,
    motion: motion.label,
    noise: noise.label,
    cameraShakeWarning: motion.cameraShakeWarning,
    cameraShakeBlurPx: motion.cameraShakeBlurPx,
    starTrailWarning: starTrails.hasStarTrails,
    starTrailLength: starTrails.starTrailLength,
    whiteBalanceNote,
    tone: hasWarning ? 'warning' : 'balanced',
    summary: parts.join(' · '),
  };
}

export function deriveExposureMetrics(
  settings: CameraSettings,
  scene: SceneSimulationContext = {
    ambientEv: DEFAULT_AMBIENT_EV,
    ambientKelvin: DEFAULT_AMBIENT_KELVIN,
    subjectMotionSpeed: DEFAULT_SUBJECT_MOTION_SPEED,
  },
): DerivedExposureMetrics {
  const subjectMotionSpeed =
    scene.subjectMotionSpeed ?? DEFAULT_SUBJECT_MOTION_SPEED;
  const stabilization = scene.stabilization ?? 'handheld';
  const isNightSky = scene.isNightSky ?? false;

  const evOffset = calculateEvOffsetFromAmbient(settings, scene.ambientEv);
  const equivalentFocalMm = calculateEquivalentFocalLength(
    settings.focalLengthMm,
    settings.sensorFormat,
  );
  const horizontalFovDeg = calculateHorizontalFovDeg(equivalentFocalMm);
  const dof = calculateDepthOfField(
    settings.aperture,
    settings.focalLengthMm,
    settings.sensorFormat,
  );
  const motion = calculateMotionBlur(
    settings.shutterSeconds,
    subjectMotionSpeed,
    equivalentFocalMm,
    stabilization,
  );
  const starTrails = calculateStarTrails(
    settings.shutterSeconds,
    settings.focalLengthMm,
    settings.sensorFormat,
    isNightSky,
  );
  const noise = calculateIsoNoise(settings.iso);
  const diagnostic = generateDiagnosticFeedback(settings, scene);

  return {
    evOffset,
    equivalentFocalMm,
    horizontalFovDeg,
    backgroundBlurPx: dof.blurRadiusPx,
    motionStreakPx: motion.streakPx,
    noiseAlpha: noise.noiseAlpha,
    cameraShakeWarning: motion.cameraShakeWarning,
    cameraShakeBlurPx: motion.cameraShakeBlurPx,
    starTrailLength: starTrails.starTrailLength,
    diagnosticSummary: diagnostic.summary,
  };
}

/**
 * Finds a practical discrete-stop CameraSettings baseline that achieves balanced
 * exposure (~0 EV) for the requested ambient scene EV and light temperature.
 */
export function findBalancedSettingsForScene(
  ambientEv: number = DEFAULT_AMBIENT_EV,
  ambientKelvin: number = DEFAULT_AMBIENT_KELVIN,
  options?: { isNightSky?: boolean },
): CameraSettings {
  const whiteBalanceK = clampKelvin(ambientKelvin);

  // Canonical baseline for default EV 10 Golden Hour scene
  if (Math.abs(ambientEv - DEFAULT_AMBIENT_EV) < 0.01) {
    return {
      ...BASELINE_CAMERA_SETTINGS,
      whiteBalanceK,
    };
  }

  // Canonical Astrophotography baseline for ultra-dark Night Sky (EV -7):
  // 18mm wide angle, f/2.0, 15s (under 500/18 = 27.8s sharp star limit), ISO 3200 (~0 EV)
  if (options?.isNightSky || ambientEv <= -4) {
    return {
      ...BASELINE_CAMERA_SETTINGS,
      aperture: 2.0,
      shutterSeconds: 15,
      iso: 3200,
      whiteBalanceK,
      focalLengthMm: 18,
    };
  }

  // Bright Daylight Beach / Plaza (EV 15): crisp f/8, 1/500s, ISO 100 (~0.03 EV)
  if (ambientEv >= 14.5) {
    return {
      ...BASELINE_CAMERA_SETTINGS,
      aperture: 8.0,
      shutterSeconds: 1 / 500,
      iso: 100,
      whiteBalanceK,
      focalLengthMm: 35,
    };
  }

  // Evaluate practical discrete combinations favoring low ISO, safe handheld shutter, and balanced EV
  let bestTriangle: ExposureTriangle = {
    aperture: BASELINE_CAMERA_SETTINGS.aperture,
    shutterSeconds: BASELINE_CAMERA_SETTINGS.shutterSeconds,
    iso: BASELINE_CAMERA_SETTINGS.iso,
  };
  let bestScore = Number.POSITIVE_INFINITY;

  for (const aperture of APERTURE_STOPS) {
    for (const shutterSeconds of SHUTTER_SPEED_SECONDS) {
      for (const iso of ISO_STOPS) {
        const evError = Math.abs(
          calculateEvOffsetFromAmbient({ aperture, shutterSeconds, iso }, ambientEv),
        );
        const isoPenalty = Math.log2(iso / 100) * 0.08;
        const shakePenalty = shutterSeconds > 1 / 60 ? 0.35 : 0;
        const aperturePenalty = Math.abs(Math.log2(aperture / 4.0)) * 0.06;
        const score = evError * 10 + isoPenalty + shakePenalty + aperturePenalty;

        if (score < bestScore) {
          bestScore = score;
          bestTriangle = { aperture, shutterSeconds, iso };
        }
      }
    }
  }

  return {
    ...BASELINE_CAMERA_SETTINGS,
    ...bestTriangle,
    whiteBalanceK,
  };
}
