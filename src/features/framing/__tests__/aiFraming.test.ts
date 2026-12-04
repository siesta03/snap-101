import type { Detection } from '@mediapipe/tasks-vision';
import { beforeEach, describe, expect, it } from 'vitest';
import { projectSourcePointToViewport } from '../../../engine';
import {
  analyzeImageForFraming,
  computeSaliencyDetectionFromImageData,
  computeSourceCropRect,
  extractObjectFromMediaPipeDetections,
  extractPortraitFromMediaPipeDetections,
  recomputeAiFramingForViewport,
  resetVisionCacheForTests,
  resolveViewportAspect,
  scoreFramingAgainstSubject,
  solveOptimalFramingCrop,
  type DetectedSubject,
  type PixelBufferLike,
} from '../aiFraming';

function createSyntheticBuffer(
  width: number,
  height: number,
  drawPixel: (x: number, y: number) => [number, number, number],
): PixelBufferLike {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = drawPixel(x, y);
      const i = (y * width + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return { data, width, height };
}

describe('AI Framing Solver & Visual Saliency Engine', () => {
  beforeEach(() => {
    resetVisionCacheForTests();
  });

  it('solves optimal portrait crop placing right-gazing eyes near upper-left power point with balanced headroom', () => {
    const portrait: DetectedSubject = {
      type: 'portrait',
      label: 'Portrait (Eyes Detected)',
      confidence: 0.94,
      box: { x: 0.44, y: 0.42, width: 0.14, height: 0.2 },
      focalPoint: { x: 0.51, y: 0.49 },
      headTopY: 0.37,
      gazeDirection: 'right',
      engine: 'mediapipe-face',
    };

    const poorCurrentTransform = {
      zoom: 1.0,
      panX: 0,
      panY: 0,
      sourceAspect: 1.5,
      viewportAspect: 1.5,
    };
    const poorScore = scoreFramingAgainstSubject(
      portrait,
      poorCurrentTransform,
    );

    const { suggestedCrop, scoreDetails } = solveOptimalFramingCrop(
      portrait,
      1.5,
      1.5,
    );

    expect(scoreDetails.totalScore).toBeGreaterThan(poorScore.totalScore);
    expect(scoreDetails.totalScore).toBeGreaterThanOrEqual(82);

    // Eyes sit near upper-left power point (1/3, 1/3) with open right lead room
    expect(Math.abs(scoreDetails.projectedFocalPoint.x - 1 / 3)).toBeLessThan(
      0.09,
    );
    expect(Math.abs(scoreDetails.projectedFocalPoint.y - 1 / 3)).toBeLessThan(
      0.09,
    );
    expect(1 - scoreDetails.projectedFocalPoint.x).toBeGreaterThanOrEqual(0.56);

    // Balanced portrait headroom (never clipped, not excessive)
    expect(scoreDetails.projectedHeadTopY).toBeDefined();
    expect(scoreDetails.projectedHeadTopY!).toBeGreaterThanOrEqual(0.07);
    expect(scoreDetails.projectedHeadTopY!).toBeLessThanOrEqual(0.24);

    // Source crop rectangle round-trips cleanly back into viewport [0..1]
    const tl = projectSourcePointToViewport(
      { x: suggestedCrop.sourceCropRect.x, y: suggestedCrop.sourceCropRect.y },
      {
        zoom: suggestedCrop.zoom,
        panX: suggestedCrop.panX,
        panY: suggestedCrop.panY,
        sourceAspect: 1.5,
        viewportAspect: 1.5,
      },
    );
    const br = projectSourcePointToViewport(
      {
        x: suggestedCrop.sourceCropRect.x + suggestedCrop.sourceCropRect.width,
        y: suggestedCrop.sourceCropRect.y + suggestedCrop.sourceCropRect.height,
      },
      {
        zoom: suggestedCrop.zoom,
        panX: suggestedCrop.panX,
        panY: suggestedCrop.panY,
        sourceAspect: 1.5,
        viewportAspect: 1.5,
      },
    );
    expect(tl.x).toBeCloseTo(0, 2);
    expect(tl.y).toBeCloseTo(0, 2);
    expect(br.x).toBeCloseTo(1, 2);
    expect(br.y).toBeCloseTo(1, 2);
  });

  it('places left-gazing portraits near the upper-right power point and prevents head clipping across aspect ratios', () => {
    const closePortrait: DetectedSubject = {
      type: 'portrait',
      label: 'Portrait (Eyes Detected)',
      confidence: 0.91,
      box: { x: 0.36, y: 0.18, width: 0.26, height: 0.34 },
      focalPoint: { x: 0.49, y: 0.31 },
      headTopY: 0.1,
      gazeDirection: 'left',
      engine: 'mediapipe-face',
    };

    for (const aspectOption of ['original', '3:2', '4:5', '16:9', '1:1'] as const) {
      const vpAspect = resolveViewportAspect(aspectOption, 1.5);
      const { scoreDetails } = solveOptimalFramingCrop(
        closePortrait,
        1.5,
        vpAspect,
      );
      expect(scoreDetails.targetPoint.x).toBeCloseTo(2 / 3, 2);
      // Never clips top of head
      expect(scoreDetails.projectedHeadTopY!).toBeGreaterThanOrEqual(0.05);
    }
  });

  it('extracts normalized portraits with gaze inference and filters salient objects from MediaPipe detections', () => {
    const mockFace: Detection = {
      categories: [{ score: 0.93, index: 0, categoryName: '', displayName: '' }],
      boundingBox: { originX: 220, originY: 120, width: 120, height: 140, angle: 0 },
      keypoints: [
        { x: 0.4, y: 0.42 }, // right eye
        { x: 0.48, y: 0.42 }, // left eye
        { x: 0.47, y: 0.49 }, // nose shifted right => facing right
      ],
    };

    const portrait = extractPortraitFromMediaPipeDetections([mockFace], 640, 400);
    expect(portrait).not.toBeNull();
    expect(portrait?.type).toBe('portrait');
    expect(portrait?.gazeDirection).toBe('right');
    expect(portrait?.focalPoint.x).toBeCloseTo(0.44, 2);
    expect(portrait?.focalPoint.y).toBeCloseTo(0.42, 2);
    expect(portrait?.headTopY).toBeLessThan(portrait!.box.y);

    const mockObjects: Detection[] = [
      {
        categories: [
          { score: 0.2, index: 0, categoryName: 'chair', displayName: 'chair' },
        ],
        boundingBox: { originX: 20, originY: 20, width: 40, height: 40, angle: 0 },
        keypoints: [],
      },
      {
        categories: [
          { score: 0.88, index: 1, categoryName: 'dog', displayName: 'dog' },
        ],
        boundingBox: {
          originX: 310,
          originY: 160,
          width: 170,
          height: 160,
          angle: 0,
        },
        keypoints: [],
      },
    ];

    const objectSubject = extractObjectFromMediaPipeDetections(
      mockObjects,
      640,
      400,
    );
    expect(objectSubject).not.toBeNull();
    expect(objectSubject?.type).toBe('object');
    expect(objectSubject?.label).toBe('Dog');
    expect(objectSubject?.engine).toBe('mediapipe-object');
  });

  it('locates off-center high-contrast subjects via Sobel + local contrast visual saliency and handles flat frames safely', () => {
    // High-contrast bright subject block placed in the upper-right quadrant
    const offCenterImg = createSyntheticBuffer(96, 64, (x, y) => {
      if (x >= 60 && x <= 78 && y >= 14 && y <= 32) {
        return [245, 220, 140];
      }
      return [22, 28, 38];
    });

    const detected = computeSaliencyDetectionFromImageData(offCenterImg);
    expect(detected.type).toBe('saliency');
    expect(detected.engine).toBe('canvas-saliency');
    expect(detected.focalPoint.x).toBeGreaterThan(0.58);
    expect(detected.focalPoint.x).toBeLessThan(0.86);
    expect(detected.focalPoint.y).toBeGreaterThan(0.18);
    expect(detected.focalPoint.y).toBeLessThan(0.55);

    // Completely flat uniform frame produces finite fallback with zero NaNs
    const flatImg = createSyntheticBuffer(40, 30, () => [128, 128, 128]);
    const flatDetected = computeSaliencyDetectionFromImageData(flatImg);
    expect(Number.isFinite(flatDetected.focalPoint.x)).toBe(true);
    expect(Number.isFinite(flatDetected.focalPoint.y)).toBe(true);
    expect(flatDetected.box.width).toBeGreaterThan(0);
  });

  it('falls back cleanly when MediaPipe detectors fail or return empty and emits actionable coaching tips', async () => {
    const mockCanvas = {
      width: 64,
      height: 48,
      getContext: () => ({
        getImageData: () =>
          createSyntheticBuffer(64, 48, (x, y) =>
            x >= 10 && x <= 24 && y >= 22 && y <= 38
              ? [240, 240, 240]
              : [20, 25, 30],
          ),
      }),
    } as unknown as HTMLCanvasElement;

    const currentTransform = {
      zoom: 1.0,
      panX: 0,
      panY: 0,
      sourceAspect: 64 / 48,
      viewportAspect: 64 / 48,
    };

    const result = await analyzeImageForFraming(mockCanvas, currentTransform, {
      runtimeHooks: {
        detectFaces: async () => {
          throw new Error('Offline simulated WASM error');
        },
        detectObjects: async () => [],
      },
    });

    expect(result.subject.engine).toBe('canvas-saliency');
    expect(result.suggestedScore).toBeGreaterThanOrEqual(result.currentScore);
    expect(result.coachingTips.length).toBeGreaterThanOrEqual(2);
    expect(result.coachingTips.length).toBeLessThanOrEqual(3);

    // Instant re-solve when aspect ratio changes
    const squareResult = recomputeAiFramingForViewport(
      result.subject,
      { ...currentTransform, viewportAspect: 1 },
      result.engineNote,
    );
    expect(squareResult.suggestedCrop.viewportAspect).toBe(1);
    const rect = computeSourceCropRect({
      zoom: squareResult.suggestedCrop.zoom,
      panX: squareResult.suggestedCrop.panX,
      panY: squareResult.suggestedCrop.panY,
      sourceAspect: currentTransform.sourceAspect,
      viewportAspect: 1,
    });
    expect(rect.width).toBeGreaterThan(0);
    expect(rect.height).toBeGreaterThan(0);
  });
});
