export type AppTabId =
  | 'simulator'
  | 'knowledge'
  | 'framing'
  | 'posing'
  | 'lighting';

export type ShootingMode = 'M' | 'Av' | 'Tv';
export type SensorFormat = 'full-frame' | 'apsc-1.5' | 'apsc-1.6';
export type StabilizationMode = 'handheld' | 'tripod';
export type FocusPlane = 'foreground' | 'subject' | 'midground' | 'background';

export interface FocusPoint {
  x: number; // normalized 0..1 left-to-right
  y: number; // normalized 0..1 top-to-bottom
}

export interface CameraSettings {
  aperture: number; // e.g., 2.8
  shutterSeconds: number; // e.g., 1 / 250 = 0.004
  iso: number; // e.g., 200
  whiteBalanceK: number; // Kelvin, e.g., 5500
  focalLengthMm: number; // e.g., 50
  sensorFormat: SensorFormat;
  mode: ShootingMode;
}

export interface SceneBaseline {
  id: string;
  name: string;
  description: string;
  ambientEv: number;
  ambientKelvin: number;
  baselineSettings: Pick<CameraSettings, 'aperture' | 'shutterSeconds' | 'iso'>;
  subjectMotionSpeed: number; // 0 (static) to 10 (fast sprint/vehicle)
  layers: {
    backgroundUrl: string;
    subjectUrl: string;
    movingElementUrl?: string;
  };
}

export interface DerivedExposureMetrics {
  evOffset: number; // Stops from balanced 0.0
  equivalentFocalMm: number; // focalLengthMm * cropFactor
  horizontalFovDeg: number;
  backgroundBlurPx: number;
  motionStreakPx: number;
  noiseAlpha: number;
  cameraShakeWarning: boolean;
  cameraShakeBlurPx: number;
  starTrailLength: number;
  diagnosticSummary: string;
}

export type CompositionGuideType =
  | 'none'
  | 'rule-of-thirds'
  | 'golden-ratio'
  | 'fibonacci-spiral'
  | 'diagonal-triangles'
  | 'center-symmetry'
  | 'portrait-headroom';

export type AspectRatioPreset = '3:2' | '4:5' | '16:9' | '1:1' | '9:16';

export type StudioSubjectId = 'bust' | 'product' | 'reflective';

export interface StudioBackdropSettings {
  colorHex: string; // '#FFFFFF', '#141619', etc.
  brightness: number; // 0.0 (unlit) to 2.5 (high-key blown out)
}

export interface StudioLight {
  id: string;
  name: string;
  role: 'key' | 'fill' | 'rim' | 'background';
  enabled: boolean;
  angleDeg: number; // -180 to 180 around subject (0 = camera front)
  elevationDeg: number; // -30 to 90
  distanceM: number; // 0.5 to 5.0 meters
  powerStops: number; // relative output -3 to +3
  softness: number; // 0 (hard bare/snoot) to 1 (soft diffuser/softbox)
  kelvin: number; // 2500 to 9000K
  modifier: 'bare' | 'softbox' | 'umbrella' | 'snoot';
  gelColorHex: string; // '#FFFFFF' for neutral
}

export type PoseDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type PoseEnvironment = 'studio' | 'outdoor';

export type PoseDisplayMode = 'silhouette' | 'photo' | 'overlay';

export type PoseCategory =
  | 'solo-portrait'
  | 'couple'
  | 'graduation'
  | 'editorial';

export type PoseSilhouetteId =
  | 'solo-weight-shift'
  | 'solo-over-shoulder'
  | 'solo-wall-lean'
  | 'solo-golden-walk'
  | 'couple-forehead-close'
  | 'couple-studio-stool'
  | 'couple-walk-glance'
  | 'couple-seated-wrap'
  | 'grad-scroll-diagonal'
  | 'grad-studio-chair'
  | 'grad-cap-toss'
  | 'grad-stole-step'
  | 'editorial-triangle-power'
  | 'editorial-jawline-frame'
  | 'editorial-seated-lean'
  | 'editorial-archway-stride';

export interface PoseReference {
  id: string;
  slug: string;
  title: string;
  environment: PoseEnvironment;
  subjectCount: 'solo' | 'couple' | 'group';
  category: PoseCategory;
  difficulty: PoseDifficulty;
  framing: 'close-up' | 'waist-up' | 'full-body' | 'seated';
  silhouetteId: PoseSilhouetteId;
  silhouetteSvgPath: string;
  photoUrl?: string;
  photoFocalPoint?: string;
  environmentTips: readonly string[];
  directorCues: [string, string, string];
  whyItWorks: string;
  mistakeVsFix: {
    mistake: string;
    fix: string;
  };
  recommendedFocalMm: [number, number];
  recommendedLens: string;
  cameraAngle: string;
}
