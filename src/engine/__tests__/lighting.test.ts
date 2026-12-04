import { describe, expect, it } from 'vitest';
import { getLightingPreset, LIGHTING_PRESETS } from '../../data';
import {
  calculateBackdropEmissiveIntensity,
  calculateBackdropLightIntensity,
  calculateBackdropSceneHex,
  calculateLightColorHex,
  calculateLightIntensity,
  calculateLightPosition3D,
  calculateSpotBeamParams,
  detectStudioLightingPattern,
  isHighKeySilhouetteSetup,
  sanitizeHexColor,
  STUDIO_SUBJECT_EYE_HEIGHT_M,
} from '../index';

describe('src/engine/lighting — 3D coordinates, inverse-square falloff, gels, backdrop, and pattern detection', () => {
  it('converts polar studio coordinates to exact 3D world positions', () => {
    // 0° front camera axis, 0° elevation, 2m => [0, eyeHeight, +2]
    const [fx, fy, fz] = calculateLightPosition3D(0, 0, 2.0);
    expect(fx).toBeCloseTo(0, 4);
    expect(fy).toBeCloseTo(STUDIO_SUBJECT_EYE_HEIGHT_M, 4);
    expect(fz).toBeCloseTo(2.0, 4);

    // +90° side right => [+2, eyeHeight, 0]
    const [rx, ry, rz] = calculateLightPosition3D(90, 0, 2.0);
    expect(rx).toBeCloseTo(2.0, 4);
    expect(ry).toBeCloseTo(STUDIO_SUBJECT_EYE_HEIGHT_M, 4);
    expect(rz).toBeCloseTo(0, 4);

    // 180° directly behind subject => [0, eyeHeight, -2]
    const [bx, , bz] = calculateLightPosition3D(180, 0, 2.0);
    expect(bx).toBeCloseTo(0, 4);
    expect(bz).toBeCloseTo(-2.0, 4);

    // Positive elevation lifts y above subject eye level
    const [, highY] = calculateLightPosition3D(45, 45, 2.0);
    expect(highY).toBeGreaterThan(STUDIO_SUBJECT_EYE_HEIGHT_M + 1.0);
  });

  it('scales spotlight intensity by exposure stops and inverse-square distance', () => {
    const base = calculateLightIntensity(0, 2.0);
    const plusOneStop = calculateLightIntensity(1, 2.0);
    const halfDistance = calculateLightIntensity(0, 1.0);

    expect(plusOneStop / base).toBeCloseTo(2, 4);
    // Halving distance quadruples intensity (1 / d^2)
    expect(halfDistance / base).toBeCloseTo(4, 4);
  });

  it('maps softness to spotlight penumbra/beam angle and computes Kelvin + gel hex colors', () => {
    const hard = calculateSpotBeamParams(0);
    const soft = calculateSpotBeamParams(1);

    expect(soft.penumbra).toBeGreaterThan(hard.penumbra);
    expect(soft.angleRad).toBeGreaterThan(hard.angleRad);
    expect(soft.softboxScale).toBeGreaterThan(hard.softboxScale);

    const warmHex = calculateLightColorHex(3200, '#FFFFFF');
    const coolGelHex = calculateLightColorHex(5500, '#74B9FF');
    expect(warmHex).toMatch(/^#[0-9A-F]{6}$/);
    expect(coolGelHex).toMatch(/^#[0-9A-F]{6}$/);
    expect(warmHex).not.toBe(coolGelHex);
  });

  it('computes backdrop glow/wash intensity, sanitizes hex colors, and identifies silhouette rigs', () => {
    expect(sanitizeHexColor('#fda4af')).toBe('#FDA4AF');
    expect(sanitizeHexColor('fff')).toBe('#FFFFFF');
    expect(sanitizeHexColor('invalid', '#141619')).toBe('#141619');

    expect(calculateBackdropEmissiveIntensity(0)).toBe(0);
    expect(calculateBackdropEmissiveIntensity(2.5)).toBeGreaterThan(
      calculateBackdropEmissiveIntensity(1.0),
    );
    expect(calculateBackdropLightIntensity(0)).toBe(0);
    expect(calculateBackdropLightIntensity(2.5)).toBeGreaterThan(40);
    expect(calculateBackdropSceneHex('#FFFFFF', 2.2)).toBe('#FFFFFF');

    const silPreset = getLightingPreset('high-key-silhouette');
    expect(isHighKeySilhouetteSetup(silPreset.lights, silPreset.backdrop)).toBe(
      true,
    );
    const remPreset = getLightingPreset('rembrandt');
    expect(isHighKeySilhouetteSetup(remPreset.lights, remPreset.backdrop)).toBe(
      false,
    );
  });

  it('detects all 10 classic and modern studio lighting patterns accurately from presets', () => {
    expect(LIGHTING_PRESETS).toHaveLength(10);

    const expected: ReadonlyArray<[Parameters<typeof getLightingPreset>[0], string]> = [
      ['rembrandt', 'Rembrandt'],
      ['butterfly', 'Butterfly / Paramount'],
      ['split', 'Split'],
      ['loop', 'Loop'],
      ['rim-backlight', 'Rim Backlight'],
      ['high-key-silhouette', 'High-Key Silhouette'],
      ['high-key-bright', 'High-Key Bright Studio'],
      ['clamshell-beauty', 'Clamshell Beauty'],
      ['low-key-dramatic', 'Low-Key Dramatic'],
      ['dual-gel-editorial', 'Dual-Gel Editorial'],
    ];

    for (const [presetId, expectedName] of expected) {
      const preset = getLightingPreset(presetId);
      expect(
        detectStudioLightingPattern(preset.lights, preset.backdrop).name,
      ).toBe(expectedName);
    }
  });
});
