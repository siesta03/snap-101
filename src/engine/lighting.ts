import type {
  StudioBackdropSettings,
  StudioLight,
} from '../types/photography';
import { clamp } from './constants';
import { clampKelvin, kelvinToRgb } from './whiteBalance';

export const STUDIO_SUBJECT_EYE_HEIGHT_M = 1.45;
export const STUDIO_MIN_DISTANCE_M = 0.8;
export const STUDIO_MAX_DISTANCE_M = 3.5;
export const STUDIO_MIN_ELEVATION_DEG = -15;
export const STUDIO_MAX_ELEVATION_DEG = 75;
export const STUDIO_MIN_POWER_STOPS = -3;
export const STUDIO_MAX_POWER_STOPS = 3;
export const STUDIO_MIN_BACKDROP_BRIGHTNESS = 0;
export const STUDIO_MAX_BACKDROP_BRIGHTNESS = 2.5;

const REFERENCE_LIGHT_DISTANCE_M = 2.0;
const BASE_SPOTLIGHT_INTENSITY = 28;
const MAX_BACKDROP_LIGHT_INTENSITY = 48;

export type StudioLightingPatternName =
  | 'Rembrandt'
  | 'Butterfly / Paramount'
  | 'Split'
  | 'Loop'
  | 'Rim Backlight'
  | 'High-Key Silhouette'
  | 'High-Key Bright Studio'
  | 'Clamshell Beauty'
  | 'Low-Key Dramatic'
  | 'Dual-Gel Editorial'
  | 'Custom Studio Rig';

export interface StudioPatternDetection {
  name: StudioLightingPatternName;
  description: string;
}

export interface SpotBeamParams {
  penumbra: number; // 0.08..0.95
  angleRad: number; // 0.36..0.92 rad
  softboxScale: number; // visual diffuser scale
}

export function normalizeAngleDeg(angleDeg: number): number {
  if (!Number.isFinite(angleDeg)) {
    return 0;
  }
  let normalized = (((angleDeg + 180) % 360) + 360) % 360 - 180;
  if (normalized === -180 && angleDeg > 0) {
    normalized = 180;
  }
  return Math.round(normalized);
}

export function sanitizeHexColor(hex: string, fallback = '#141619'): string {
  const cleaned = hex.replace(/^#/, '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  return fallback.toUpperCase();
}

/**
 * Converts studio polar coordinates to Three.js world [x, y, z] meters
 * centered around the portrait bust's eye level (y = 1.45m).
 *
 * Coordinate convention:
 * - angleDeg = 0°   => directly in front of subject (camera axis, +Z)
 * - angleDeg = +90° => camera right (+X)
 * - angleDeg = -90° => camera left (-X)
 * - angleDeg = ±180° => directly behind subject (-Z)
 */
export function calculateLightPosition3D(
  angleDeg: number,
  elevationDeg: number,
  distanceM: number,
): [number, number, number] {
  const safeDist = clamp(
    Number.isFinite(distanceM) ? distanceM : REFERENCE_LIGHT_DISTANCE_M,
    STUDIO_MIN_DISTANCE_M,
    STUDIO_MAX_DISTANCE_M,
  );
  const safeElev = clamp(
    Number.isFinite(elevationDeg) ? elevationDeg : 0,
    STUDIO_MIN_ELEVATION_DEG,
    STUDIO_MAX_ELEVATION_DEG,
  );

  const azRad = (angleDeg * Math.PI) / 180;
  const elRad = (safeElev * Math.PI) / 180;

  const horiz = safeDist * Math.cos(elRad);
  const x = horiz * Math.sin(azRad);
  const z = horiz * Math.cos(azRad);
  const y = Math.max(
    0.25,
    STUDIO_SUBJECT_EYE_HEIGHT_M + safeDist * Math.sin(elRad),
  );

  return [x, y, z];
}

/**
 * Computes Three.js physical spotlight candela-equivalent intensity incorporating
 * relative power stops (2^stops) and inverse-square distance falloff.
 */
export function calculateLightIntensity(
  powerStops: number,
  distanceM: number,
): number {
  const safeStops = clamp(
    Number.isFinite(powerStops) ? powerStops : 0,
    STUDIO_MIN_POWER_STOPS,
    STUDIO_MAX_POWER_STOPS,
  );
  const safeDist = clamp(
    Number.isFinite(distanceM) ? distanceM : REFERENCE_LIGHT_DISTANCE_M,
    STUDIO_MIN_DISTANCE_M,
    STUDIO_MAX_DISTANCE_M,
  );

  const stopMultiplier = Math.pow(2, safeStops);
  const inverseSquareFactor =
    (REFERENCE_LIGHT_DISTANCE_M * REFERENCE_LIGHT_DISTANCE_M) /
    (safeDist * safeDist);

  return BASE_SPOTLIGHT_INTENSITY * stopMultiplier * inverseSquareFactor;
}

export function calculateSpotBeamParams(softness: number): SpotBeamParams {
  const s = clamp(Number.isFinite(softness) ? softness : 0.5, 0, 1);
  return {
    penumbra: 0.08 + s * 0.87,
    angleRad: 0.36 + s * 0.54,
    softboxScale: 0.55 + s * 0.85,
  };
}

function parseHexColor(hex: string): { r: number; g: number; b: number } {
  const cleaned = sanitizeHexColor(hex, '#FFFFFF').slice(1);
  return {
    r: parseInt(cleaned.slice(0, 2), 16) / 255,
    g: parseInt(cleaned.slice(2, 4), 16) / 255,
    b: parseInt(cleaned.slice(4, 6), 16) / 255,
  };
}

function toHexByte(normalized: number): string {
  return Math.round(clamp(normalized, 0, 1) * 255)
    .toString(16)
    .padStart(2, '0');
}

/**
 * Multiplies Planckian Kelvin light color by an optional color gel hex
 * (`#FFFFFF` for neutral white) to produce the final studio lamp hex color.
 */
export function calculateLightColorHex(
  kelvin: number,
  gelColorHex = '#FFFFFF',
): string {
  const safeK = clampKelvin(kelvin);
  const kelvinRgb = kelvinToRgb(safeK);
  const gelRgb = parseHexColor(gelColorHex);

  const r = kelvinRgb.r * gelRgb.r;
  const g = kelvinRgb.g * gelRgb.g;
  const b = kelvinRgb.b * gelRgb.b;

  // Preserve peak brilliance so colored gels stay luminous rather than muddy
  const maxChannel = Math.max(r, g, b, 0.001);
  const boost = Math.min(1 / maxChannel, 1.35);

  return `#${toHexByte(r * boost)}${toHexByte(g * boost)}${toHexByte(b * boost)}`.toUpperCase();
}

/**
 * Maps backdrop brightness (0..2.5) to cyclorama emissive radiance so users
 * can blow out pure high-key white or luminous colored sweeps cleanly.
 */
export function calculateBackdropEmissiveIntensity(brightness: number): number {
  const safe = clamp(
    Number.isFinite(brightness) ? brightness : 0,
    STUDIO_MIN_BACKDROP_BRIGHTNESS,
    STUDIO_MAX_BACKDROP_BRIGHTNESS,
  );
  return Number((safe * 0.82).toFixed(3));
}

/**
 * Maps backdrop brightness (0..2.5) to the dedicated rear studio backdrop wash
 * spotlight intensity aimed strictly at the cyclorama wall behind the subject.
 */
export function calculateBackdropLightIntensity(brightness: number): number {
  const safe = clamp(
    Number.isFinite(brightness) ? brightness : 0,
    STUDIO_MIN_BACKDROP_BRIGHTNESS,
    STUDIO_MAX_BACKDROP_BRIGHTNESS,
  );
  return Number(
    ((safe / STUDIO_MAX_BACKDROP_BRIGHTNESS) * MAX_BACKDROP_LIGHT_INTENSITY).toFixed(2),
  );
}

/**
 * Computes the WebGL scene background / fog hex tint matching the lit cyclorama
 * so viewport edges blend seamlessly with bright white, colored, or darkroom sweeps.
 */
export function calculateBackdropSceneHex(
  colorHex: string,
  brightness: number,
): string {
  const rgb = parseHexColor(colorHex);
  const safe = clamp(
    Number.isFinite(brightness) ? brightness : 0,
    STUDIO_MIN_BACKDROP_BRIGHTNESS,
    STUDIO_MAX_BACKDROP_BRIGHTNESS,
  );
  // Scale smoothly from subtle unlit darkroom floor (0.14) up to full luminous color (1.0+)
  const gain = clamp(0.14 + safe * 0.56, 0.14, 1.15);
  return `#${toHexByte(rgb.r * gain)}${toHexByte(rgb.g * gain)}${toHexByte(rgb.b * gain)}`.toUpperCase();
}

/**
 * Returns true when front-facing subject lights are off/very dim while the
 * studio backdrop is strongly backlit — producing a crisp silhouette.
 */
export function isHighKeySilhouetteSetup(
  lights: readonly StudioLight[],
  backdrop: StudioBackdropSettings,
): boolean {
  if (backdrop.brightness < 1.4) {
    return false;
  }
  const hasActiveFrontLight = lights.some(
    (light) =>
      light.enabled &&
      Math.abs(light.angleDeg) < 110 &&
      light.powerStops > -2.5,
  );
  return !hasActiveFrontLight;
}

/**
 * Detects classic and modern studio lighting setups from active light geometry and backdrop state.
 */
export function detectStudioLightingPattern(
  lights: readonly StudioLight[],
  backdrop?: StudioBackdropSettings,
): StudioPatternDetection {
  const key = lights.find((l) => l.role === 'key' && l.enabled);
  const fill = lights.find((l) => l.role === 'fill' && l.enabled);
  const rim = lights.find((l) => l.role === 'rim' && l.enabled);

  // 1. High-Key Silhouette: front lights off against bright backlit cyclorama
  if (backdrop && isHighKeySilhouetteSetup(lights, backdrop)) {
    return {
      name: 'High-Key Silhouette',
      description:
        'Front lights are switched off against a brightly blown-out cyclorama, carving a crisp dark graphic silhouette.',
    };
  }

  // 2. Dual-Gel Editorial: active Key paired with a contrasting colored gel on Fill or Rim
  if (key) {
    const enabledColoredGels = new Set(
      lights
        .filter((l) => l.enabled)
        .map((l) => sanitizeHexColor(l.gelColorHex, '#FFFFFF'))
        .filter((hex) => hex !== '#FFFFFF'),
    );
    if (enabledColoredGels.size >= 2) {
      return {
        name: 'Dual-Gel Editorial',
        description:
          'Split complementary color gels wrap opposing planes of the subject for bold fashion and music-editorial mood.',
      };
    }
  }

  // 3. Rim Backlight when rear Rim dominates (Key off or noticeably dimmer behind subject)
  if (
    rim &&
    Math.abs(rim.angleDeg) >= 120 &&
    (!key || rim.powerStops - key.powerStops >= 1.2)
  ) {
    return {
      name: 'Rim Backlight',
      description:
        'Dramatic rear light carves glowing edge separation around hair and shoulders against a dark studio sweep.',
    };
  }

  if (!key) {
    return {
      name: 'Custom Studio Rig',
      description:
        'Enable the Key Light, boost the backdrop for a silhouette, or choose a studio preset to shape shadows.',
    };
  }

  const absAngle = Math.abs(key.angleDeg);
  const elev = key.elevationDeg;

  // 4. Clamshell Beauty: centered high Key + strong lower front Fill directly underneath
  if (
    fill &&
    absAngle <= 18 &&
    elev >= 24 &&
    Math.abs(fill.angleDeg) <= 20 &&
    fill.elevationDeg <= -4 &&
    fill.powerStops >= -0.6
  ) {
    return {
      name: 'Clamshell Beauty',
      description:
        'High centered key paired with an upward lower fill wraps soft light evenly to minimize chin and under-eye shadows.',
    };
  }

  // 5. High-Key Bright Studio: blown-out bright backdrop + soft front key & balanced fill
  if (
    backdrop &&
    backdrop.brightness >= 1.4 &&
    fill &&
    absAngle <= 45 &&
    key.softness >= 0.7 &&
    fill.softness >= 0.7 &&
    fill.powerStops >= -0.8
  ) {
    return {
      name: 'High-Key Bright Studio',
      description:
        'Bright white cyclorama paired with soft front key and generous fill delivers clean, airy commercial polish.',
    };
  }

  // 6. Low-Key Dramatic (Chiaroscuro): dark backdrop + single hard side key with zero fill/rim
  if (
    (!backdrop || backdrop.brightness <= 0.35) &&
    !fill &&
    !rim &&
    key.softness <= 0.3 &&
    absAngle >= 55 &&
    absAngle <= 85
  ) {
    return {
      name: 'Low-Key Dramatic',
      description:
        'Single hard off-axis key with zero fill plunges the shadow side into deep chiaroscuro contrast.',
    };
  }

  if (absAngle <= 15 && elev >= 26) {
    return {
      name: 'Butterfly / Paramount',
      description:
        'Centered high key light casts a symmetrical butterfly shadow directly under the nose and sculpts cheekbones.',
    };
  }

  if (absAngle >= 20 && absAngle <= 38 && elev >= 18 && elev <= 50) {
    return {
      name: 'Loop',
      description:
        'Moderately angled key light creates a small downward shadow loop beside the nose—versatile and flattering.',
    };
  }

  if (absAngle > 38 && absAngle <= 65 && elev >= 22 && elev <= 58) {
    return {
      name: 'Rembrandt',
      description:
        '45° elevated key light leaves an iconic inverted triangle of light on the shadow-side cheek.',
    };
  }

  if (absAngle >= 75 && absAngle <= 105 && Math.abs(elev) <= 28) {
    return {
      name: 'Split',
      description:
        'Side-on 90° key light bisects the face cleanly into dramatic half-lit and half-shadow planes.',
    };
  }

  return {
    name: 'Custom Studio Rig',
    description:
      'Custom lighting geometry—drag lights on the floorplan or adjust orbit, height, and backdrop glow to explore shadow wrap.',
  };
}
