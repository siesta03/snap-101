import { describe, expect, it } from 'vitest';
import {
  BASELINE_CAMERA_SETTINGS,
  calculateEquivalentFocalLength,
  calculateEvOffset,
  calculateHorizontalFovDeg,
  formatAperture,
  formatShutterSpeed,
  getCropFactor,
} from './index';

describe('src/engine optical math', () => {
  it('computes crop factors and 35mm-equivalent focal lengths', () => {
    expect(getCropFactor('full-frame')).toBe(1.0);
    expect(getCropFactor('apsc-1.5')).toBe(1.5);
    expect(getCropFactor('apsc-1.6')).toBe(1.6);

    expect(calculateEquivalentFocalLength(50, 'full-frame')).toBe(50);
    expect(calculateEquivalentFocalLength(50, 'apsc-1.5')).toBe(75);
    expect(calculateEquivalentFocalLength(50, 'apsc-1.6')).toBe(80);
  });

  it('computes horizontal field of view for a 36mm reference sensor', () => {
    expect(calculateHorizontalFovDeg(50)).toBeCloseTo(39.6, 1);
    expect(calculateHorizontalFovDeg(24)).toBeCloseTo(73.74, 1);
    expect(calculateHorizontalFovDeg(200)).toBeCloseTo(10.29, 1);
  });

  it('maintains exposure triangle reciprocity in EV offset calculations', () => {
    const baseline = {
      aperture: BASELINE_CAMERA_SETTINGS.aperture,
      shutterSeconds: BASELINE_CAMERA_SETTINGS.shutterSeconds,
      iso: BASELINE_CAMERA_SETTINGS.iso,
    };

    expect(calculateEvOffset(baseline, baseline)).toBeCloseTo(0, 6);

    // Doubling ISO adds +1 EV
    expect(
      calculateEvOffset({ ...baseline, iso: baseline.iso * 2 }, baseline),
    ).toBeCloseTo(1, 6);

    // Stopping down 1 stop (f/2.8 -> f/4.0) while slowing shutter 1 stop (1/250 -> 1/125) stays balanced
    expect(
      calculateEvOffset(
        { aperture: 4.0, shutterSeconds: 1 / 125, iso: baseline.iso },
        baseline,
      ),
    ).toBeCloseTo(0, 1);
  });

  it('formats photographic stop labels cleanly', () => {
    expect(formatAperture(2.8)).toBe('f/2.8');
    expect(formatAperture(11)).toBe('f/11');
    expect(formatShutterSpeed(1 / 250)).toBe('1/250s');
    expect(formatShutterSpeed(5)).toBe('5s');
  });
});
