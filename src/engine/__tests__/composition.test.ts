import { describe, expect, it } from 'vitest';
import { FRAMING_SCENES } from '../../data';
import {
  calculateFramingBounds,
  clampPanOffsets,
  getAspectRatioNumeric,
  projectSourcePointToViewport,
  scoreCompositionChallenge,
} from '../index';

describe('src/engine/composition — crop clamping, projection, and challenge scoring', () => {
  it('calculates cover bounds and clamps pan strictly inside source edges', () => {
    const bounds = calculateFramingBounds(1.5, 1.6, getAspectRatioNumeric('3:2'));
    expect(bounds.renderedWidthRatio).toBeCloseTo(1.6, 4);
    expect(bounds.renderedHeightRatio).toBeCloseTo(1.5, 4);
    expect(bounds.maxPanX).toBeCloseTo(0.3, 4);
    expect(bounds.maxPanY).toBeCloseTo(0.25, 4);

    const clamped = clampPanOffsets(2.5, -3.0, 1.5, 1.6, 1.5);
    expect(clamped.panX).toBeCloseTo(0.3, 4);
    expect(clamped.panY).toBeCloseTo(-0.25, 4);
  });

  it('projects source coordinates accurately into viewport coordinates under zoom and pan', () => {
    const center = projectSourcePointToViewport(
      { x: 0.5, y: 0.5 },
      { zoom: 2, panX: 0.1, panY: -0.05, sourceAspect: 1.5, viewportAspect: 1.5 },
    );
    expect(center.x).toBeCloseTo(0.6, 5);
    expect(center.y).toBeCloseTo(0.45, 5);
  });

  it('scores Challenge 1 (Portrait Power Point & Headroom) accurately', () => {
    const portraitScene = FRAMING_SCENES[0];
    const initial = scoreCompositionChallenge(portraitScene.challenge, {
      zoom: portraitScene.initialZoom,
      panX: portraitScene.initialPanX,
      panY: portraitScene.initialPanY,
      sourceAspect: portraitScene.sourceAspect,
      viewportAspect: 1.5,
    });
    expect(initial.passed).toBe(false);

    // Properly framed: eyes near (1/3, 1/3), crown ~16%, wide lead room on right
    const framed = scoreCompositionChallenge(portraitScene.challenge, {
      zoom: 1.6,
      panX: -0.065,
      panY: -0.087,
      sourceAspect: portraitScene.sourceAspect,
      viewportAspect: 1.5,
    });
    expect(framed.passed).toBe(true);
    expect(framed.totalScore).toBeGreaterThanOrEqual(95);
  });

  it('scores Challenge 2 (Golden Spiral) and Challenge 3 (Architectural Symmetry) accurately', () => {
    const spiralScene = FRAMING_SCENES[1];
    const spiralPass = scoreCompositionChallenge(spiralScene.challenge, {
      zoom: 1.5,
      panX: 0.15,
      panY: -0.088,
      sourceAspect: spiralScene.sourceAspect,
      viewportAspect: 1.5,
    });
    expect(spiralPass.passed).toBe(true);
    expect(spiralPass.totalScore).toBeGreaterThanOrEqual(95);

    const arcadeScene = FRAMING_SCENES[2];
    const arcadeInitial = scoreCompositionChallenge(arcadeScene.challenge, {
      zoom: arcadeScene.initialZoom,
      panX: arcadeScene.initialPanX,
      panY: arcadeScene.initialPanY,
      sourceAspect: arcadeScene.sourceAspect,
      viewportAspect: 1.5,
    });
    expect(arcadeInitial.passed).toBe(false);

    const arcadePass = scoreCompositionChallenge(arcadeScene.challenge, {
      zoom: 1.4,
      panX: -0.119,
      panY: 0.112,
      sourceAspect: arcadeScene.sourceAspect,
      viewportAspect: 1.5,
    });
    expect(arcadePass.passed).toBe(true);
    expect(arcadePass.totalScore).toBeGreaterThanOrEqual(95);
  });
});
