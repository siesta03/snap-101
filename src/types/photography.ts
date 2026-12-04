export type AppTabId = 'simulator' | 'knowledge' | 'framing' | 'posing';

export type ShootingMode = 'M' | 'Av' | 'Tv';
export type SensorFormat = 'full-frame' | 'apsc-1.5' | 'apsc-1.6';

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
  diagnosticSummary: string;
}

export type CompositionGuideType =
  | 'none'
  | 'rule-of-thirds'
  | 'golden-ratio'
  | 'fibonacci-spiral'
  | 'diagonal-triangles'
  | 'portrait-headroom';

export type AspectRatioPreset = '3:2' | '4:5' | '16:9' | '1:1' | '9:16';

export interface StudioLight {
  id: string;
  role: 'key' | 'fill' | 'rim' | 'background';
  enabled: boolean;
  angleDeg: number; // -180 to 180 around subject (0 = camera front)
  elevationDeg: number; // -30 to 90
  distanceM: number; // 0.5 to 5.0 meters
  powerStops: number; // relative output -3 to +3
  modifier: 'bare' | 'softbox' | 'umbrella' | 'snoot';
  gelColorHex: string; // '#FFFFFF' for neutral
}

export interface PoseReference {
  id: string;
  title: string;
  subjectCount: 'solo' | 'couple' | 'group';
  category: 'portrait' | 'graduation' | 'editorial' | 'candid' | 'sports';
  framing: 'close-up' | 'waist-up' | 'full-body' | 'seated';
  silhouetteSvgPath: string;
  directorCues: string[];
  whyItWorks: string;
  mistakeVsFix: {
    mistake: string;
    fix: string;
  };
  recommendedFocalMm: [number, number];
  cameraAngle: 'low' | 'eye-level' | 'slightly-high';
}
