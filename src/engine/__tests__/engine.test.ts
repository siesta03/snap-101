import { beforeEach, describe, expect, it } from 'vitest';
import {
  APERTURE_STOPS,
  BASELINE_CAMERA_SETTINGS,
  calculateAllPlaneBlurs,
  calculateBackgroundBlurPx,
  calculateCameraEv100,
  calculateCameraShake,
  calculateDepthOfField,
  calculateEquivalentFocalLength,
  calculateEvOffset,
  calculateEvOffsetFromAmbient,
  calculateExposureBrightness,
  calculateHorizontalFovDeg,
  calculateIsoNoise,
  calculateLensCompression,
  calculateMotionBlur,
  calculatePlaneBlurPx,
  calculateStarTrails,
  calculateWhiteBalanceTint,
  clampKelvin,
  DEFAULT_AMBIENT_EV,
  DEFAULT_AMBIENT_KELVIN,
  deriveExposureMetrics,
  FOCAL_LENGTH_STOPS_MM,
  formatAperture,
  formatShutterSpeed,
  generateDiagnosticFeedback,
  getCropFactor,
  getDepthOfFieldLabel,
  getEvMeterReading,
  hasCameraShakeRisk,
  ISO_STOPS,
  kelvinToRgb,
  MAX_BACKGROUND_BLUR_PX,
  MAX_CAMERA_SHAKE_BLUR_PX,
  MAX_NOISE_ALPHA,
  MAX_STAR_TRAIL_LENGTH_PX,
  resolveFocusPlaneFromPoint,
  SHUTTER_SPEED_SECONDS,
  WHITE_BALANCE_MAX_K,
  WHITE_BALANCE_MIN_K,
} from '../index';
import { useCameraStore } from '../../store';

describe('src/engine/exposure — EV triangle, motion blur, ISO noise, and diagnostics', () => {
  it('computes standard EV100 and relative EV offset from ambient scene EV', () => {
    // Sunny 16 reference: f/16, 1/125s, ISO 100 => ~EV 15
    expect(
      calculateCameraEv100({
        aperture: 16,
        shutterSeconds: 1 / 125,
        iso: 100,
      }),
    ).toBeCloseTo(15, 1);

    // Baseline f/2.8, 1/250s, ISO 200 is balanced around EV 10
    const baseOffset = calculateEvOffsetFromAmbient(
      BASELINE_CAMERA_SETTINGS,
      DEFAULT_AMBIENT_EV,
    );
    expect(Math.abs(baseOffset)).toBeLessThan(0.1);

    // Doubling ISO increases EV offset by +1 stop
    const higherIsoOffset = calculateEvOffsetFromAmbient(
      { ...BASELINE_CAMERA_SETTINGS, iso: 400 },
      DEFAULT_AMBIENT_EV,
    );
    expect(higherIsoOffset - baseOffset).toBeCloseTo(1, 5);

    // Slowing shutter by 1 stop (1/250s -> 1/125s) increases EV offset by +1 stop
    const slowerShutterOffset = calculateEvOffsetFromAmbient(
      { ...BASELINE_CAMERA_SETTINGS, shutterSeconds: 1 / 125 },
      DEFAULT_AMBIENT_EV,
    );
    expect(slowerShutterOffset - baseOffset).toBeCloseTo(1, 5);

    // Stopping down aperture by 1 stop (f/2.8 -> f/4.0) decreases EV offset by ~1 stop
    const smallerApertureOffset = calculateEvOffsetFromAmbient(
      { ...BASELINE_CAMERA_SETTINGS, aperture: 4.0 },
      DEFAULT_AMBIENT_EV,
    );
    expect(smallerApertureOffset - baseOffset).toBeCloseTo(-1, 1);

    // Increasing ambient scene brightness by +2 EV shifts exposure +2 stops brighter
    const brighterSceneOffset = calculateEvOffsetFromAmbient(
      BASELINE_CAMERA_SETTINGS,
      DEFAULT_AMBIENT_EV + 2,
    );
    expect(brighterSceneOffset - baseOffset).toBeCloseTo(2, 5);
  });

  it('maintains reciprocity between exposure triangle parameters', () => {
    const baseline = {
      aperture: 2.8,
      shutterSeconds: 1 / 250,
      iso: 200,
    };

    expect(calculateEvOffset(baseline, baseline)).toBeCloseTo(0, 6);

    // Stop down 1 stop (f/2.8 -> f/4) and slow shutter 1 stop (1/250 -> 1/125) => balanced
    expect(
      calculateEvOffset(
        { aperture: 4.0, shutterSeconds: 1 / 125, iso: 200 },
        baseline,
      ),
    ).toBeCloseTo(0, 1);

    // Stop down 2 stops (f/2.8 -> f/5.6) and raise ISO 2 stops (200 -> 800) => balanced
    expect(
      calculateEvOffset(
        { aperture: 5.6, shutterSeconds: 1 / 250, iso: 800 },
        baseline,
      ),
    ).toBeCloseTo(0, 5);
  });

  it('maps EV offset to a monotonic filmic brightness multiplier and clamped meter', () => {
    expect(calculateExposureBrightness(0)).toBe(1);
    expect(calculateExposureBrightness(-2)).toBeCloseTo(0.25, 4);
    expect(calculateExposureBrightness(1)).toBeGreaterThan(1);
    expect(calculateExposureBrightness(3)).toBeGreaterThan(
      calculateExposureBrightness(1),
    );
    // Highlight shoulder stays smoothly bounded even under extreme overexposure
    expect(calculateExposureBrightness(8)).toBeLessThan(3.2);

    expect(getEvMeterReading(0.02)).toMatchObject({
      clampedEv: 0.02,
      underflow: false,
      overflow: false,
      formatted: '0.0 EV',
    });
    expect(getEvMeterReading(-4.2)).toMatchObject({
      clampedEv: -3,
      underflow: true,
      overflow: false,
      formatted: '-4.2 EV',
    });
    expect(getEvMeterReading(3.8)).toMatchObject({
      clampedEv: 3,
      underflow: false,
      overflow: true,
      formatted: '+3.8 EV',
    });
  });

  it('maps shutter speed to motion-blur trail factor and detects camera shake risk', () => {
    const frozen = calculateMotionBlur(1 / 1000, 5, 50);
    const moderate = calculateMotionBlur(1 / 60, 5, 50);
    const heavy = calculateMotionBlur(1 / 4, 5, 50);

    expect(frozen.label).toBe('Motion frozen');
    expect(frozen.trailFactor).toBeLessThan(0.05);
    expect(frozen.cameraShakeWarning).toBe(false);

    expect(moderate.trailFactor).toBeGreaterThan(frozen.trailFactor);
    expect(moderate.streakPx).toBeGreaterThan(frozen.streakPx);
    expect(moderate.label).toBe('Noticeable motion blur');

    expect(heavy.trailFactor).toBeGreaterThan(moderate.trailFactor);
    expect(heavy.trailFactor).toBeLessThanOrEqual(1);
    expect(heavy.label).toBe('Heavy motion trails');
    expect(heavy.cameraShakeWarning).toBe(true);

    // Static subject produces zero motion trail even with a slow shutter
    const staticScene = calculateMotionBlur(1, 0, 50);
    expect(staticScene.trailFactor).toBe(0);
    expect(staticScene.streakPx).toBe(0);
    expect(staticScene.label).toBe('Motion frozen');

    // Reciprocal rule: t > 1 / f_eq triggers camera shake risk
    expect(hasCameraShakeRisk(1 / 60, 50)).toBe(false);
    expect(hasCameraShakeRisk(1 / 30, 50)).toBe(true);
    expect(hasCameraShakeRisk(1 / 60, 85)).toBe(true);
  });

  it('maps ISO to logarithmic luminance grain opacity and high-ISO chroma noise', () => {
    const iso100 = calculateIsoNoise(100);
    const iso200 = calculateIsoNoise(200);
    const iso800 = calculateIsoNoise(800);
    const iso3200 = calculateIsoNoise(3200);
    const iso25600 = calculateIsoNoise(25600);

    expect(iso100.noiseAlpha).toBe(0);
    expect(iso200.noiseAlpha).toBe(0);
    expect(iso200.label).toBe('Minimal noise');
    expect(iso800.chromaNoiseAlpha).toBe(0);

    expect(iso800.noiseAlpha).toBeGreaterThan(iso200.noiseAlpha);
    expect(iso3200.noiseAlpha).toBeGreaterThan(iso800.noiseAlpha);
    expect(iso3200.chromaNoiseAlpha).toBeGreaterThan(0);

    expect(iso25600.noiseAlpha).toBeGreaterThan(iso3200.noiseAlpha);
    expect(iso25600.noiseAlpha).toBeLessThanOrEqual(MAX_NOISE_ALPHA);
    expect(iso25600.label).toBe('Heavy noise');
  });

  it('generates plain-language diagnostic feedback and derived exposure metrics', () => {
    const balanced = generateDiagnosticFeedback(BASELINE_CAMERA_SETTINGS, {
      ambientEv: DEFAULT_AMBIENT_EV,
      ambientKelvin: DEFAULT_AMBIENT_KELVIN,
      subjectMotionSpeed: 5,
    });
    expect(balanced.tone).toBe('balanced');
    expect(balanced.summary).toContain('Balanced exposure');
    expect(balanced.summary).toContain('Shallow depth of field');
    expect(balanced.summary).toContain('Motion frozen');
    expect(balanced.summary).toContain('Minimal noise');

    const flawed = generateDiagnosticFeedback(
      {
        aperture: 1.4,
        shutterSeconds: 1 / 15,
        iso: 12800,
        whiteBalanceK: 3200,
        focalLengthMm: 85,
        sensorFormat: 'full-frame',
        mode: 'M',
      },
      {
        ambientEv: 10,
        ambientKelvin: 5500,
        subjectMotionSpeed: 6,
      },
    );
    expect(flawed.tone).toBe('warning');
    expect(flawed.exposure).toBe('Severely Overexposed');
    expect(flawed.cameraShakeWarning).toBe(true);
    expect(flawed.summary).toContain('Camera shake risk');
    expect(flawed.summary).toContain('Heavy noise');
    expect(flawed.summary).toContain('Strong Cool Cast white balance');

    const derived = deriveExposureMetrics(BASELINE_CAMERA_SETTINGS, {
      ambientEv: DEFAULT_AMBIENT_EV,
      ambientKelvin: DEFAULT_AMBIENT_KELVIN,
      subjectMotionSpeed: 5,
    });
    expect(derived.equivalentFocalMm).toBe(50);
    expect(derived.horizontalFovDeg).toBeCloseTo(39.6, 1);
    expect(derived.backgroundBlurPx).toBeCloseTo(12, 1);
    expect(derived.noiseAlpha).toBe(0);
    expect(derived.diagnosticSummary).toBe(balanced.summary);
  });

  it('rejects non-positive exposure values', () => {
    expect(() =>
      calculateCameraEv100({ aperture: 0, shutterSeconds: 1 / 250, iso: 200 }),
    ).toThrow(RangeError);
    expect(() => calculateMotionBlur(0, 5)).toThrow(RangeError);
    expect(() => calculateIsoNoise(-100)).toThrow(RangeError);
  });
});

describe('src/engine/optics — DOF bokeh, crop factor, FOV, and lens compression', () => {
  it('computes crop factors, equivalent focal length, and horizontal FOV', () => {
    expect(getCropFactor('full-frame')).toBe(1.0);
    expect(getCropFactor('apsc-1.5')).toBe(1.5);
    expect(getCropFactor('apsc-1.6')).toBe(1.6);

    expect(calculateEquivalentFocalLength(50, 'full-frame')).toBe(50);
    expect(calculateEquivalentFocalLength(50, 'apsc-1.5')).toBe(75);
    expect(calculateEquivalentFocalLength(50, 'apsc-1.6')).toBe(80);

    expect(calculateHorizontalFovDeg(24)).toBeCloseTo(73.74, 1);
    expect(calculateHorizontalFovDeg(50)).toBeCloseTo(39.6, 1);
    expect(calculateHorizontalFovDeg(135)).toBeCloseTo(15.19, 1);
  });

  it('maps aperture to calibrated bokeh blur radius and depth-of-field labels', () => {
    // Master spec calibration: 24px at f/1.4, 50mm full-frame
    expect(calculateBackgroundBlurPx(1.4, 50, 'full-frame')).toBeCloseTo(24, 1);
    expect(calculateBackgroundBlurPx(2.8, 50, 'full-frame')).toBeCloseTo(12, 1);

    // Narrowing aperture monotonically decreases blur radius
    const blurs = APERTURE_STOPS.map((f) =>
      calculateBackgroundBlurPx(f, 50, 'full-frame'),
    );
    for (let i = 1; i < blurs.length; i += 1) {
      expect(blurs[i]).toBeLessThan(blurs[i - 1]);
    }

    // Telephoto increases blur up to the safe maximum cap
    expect(calculateBackgroundBlurPx(1.4, 135, 'full-frame')).toBe(
      MAX_BACKGROUND_BLUR_PX,
    );

    expect(getDepthOfFieldLabel(1.4)).toBe('Very Shallow');
    expect(getDepthOfFieldLabel(2.8)).toBe('Shallow');
    expect(getDepthOfFieldLabel(5.6)).toBe('Moderate');
    expect(getDepthOfFieldLabel(11)).toBe('Deep');

    const dof = calculateDepthOfField(1.8, 85, 'full-frame');
    expect(dof.label).toBe('Very Shallow');
    expect(dof.blurRadiusPx).toBeGreaterThan(24);
  });

  it('maps focal length 18mm-135mm to background vs. foreground scale multipliers', () => {
    const results = FOCAL_LENGTH_STOPS_MM.map((fl) =>
      calculateLensCompression(fl, 'full-frame'),
    );

    // 50mm is the neutral 1:1 reference point
    const ref50 = calculateLensCompression(50, 'full-frame');
    expect(ref50.backgroundScale).toBeCloseTo(1, 6);
    expect(ref50.midgroundScale).toBeCloseTo(1, 6);
    expect(ref50.foregroundScale).toBeCloseTo(1, 6);
    expect(ref50.subjectScale).toBe(1);
    expect(ref50.compressionRatio).toBeCloseTo(1, 6);
    expect(ref50.perspectiveLabel).toBe('Natural Perspective');

    // As focal length increases (18mm -> 135mm):
    // - background magnifies most, midground street lane magnifies intermediately
    // - near foreground shrinks slightly (less wide-angle looming)
    // - compression ratio monotonically increases
    for (let i = 1; i < results.length; i += 1) {
      expect(results[i].backgroundScale).toBeGreaterThan(
        results[i - 1].backgroundScale,
      );
      expect(results[i].midgroundScale).toBeGreaterThan(
        results[i - 1].midgroundScale,
      );
      expect(results[i].foregroundScale).toBeLessThan(
        results[i - 1].foregroundScale,
      );
      expect(results[i].compressionRatio).toBeGreaterThan(
        results[i - 1].compressionRatio,
      );
    }

    expect(results[0].perspectiveLabel).toBe('Wide-Angle Expansion');
    expect(results[0].backgroundScale).toBeLessThan(results[0].midgroundScale);
    expect(results[0].midgroundScale).toBeLessThan(1);
    expect(results[0].foregroundScale).toBeGreaterThan(1);

    const tele135 = results[results.length - 1];
    expect(tele135.perspectiveLabel).toBe('Telephoto Compression');
    expect(tele135.backgroundScale).toBeGreaterThan(tele135.midgroundScale);
    expect(tele135.midgroundScale).toBeGreaterThan(1);
    expect(tele135.backgroundScale).toBeGreaterThan(1.8);
    expect(tele135.foregroundScale).toBeLessThan(1);
  });

  it('formats aperture and shutter speed stop labels cleanly', () => {
    expect(formatAperture(2.8)).toBe('f/2.8');
    expect(formatAperture(11)).toBe('f/11');
    expect(formatShutterSpeed(1 / 250)).toBe('1/250s');
    expect(formatShutterSpeed(5)).toBe('5s');
  });
});

describe('src/engine/whiteBalance — Planckian Kelvin-to-RGB and color-cast tint', () => {
  it('approximates warm tungsten and cool sky RGB chromaticities', () => {
    const tungsten = kelvinToRgb(3200);
    const daylight = kelvinToRgb(5500);
    const coolSky = kelvinToRgb(9000);

    expect(tungsten.r).toBeGreaterThan(tungsten.b);
    expect(daylight.b).toBeGreaterThan(tungsten.b);
    expect(coolSky.b).toBeGreaterThan(coolSky.r);
  });

  it('produces neutral (1,1,1) when camera WB matches ambient and shifts cool/warm accurately', () => {
    const neutral = calculateWhiteBalanceTint(5500, 5500);
    expect(neutral.rgb.r).toBeCloseTo(1, 5);
    expect(neutral.rgb.g).toBeCloseTo(1, 5);
    expect(neutral.rgb.b).toBeCloseTo(1, 5);
    expect(neutral.castLabel).toBe('Neutral');

    // Camera WB LOWER than ambient (3200K in 5500K daylight) => COOL / BLUE cast
    const cooler = calculateWhiteBalanceTint(3200, 5500);
    expect(cooler.rgb.b).toBeGreaterThan(cooler.rgb.r);
    expect(cooler.castLabel).toBe('Strong Cool Cast');

    // Camera WB HIGHER than ambient (8500K in 5500K daylight) => WARM / AMBER cast
    const warmer = calculateWhiteBalanceTint(8500, 5500);
    expect(warmer.rgb.r).toBeGreaterThan(warmer.rgb.b);
    expect(warmer.castLabel).toBe('Strong Warm Cast');

    // Monotonic cool -> warm progression across 2500K..9000K while preserving luminance
    const sweep = [2500, 3200, 4000, 5500, 6500, 7500, 9000].map((k) =>
      calculateWhiteBalanceTint(k, 5500),
    );
    for (let i = 0; i < sweep.length; i += 1) {
      const { r, g, b } = sweep[i].rgb;
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      expect(luma).toBeCloseTo(1, 4);

      if (i > 0) {
        expect(sweep[i].rgb.r).toBeGreaterThan(sweep[i - 1].rgb.r);
        expect(sweep[i].rgb.b).toBeLessThan(sweep[i - 1].rgb.b);
      }
    }
  });

  it('clamps Kelvin temperatures to the 2500K-9000K simulator range', () => {
    expect(clampKelvin(1200)).toBe(WHITE_BALANCE_MIN_K);
    expect(clampKelvin(12000)).toBe(WHITE_BALANCE_MAX_K);
    expect(clampKelvin(5480.4)).toBe(5480);
  });
});

describe('src/store/useCameraStore — discrete stops, presets, and resetToBalanced', () => {
  beforeEach(() => {
    useCameraStore.setState({
      ambientEv: DEFAULT_AMBIENT_EV,
      ambientKelvin: DEFAULT_AMBIENT_KELVIN,
      subjectMotionSpeed: 5,
    });
    useCameraStore.getState().resetToBalanced();
  });

  it('snaps arbitrary values to real discrete photographic stops', () => {
    const store = useCameraStore.getState();

    store.setAperture(2.65);
    expect(useCameraStore.getState().settings.aperture).toBe(2.8);

    store.setShutterSpeed(1 / 240);
    expect(useCameraStore.getState().settings.shutterSeconds).toBe(1 / 250);

    store.setIso(750);
    expect(useCameraStore.getState().settings.iso).toBe(800);

    store.setFocalLength(90);
    expect(useCameraStore.getState().settings.focalLengthMm).toBe(85);

    store.setFocalLength(200);
    expect(useCameraStore.getState().settings.focalLengthMm).toBe(135);

    expect(APERTURE_STOPS).toContain(useCameraStore.getState().settings.aperture);
    expect(SHUTTER_SPEED_SECONDS).toContain(
      useCameraStore.getState().settings.shutterSeconds,
    );
    expect(ISO_STOPS).toContain(useCameraStore.getState().settings.iso);
    expect(FOCAL_LENGTH_STOPS_MM).toContain(
      useCameraStore.getState().settings.focalLengthMm,
    );
  });

  it('steps discrete stops safely within bounds and handles WB presets + Kelvin slider', () => {
    const store = useCameraStore.getState();

    store.setAperture(1.4);
    store.stepAperture(-1); // clamps at widest stop
    expect(useCameraStore.getState().settings.aperture).toBe(1.4);
    store.stepAperture(1);
    expect(useCameraStore.getState().settings.aperture).toBe(1.8);

    store.setWhiteBalancePreset('tungsten');
    expect(useCameraStore.getState().settings.whiteBalanceK).toBe(3200);
    expect(useCameraStore.getState().activeWhiteBalancePresetId).toBe(
      'tungsten',
    );

    store.setWhiteBalanceK(4850);
    expect(useCameraStore.getState().settings.whiteBalanceK).toBe(4850);
    expect(useCameraStore.getState().activeWhiteBalancePresetId).toBe('custom');

    store.setWhiteBalanceK(15000);
    expect(useCameraStore.getState().settings.whiteBalanceK).toBe(9000);
  });

  it('resets to balanced exposure for both default and custom scenes', () => {
    const store = useCameraStore.getState();

    // Push settings far out of balance on default scene
    store.updateSettings({
      aperture: 16,
      shutterSeconds: 1 / 4000,
      iso: 25600,
      whiteBalanceK: 2800,
      focalLengthMm: 135,
    });

    store.resetToBalanced();
    expect(useCameraStore.getState().settings).toEqual(BASELINE_CAMERA_SETTINGS);

    // Switch to bright outdoor scene (EV 14) and verify resetToBalanced yields ~0 EV
    store.setSceneEnvironment({ ambientEv: 14, ambientKelvin: 6500 });
    store.resetToBalanced();
    const brightState = useCameraStore.getState();
    const brightEvOffset = calculateEvOffsetFromAmbient(
      brightState.settings,
      14,
    );
    expect(Math.abs(brightEvOffset)).toBeLessThan(0.35);
    expect(brightState.settings.whiteBalanceK).toBe(6500);
    expect(brightState.activeWhiteBalancePresetId).toBe('cloudy');
  });

  it('covers 19 daylight-to-astro shutter stops, stabilization, and focus planes', () => {
    expect(SHUTTER_SPEED_SECONDS).toHaveLength(19);
    expect(SHUTTER_SPEED_SECONDS[0]).toBe(1 / 4000);
    expect(SHUTTER_SPEED_SECONDS[SHUTTER_SPEED_SECONDS.length - 1]).toBe(30);

    const store = useCameraStore.getState();
    store.selectScene('night-sky-astro');
    expect(useCameraStore.getState().ambientEv).toBe(-7);
    expect(useCameraStore.getState().settings.shutterSeconds).toBe(15);
    expect(useCameraStore.getState().focusPlane).toBe('background');

    store.setStabilization('tripod');
    expect(useCameraStore.getState().stabilization).toBe('tripod');

    store.setFocusPlane('foreground');
    expect(useCameraStore.getState().focusPlane).toBe('foreground');

    store.selectScene('daylight-beach-plaza');
    expect(useCameraStore.getState().ambientEv).toBe(15);
    expect(useCameraStore.getState().settings.aperture).toBe(8.0);
    expect(useCameraStore.getState().settings.shutterSeconds).toBe(1 / 500);
    expect(useCameraStore.getState().settings.iso).toBe(100);
  });
});

describe('src/engine/optics — Reciprocal Rule shake, multi-plane focus blur, and 500 Rule star trails', () => {
  it('computes Reciprocal Rule handheld shake blur and zeros it on tripod', () => {
    // 50mm full-frame safe shutter = 1/50s => 1/60s safe, 1/15s triggers shake
    const safeHandheld = calculateCameraShake(1 / 60, 50, 'full-frame', 'handheld');
    expect(safeHandheld.hasShake).toBe(false);
    expect(safeHandheld.cameraShakeBlurPx).toBe(0);

    const shakyHandheld = calculateCameraShake(1 / 15, 50, 'full-frame', 'handheld');
    expect(shakyHandheld.hasShake).toBe(true);
    expect(shakyHandheld.cameraShakeBlurPx).toBeGreaterThan(2);

    const astroHandheld = calculateCameraShake(15, 18, 'full-frame', 'handheld');
    expect(astroHandheld.hasShake).toBe(true);
    expect(astroHandheld.cameraShakeBlurPx).toBeGreaterThan(15);
    expect(astroHandheld.cameraShakeBlurPx).toBeLessThanOrEqual(
      MAX_CAMERA_SHAKE_BLUR_PX,
    );

    // APS-C 1.5x at 50mm = 75mm eq => 1/60s triggers handheld shake
    const apscShake = calculateCameraShake(1 / 60, 50, 'apsc-1.5', 'handheld');
    expect(apscShake.hasShake).toBe(true);

    // Tripod ALWAYS eliminates camera shake regardless of shutter or focal length
    const tripodAstro = calculateCameraShake(30, 135, 'full-frame', 'tripod');
    expect(tripodAstro.hasShake).toBe(false);
    expect(tripodAstro.cameraShakeBlurPx).toBe(0);

    const tripodDiag = generateDiagnosticFeedback(
      { ...BASELINE_CAMERA_SETTINGS, shutterSeconds: 15, aperture: 2.0, iso: 3200, focalLengthMm: 18 },
      { ambientEv: -7, ambientKelvin: 4200, subjectMotionSpeed: 0, stabilization: 'tripod', isNightSky: true },
    );
    expect(tripodDiag.cameraShakeWarning).toBe(false);
    expect(tripodDiag.cameraShakeBlurPx).toBe(0);
  });

  it('blurs foreground, close portrait subject, midground street lane, and background proportionally to optical distance', () => {
    // Focused on Subject (close portrait at 0.45):
    // subject is tack sharp (0), middle street lane (0.74) is moderately soft, background (1.0) is creamiest (24px)
    const focusSubject = calculateAllPlaneBlurs('subject', 1.4, 50, 'full-frame');
    expect(focusSubject.subjectBlurPx).toBe(0);
    expect(focusSubject.midgroundBlurPx).toBeGreaterThan(0);
    expect(focusSubject.midgroundBlurPx).toBeLessThan(
      focusSubject.backgroundBlurPx,
    );
    expect(focusSubject.backgroundBlurPx).toBeCloseTo(24, 1);
    expect(focusSubject.foregroundBlurPx).toBeGreaterThan(10);

    // Focused on Background (1.0):
    // background is sharp (0), middle street lane (0.74) is gentler blur than close portrait (0.45), foreground blurriest
    const focusBg = calculateAllPlaneBlurs('background', 1.4, 50, 'full-frame');
    expect(focusBg.backgroundBlurPx).toBe(0);
    expect(focusBg.midgroundBlurPx).toBeGreaterThan(0);
    expect(focusBg.midgroundBlurPx).toBeLessThan(focusBg.subjectBlurPx);
    expect(focusBg.subjectBlurPx).toBeCloseTo(24, 1);
    expect(focusBg.foregroundBlurPx).toBeGreaterThan(focusBg.subjectBlurPx);

    // Focused on Midground (middle street lane at 0.74: car / cyclist / runner):
    // midground is tack sharp (0), close portrait (0.45) & far skyline (1.0) both soften, near foreground blurs most
    const focusMid = calculateAllPlaneBlurs('midground', 1.4, 50, 'full-frame');
    expect(focusMid.midgroundBlurPx).toBe(0);
    expect(focusMid.subjectBlurPx).toBeGreaterThan(0);
    expect(focusMid.backgroundBlurPx).toBeGreaterThan(0);
    expect(focusMid.foregroundBlurPx).toBeGreaterThan(focusMid.subjectBlurPx);

    // Focused on Foreground (0.0):
    // strictly monotonic defocus away from lens: foreground (0) < subject (0.45) < midground (0.74) < background (1.0)
    const focusFg = calculateAllPlaneBlurs('foreground', 2.8, 50, 'full-frame');
    expect(focusFg.foregroundBlurPx).toBe(0);
    expect(focusFg.subjectBlurPx).toBeGreaterThan(0);
    expect(focusFg.midgroundBlurPx).toBeGreaterThan(focusFg.subjectBlurPx);
    expect(focusFg.backgroundBlurPx).toBeGreaterThan(focusFg.midgroundBlurPx);

    // Stopping down reduces defocus blur proportionally
    expect(calculatePlaneBlurPx('subject', 'background', 11, 50)).toBeLessThan(
      calculatePlaneBlurPx('subject', 'background', 1.4, 50),
    );

    // Pure focus hit-zone mapping
    expect(resolveFocusPlaneFromPoint({ x: 0.14, y: 0.78 }, 'portrait')).toBe('foreground');
    expect(resolveFocusPlaneFromPoint({ x: 0.67, y: 0.54 }, 'portrait')).toBe('subject');
    expect(resolveFocusPlaneFromPoint({ x: 0.36, y: 0.72 }, 'portrait')).toBe('midground');
    expect(resolveFocusPlaneFromPoint({ x: 0.42, y: 0.75 }, 'plaza')).toBe('midground');
    expect(resolveFocusPlaneFromPoint({ x: 0.35, y: 0.25 }, 'portrait')).toBe('background');
    expect(resolveFocusPlaneFromPoint({ x: 0.24, y: 0.78 }, 'astro')).toBe('foreground');
    expect(resolveFocusPlaneFromPoint({ x: 0.6, y: 0.6 }, 'astro')).toBe('subject');
    expect(resolveFocusPlaneFromPoint({ x: 0.5, y: 0.2 }, 'astro')).toBe('background');
  });

  it('calculates astrophotography star trails using the 500 Rule (500 / equivalentFocalMm)', () => {
    // 18mm full-frame limit = 500 / 18 ≈ 27.78s
    const sharp15s = calculateStarTrails(15, 18, 'full-frame', true);
    expect(sharp15s.maxSharpShutterSeconds).toBeCloseTo(500 / 18, 2);
    expect(sharp15s.hasStarTrails).toBe(false);
    expect(sharp15s.starTrailLength).toBe(0);

    const trails30s = calculateStarTrails(30, 18, 'full-frame', true);
    expect(trails30s.hasStarTrails).toBe(true);
    expect(trails30s.starTrailLength).toBeGreaterThan(0);
    expect(trails30s.starTrailLength).toBeLessThanOrEqual(
      MAX_STAR_TRAIL_LENGTH_PX,
    );

    // 50mm full-frame limit = 10s => 8s sharp, 20s trails longer than 15s
    expect(calculateStarTrails(8, 50, 'full-frame', true).starTrailLength).toBe(0);
    const trail15 = calculateStarTrails(15, 50, 'full-frame', true);
    const trail20 = calculateStarTrails(20, 50, 'full-frame', true);
    expect(trail15.hasStarTrails).toBe(true);
    expect(trail20.starTrailLength).toBeGreaterThan(trail15.starTrailLength);

    // Non-astro scenes never produce star trails
    expect(calculateStarTrails(30, 50, 'full-frame', false).starTrailLength).toBe(0);
  });
});
