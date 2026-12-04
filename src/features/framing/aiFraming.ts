import type {
  Detection,
  FaceDetector,
  ObjectDetector,
} from '@mediapipe/tasks-vision';
import {
  calculateFramingBounds,
  clamp,
  clampPanOffsets,
  FRAMING_MAX_ZOOM,
  FRAMING_MIN_ZOOM,
  getAspectRatioNumeric,
  projectSourcePointToViewport,
  type FramingTransform,
  type NormalizedPoint,
} from '../../engine';
import type { AspectRatioPreset } from '../../types/photography';

export type FramingAspectOption = 'original' | AspectRatioPreset;

export type DetectedSubjectType = 'portrait' | 'object' | 'saliency';

export type AnalysisEngineMode =
  | 'mediapipe-face'
  | 'mediapipe-object'
  | 'canvas-saliency';

export type GazeDirection = 'left' | 'right' | 'center';

export interface NormalizedRect {
  x: number; // 0..1 left
  y: number; // 0..1 top
  width: number; // 0..1
  height: number; // 0..1
}

export interface DetectedSubject {
  type: DetectedSubjectType;
  label: string;
  confidence: number; // 0..1
  box: NormalizedRect;
  focalPoint: NormalizedPoint;
  headTopY?: number;
  eyes?: {
    left: NormalizedPoint;
    right: NormalizedPoint;
  };
  gazeDirection: GazeDirection;
  engine: AnalysisEngineMode;
}

export interface SuggestedCrop {
  zoom: number;
  panX: number;
  panY: number;
  viewportAspect: number;
  sourceCropRect: NormalizedRect;
}

export interface FramingScoreDetails {
  totalScore: number; // 0..100
  powerPointScore: number; // 0..45
  headroomScore: number; // 0..30
  leadRoomScore: number; // 0..25
  targetPoint: NormalizedPoint;
  projectedFocalPoint: NormalizedPoint;
  projectedHeadTopY?: number;
}

export interface AiFramingAnalysisResult {
  subject: DetectedSubject;
  suggestedCrop: SuggestedCrop;
  currentScore: number; // 0..100
  suggestedScore: number; // 0..100
  coachingTips: readonly string[];
  engineNote: string;
}

export interface PixelBufferLike {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface VisionRuntimeHooks {
  detectFaces?: (canvas: HTMLCanvasElement) => Promise<Detection[] | null>;
  detectObjects?: (canvas: HTMLCanvasElement) => Promise<Detection[] | null>;
}

const MEDIAPIPE_WASM_BASE_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm';
const FACE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
const OBJECT_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite';

const MODEL_LOAD_TIMEOUT_MS = 8500;
const MAX_SOLVER_ZOOM = 2.35;

interface VisionDetectorCache {
  faceDetector: FaceDetector | null;
  faceFailed: boolean;
  objectDetector: ObjectDetector | null;
  objectFailed: boolean;
}

const detectorCache: VisionDetectorCache = {
  faceDetector: null,
  faceFailed: false,
  objectDetector: null,
  objectFailed: false,
};

export function resetVisionCacheForTests(): void {
  detectorCache.faceDetector = null;
  detectorCache.faceFailed = false;
  detectorCache.objectDetector = null;
  detectorCache.objectFailed = false;
}

export function resolveViewportAspect(
  option: FramingAspectOption,
  sourceAspect: number,
): number {
  if (option === 'original') {
    return Number.isFinite(sourceAspect) && sourceAspect > 0
      ? sourceAspect
      : 1.5;
  }
  return getAspectRatioNumeric(option);
}

/**
 * Inverts a FramingTransform into the exact normalized [0..1] crop rectangle
 * visible inside the source image.
 */
export function computeSourceCropRect(
  transform: FramingTransform,
): NormalizedRect {
  const { panX, panY, bounds } = clampPanOffsets(
    transform.panX,
    transform.panY,
    transform.zoom,
    transform.sourceAspect,
    transform.viewportAspect,
  );

  const width = clamp(1 / bounds.renderedWidthRatio, 0.05, 1);
  const height = clamp(1 / bounds.renderedHeightRatio, 0.05, 1);
  const x = clamp(0.5 - (0.5 + panX) / bounds.renderedWidthRatio, 0, 1 - width);
  const y = clamp(
    0.5 - (0.5 + panY) / bounds.renderedHeightRatio,
    0,
    1 - height,
  );

  return { x, y, width, height };
}

export function selectIdealTargetPoint(
  subject: DetectedSubject,
): NormalizedPoint {
  const targetY = 1 / 3;

  if (subject.gazeDirection === 'right') {
    return { x: 1 / 3, y: targetY };
  }
  if (subject.gazeDirection === 'left') {
    return { x: 2 / 3, y: targetY };
  }

  // Closest upper Rule-of-Thirds power point when gaze is neutral
  return {
    x: subject.focalPoint.x <= 0.5 ? 1 / 3 : 2 / 3,
    y: targetY,
  };
}

function proximityScore(
  distance: number,
  idealRadius: number,
  zeroRadius: number,
  maxPoints: number,
): number {
  if (distance <= idealRadius) {
    return maxPoints;
  }
  if (distance >= zeroRadius) {
    return 0;
  }
  const t = (distance - idealRadius) / (zeroRadius - idealRadius);
  return Math.round(maxPoints * (1 - t));
}

/**
 * Pure, deterministic composition rubric (0..100) evaluating any framing transform
 * against a detected portrait, object, or salient region.
 */
export function scoreFramingAgainstSubject(
  subject: DetectedSubject,
  transform: FramingTransform,
): FramingScoreDetails {
  const targetPoint = selectIdealTargetPoint(subject);
  const projectedFocalPoint = projectSourcePointToViewport(
    subject.focalPoint,
    transform,
  );
  const projectedBoxTopLeft = projectSourcePointToViewport(
    { x: subject.box.x, y: subject.box.y },
    transform,
  );
  const projectedBoxBottomRight = projectSourcePointToViewport(
    {
      x: subject.box.x + subject.box.width,
      y: subject.box.y + subject.box.height,
    },
    transform,
  );

  const projectedHeadTopY =
    subject.headTopY !== undefined
      ? projectSourcePointToViewport(
          { x: subject.focalPoint.x, y: subject.headTopY },
          transform,
        ).y
      : undefined;

  // 1. Upper Rule-of-Thirds Power-Point Alignment (0..45 pts)
  const distToPower = Math.hypot(
    projectedFocalPoint.x - targetPoint.x,
    projectedFocalPoint.y - targetPoint.y,
  );
  const powerPointScore = proximityScore(distToPower, 0.038, 0.34, 45);

  // 2. Portrait Headroom or Subject Vertical Breathing Room (0..30 pts)
  let headroomScore: number;
  if (subject.type === 'portrait' || subject.headTopY !== undefined) {
    const crownY = projectedHeadTopY ?? Math.max(0, projectedFocalPoint.y - 0.14);
    if (crownY < 0.03) {
      headroomScore = 0;
    } else if (crownY >= 0.08 && crownY <= 0.21) {
      headroomScore = 30;
    } else if (crownY < 0.08) {
      headroomScore = Math.round(30 * ((crownY - 0.03) / 0.05));
    } else {
      headroomScore = proximityScore(crownY - 0.21, 0, 0.22, 30);
    }
  } else {
    const topMargin = projectedBoxTopLeft.y;
    const bottomMargin = 1 - projectedBoxBottomRight.y;
    const topPts =
      topMargin < 0.02
        ? 4
        : topMargin >= 0.07 && topMargin <= 0.32
          ? 18
          : topMargin < 0.07
            ? Math.round(4 + 14 * ((topMargin - 0.02) / 0.05))
            : proximityScore(topMargin - 0.32, 0, 0.28, 18);
    const bottomPts =
      bottomMargin < 0.01
        ? 4
        : bottomMargin >= 0.06
          ? 12
          : Math.round(4 + 8 * (bottomMargin / 0.06));
    headroomScore = clamp(topPts + bottomPts, 0, 30);
  }

  // 3. Lead-Room / Look-Room & Comfortable Subject Scale (0..25 pts)
  const openLeadSpace =
    targetPoint.x < 0.5 ? 1 - projectedFocalPoint.x : projectedFocalPoint.x;
  const leadPts =
    openLeadSpace >= 0.57
      ? 15
      : proximityScore(0.57 - openLeadSpace, 0, 0.32, 15);

  const subjHeightInViewport = Math.max(
    0.01,
    projectedBoxBottomRight.y - projectedBoxTopLeft.y,
  );
  const subjWidthInViewport = Math.max(
    0.01,
    projectedBoxBottomRight.x - projectedBoxTopLeft.x,
  );

  let scalePts = 10;
  if (subject.type === 'portrait') {
    if (subjHeightInViewport < 0.12) {
      scalePts = proximityScore(0.12 - subjHeightInViewport, 0, 0.1, 10);
    } else if (subjHeightInViewport > 0.48) {
      scalePts = proximityScore(subjHeightInViewport - 0.48, 0, 0.3, 10);
    }
  } else {
    const clippedHoriz =
      projectedBoxTopLeft.x < 0.02 || projectedBoxBottomRight.x > 0.98;
    if (clippedHoriz) {
      scalePts = 4;
    } else if (subjWidthInViewport < 0.14 && subjHeightInViewport < 0.16) {
      scalePts = 6;
    }
  }

  const leadRoomScore = clamp(leadPts + scalePts, 0, 25);
  const totalScore = clamp(
    powerPointScore + headroomScore + leadRoomScore,
    0,
    100,
  );

  return {
    totalScore,
    powerPointScore,
    headroomScore,
    leadRoomScore,
    targetPoint,
    projectedFocalPoint,
    projectedHeadTopY,
  };
}

/**
 * Pure Framing Solver:
 * Searches valid zoom & clamped pan combinations to place eyes/focal point near
 * the closest upper Rule-of-Thirds power point with balanced portrait headroom
 * and lead room.
 */
export function solveOptimalFramingCrop(
  subject: DetectedSubject,
  sourceAspect: number,
  viewportAspect: number,
): {
  suggestedCrop: SuggestedCrop;
  scoreDetails: FramingScoreDetails;
} {
  const target = selectIdealTargetPoint(subject);
  const candidateZooms = new Set<number>();

  // Sweep smooth 0.05 zoom steps across [1.0, MAX_SOLVER_ZOOM]
  for (let z = FRAMING_MIN_ZOOM; z <= MAX_SOLVER_ZOOM + 0.001; z += 0.05) {
    candidateZooms.add(Number(clamp(z, FRAMING_MIN_ZOOM, FRAMING_MAX_ZOOM).toFixed(2)));
  }

  // Add analytical zoom candidate targeting ideal portrait face scale (~0.24 viewport height)
  if (subject.type === 'portrait' && subject.box.height > 0.02) {
    const baseBounds = calculateFramingBounds(1, sourceAspect, viewportAspect);
    const idealZoom = clamp(
      0.24 / (subject.box.height * baseBounds.renderedHeightRatio),
      FRAMING_MIN_ZOOM,
      MAX_SOLVER_ZOOM,
    );
    candidateZooms.add(Number(idealZoom.toFixed(2)));
  }

  let bestObjective = -Infinity;
  let bestTransform: FramingTransform = {
    zoom: FRAMING_MIN_ZOOM,
    panX: 0,
    panY: 0,
    sourceAspect,
    viewportAspect,
  };
  let bestDetails = scoreFramingAgainstSubject(subject, bestTransform);

  for (const zoom of candidateZooms) {
    const bounds = calculateFramingBounds(zoom, sourceAspect, viewportAspect);
    const idealPanX =
      target.x - 0.5 - (subject.focalPoint.x - 0.5) * bounds.renderedWidthRatio;
    const idealPanY =
      target.y -
      0.5 -
      (subject.focalPoint.y - 0.5) * bounds.renderedHeightRatio;

    const panCandidates: Array<{ panX: number; panY: number }> = [
      { panX: idealPanX, panY: idealPanY },
    ];

    // If portrait crown would be too tight at idealPanY, also evaluate exact headroom-safe panY
    if (subject.headTopY !== undefined) {
      const safeHeadPanY =
        0.13 - 0.5 - (subject.headTopY - 0.5) * bounds.renderedHeightRatio;
      panCandidates.push({ panX: idealPanX, panY: safeHeadPanY });
      panCandidates.push({
        panX: idealPanX,
        panY: (idealPanY + safeHeadPanY) / 2,
      });
    }

    for (const candidate of panCandidates) {
      const clamped = clampPanOffsets(
        candidate.panX,
        candidate.panY,
        zoom,
        sourceAspect,
        viewportAspect,
      );
      const transform: FramingTransform = {
        zoom,
        panX: clamped.panX,
        panY: clamped.panY,
        sourceAspect,
        viewportAspect,
      };
      const details = scoreFramingAgainstSubject(subject, transform);
      // Mild tie-breaker prefers preserving resolution when scores match
      const objective = details.totalScore - (zoom - 1) * 0.85;

      if (objective > bestObjective) {
        bestObjective = objective;
        bestTransform = transform;
        bestDetails = details;
      }
    }
  }

  return {
    suggestedCrop: {
      zoom: Number(bestTransform.zoom.toFixed(2)),
      panX: Number(bestTransform.panX.toFixed(4)),
      panY: Number(bestTransform.panY.toFixed(4)),
      viewportAspect,
      sourceCropRect: computeSourceCropRect(bestTransform),
    },
    scoreDetails: bestDetails,
  };
}

export function generateFramingCoachingTips(
  subject: DetectedSubject,
  currentTransform: FramingTransform,
  suggestedCrop: SuggestedCrop,
  currentDetails: FramingScoreDetails,
): readonly string[] {
  const tips: string[] = [];
  const focalLabel = subject.type === 'portrait' ? 'eyes' : 'primary subject';
  const targetSideLabel =
    currentDetails.targetPoint.x < 0.5 ? 'left' : 'right';
  const openSideLabel = targetSideLabel === 'left' ? 'right' : 'left';

  // 1. Vertical alignment / eye-line guidance
  const dy = currentDetails.projectedFocalPoint.y - currentDetails.targetPoint.y;
  if (dy > 0.055) {
    tips.push(
      `Raise the subject slightly so ${focalLabel} sit cleanly on the upper-third line.`,
    );
  } else if (dy < -0.055) {
    tips.push(
      `Lower the subject slightly so ${focalLabel} rest along the upper-third line.`,
    );
  }

  // 2. Portrait headroom check
  if (
    subject.type === 'portrait' &&
    currentDetails.projectedHeadTopY !== undefined
  ) {
    if (currentDetails.projectedHeadTopY < 0.07) {
      tips.push(
        'Give the portrait more headroom so the top of the head feels relaxed, not cramped.',
      );
    } else if (currentDetails.projectedHeadTopY > 0.23) {
      tips.push(
        'Trim excess empty space above the head to anchor the portrait with balanced headroom.',
      );
    }
  }

  // 3. Horizontal power-point & look-room check
  const dx = currentDetails.projectedFocalPoint.x - currentDetails.targetPoint.x;
  if (Math.abs(dx) > 0.065) {
    tips.push(
      `Shift framing toward the ${targetSideLabel} third to open natural lead room on the ${openSideLabel}.`,
    );
  }

  // 4. Zoom prominence check
  const zoomDiff = suggestedCrop.zoom - currentTransform.zoom;
  if (tips.length < 3 && Math.abs(zoomDiff) >= 0.16) {
    if (zoomDiff > 0) {
      tips.push(
        `Zoom in to ${suggestedCrop.zoom.toFixed(2)}× to tighten edges and strengthen subject presence.`,
      );
    } else {
      tips.push(
        `Zoom out slightly to ${suggestedCrop.zoom.toFixed(2)}× to preserve clean breathing room around the subject.`,
      );
    }
  }

  // Ensure always 2–3 helpful tips
  if (tips.length === 0) {
    tips.push(
      `Strong composition — ${focalLabel} already sit right near the upper-${targetSideLabel} power point.`,
    );
    tips.push(
      subject.type === 'portrait'
        ? 'Portrait headroom and look-room are well balanced across the frame.'
        : 'Visual balance and margin spacing hold cleanly across the crop.',
    );
  } else if (tips.length === 1) {
    tips.push(
      `Click "Apply AI Framing" (${suggestedCrop.zoom.toFixed(2)}×) to compare this balanced crop live.`,
    );
  }

  return tips.slice(0, 3);
}

export function recomputeAiFramingForViewport(
  subject: DetectedSubject,
  currentTransform: FramingTransform,
  engineNote: string,
): AiFramingAnalysisResult {
  const { suggestedCrop, scoreDetails: suggestedDetails } =
    solveOptimalFramingCrop(
      subject,
      currentTransform.sourceAspect,
      currentTransform.viewportAspect,
    );
  const currentDetails = scoreFramingAgainstSubject(subject, currentTransform);
  const coachingTips = generateFramingCoachingTips(
    subject,
    currentTransform,
    suggestedCrop,
    currentDetails,
  );

  return {
    subject,
    suggestedCrop,
    currentScore: currentDetails.totalScore,
    suggestedScore: suggestedDetails.totalScore,
    coachingTips,
    engineNote,
  };
}

/**
 * Pure adapter converting MediaPipe FaceDetector output into a normalized portrait subject.
 */
export function extractPortraitFromMediaPipeDetections(
  detections: readonly Detection[],
  imageWidth: number,
  imageHeight: number,
): DetectedSubject | null {
  if (detections.length === 0 || imageWidth <= 0 || imageHeight <= 0) {
    return null;
  }

  // Pick the most prominent high-confidence face
  let best: Detection | null = null;
  let bestWeight = -1;

  for (const det of detections) {
    if (!det.boundingBox) continue;
    const score = det.categories[0]?.score ?? 0.5;
    const areaRatio =
      (det.boundingBox.width * det.boundingBox.height) /
      (imageWidth * imageHeight);
    const weight = score * Math.sqrt(Math.max(0.001, areaRatio));
    if (weight > bestWeight) {
      bestWeight = weight;
      best = det;
    }
  }

  if (!best?.boundingBox) {
    return null;
  }

  const bb = best.boundingBox;
  const box: NormalizedRect = {
    x: clamp(bb.originX / imageWidth, 0, 1),
    y: clamp(bb.originY / imageHeight, 0, 1),
    width: clamp(bb.width / imageWidth, 0.04, 1),
    height: clamp(bb.height / imageHeight, 0.04, 1),
  };

  // BlazeFace keypoints: [0] right eye, [1] left eye, [2] nose tip
  const kp0 = best.keypoints[0];
  const kp1 = best.keypoints[1];
  const kpNose = best.keypoints[2];

  const hasEyes =
    kp0 !== undefined &&
    kp1 !== undefined &&
    Number.isFinite(kp0.x) &&
    Number.isFinite(kp1.x);

  const eyes = hasEyes
    ? {
        right: { x: clamp(kp0.x, 0, 1), y: clamp(kp0.y, 0, 1) },
        left: { x: clamp(kp1.x, 0, 1), y: clamp(kp1.y, 0, 1) },
      }
    : undefined;

  const focalPoint: NormalizedPoint = eyes
    ? {
        x: (eyes.left.x + eyes.right.x) / 2,
        y: (eyes.left.y + eyes.right.y) / 2,
      }
    : {
        x: box.x + box.width * 0.5,
        y: box.y + box.height * 0.38,
      };

  // Infer subtle gaze direction from nose offset relative to eye midpoint
  let gazeDirection: GazeDirection = 'center';
  if (eyes && kpNose && Number.isFinite(kpNose.x)) {
    const noseDelta = (kpNose.x - focalPoint.x) / Math.max(0.04, box.width);
    if (noseDelta > 0.06) {
      gazeDirection = 'right';
    } else if (noseDelta < -0.06) {
      gazeDirection = 'left';
    }
  }

  // BlazeFace bounds forehead-to-chin; add ~24% above face box for hair & crown headroom
  const headTopY = clamp(box.y - box.height * 0.24, 0, focalPoint.y);

  return {
    type: 'portrait',
    label: eyes ? 'Portrait (Eyes Detected)' : 'Portrait Subject',
    confidence: clamp(best.categories[0]?.score ?? 0.85, 0, 1),
    box,
    focalPoint,
    headTopY,
    eyes,
    gazeDirection,
    engine: 'mediapipe-face',
  };
}

/**
 * Pure adapter selecting the primary salient object from MediaPipe ObjectDetector output.
 */
export function extractObjectFromMediaPipeDetections(
  detections: readonly Detection[],
  imageWidth: number,
  imageHeight: number,
): DetectedSubject | null {
  if (detections.length === 0 || imageWidth <= 0 || imageHeight <= 0) {
    return null;
  }

  let best: Detection | null = null;
  let bestRank = -1;

  for (const det of detections) {
    if (!det.boundingBox) continue;
    const category = det.categories[0];
    const score = category?.score ?? 0;
    if (score < 0.28) continue;

    const normW = det.boundingBox.width / imageWidth;
    const normH = det.boundingBox.height / imageHeight;
    const area = normW * normH;
    // Ignore tiny background specks or full-frame background boxes
    if (area < 0.015 || area > 0.92) continue;

    const name = (category?.categoryName ?? 'subject').toLowerCase();
    const priorityBoost =
      name === 'person'
        ? 1.35
        : ['dog', 'cat', 'bird', 'horse', 'car', 'bicycle', 'motorcycle'].includes(
              name,
            )
          ? 1.15
          : 1.0;

    const rank = score * Math.sqrt(area) * priorityBoost;
    if (rank > bestRank) {
      bestRank = rank;
      best = det;
    }
  }

  if (!best?.boundingBox) {
    return null;
  }

  const bb = best.boundingBox;
  const rawLabel = best.categories[0]?.categoryName ?? 'Subject';
  const prettyLabel =
    rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1).toLowerCase();
  const isPerson = rawLabel.toLowerCase() === 'person';

  const box: NormalizedRect = {
    x: clamp(bb.originX / imageWidth, 0, 1),
    y: clamp(bb.originY / imageHeight, 0, 1),
    width: clamp(bb.width / imageWidth, 0.06, 1),
    height: clamp(bb.height / imageHeight, 0.06, 1),
  };

  const focalPoint: NormalizedPoint = {
    x: box.x + box.width * 0.5,
    y: box.y + box.height * (isPerson ? 0.22 : 0.42),
  };

  return {
    type: isPerson ? 'portrait' : 'object',
    label: isPerson ? 'Person Subject' : prettyLabel,
    confidence: clamp(best.categories[0]?.score ?? 0.6, 0, 1),
    box,
    focalPoint,
    headTopY: isPerson ? box.y : undefined,
    gazeDirection: 'center',
    engine: 'mediapipe-object',
  };
}

/**
 * Pure fast offscreen-canvas visual saliency fallback:
 * Computes 3×3 Sobel edge magnitude + local 5×5 luminance contrast + mild chroma salience
 * to locate the primary visual focal point on landscapes, architecture, SVG scenes, or offline photos.
 */
export function computeSaliencyDetectionFromImageData(
  imageData: PixelBufferLike,
): DetectedSubject {
  const { data, width, height } = imageData;
  if (width < 4 || height < 4 || data.length < width * height * 4) {
    return {
      type: 'saliency',
      label: 'Visual Saliency',
      confidence: 0.5,
      box: { x: 0.28, y: 0.26, width: 0.44, height: 0.46 },
      focalPoint: { x: 0.5, y: 0.42 },
      gazeDirection: 'center',
      engine: 'canvas-saliency',
    };
  }

  // Downsample to <= 96px wide for crisp sub-3ms deterministic saliency analysis
  const sampleW = Math.min(width, 96);
  const sampleH = Math.max(8, Math.round((height / width) * sampleW));
  const lum = new Float32Array(sampleW * sampleH);
  const chroma = new Float32Array(sampleW * sampleH);

  for (let sy = 0; sy < sampleH; sy++) {
    const srcY = Math.min(height - 1, Math.floor((sy / sampleH) * height));
    for (let sx = 0; sx < sampleW; sx++) {
      const srcX = Math.min(width - 1, Math.floor((sx / sampleW) * width));
      const pIdx = (srcY * width + srcX) * 4;
      const r = data[pIdx] / 255;
      const g = data[pIdx + 1] / 255;
      const b = data[pIdx + 2] / 255;
      const idx = sy * sampleW + sx;
      lum[idx] = 0.299 * r + 0.587 * g + 0.114 * b;
      chroma[idx] = Math.max(r, g, b) - Math.min(r, g, b);
    }
  }

  const saliency = new Float32Array(sampleW * sampleH);
  let maxSal = 0;

  for (let y = 2; y < sampleH - 2; y++) {
    for (let x = 2; x < sampleW - 2; x++) {
      const idx = y * sampleW + x;
      // 3x3 Sobel gradient
      const tl = lum[(y - 1) * sampleW + (x - 1)];
      const tc = lum[(y - 1) * sampleW + x];
      const tr = lum[(y - 1) * sampleW + (x + 1)];
      const ml = lum[y * sampleW + (x - 1)];
      const mr = lum[y * sampleW + (x + 1)];
      const bl = lum[(y + 1) * sampleW + (x - 1)];
      const bc = lum[(y + 1) * sampleW + x];
      const br = lum[(y + 1) * sampleW + (x + 1)];

      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      const edgeMag = Math.hypot(gx, gy);

      // Local 5x5 average luminance for contrast detection
      let localSum = 0;
      for (let ky = -2; ky <= 2; ky++) {
        const rowOffset = (y + ky) * sampleW;
        for (let kx = -2; kx <= 2; kx++) {
          localSum += lum[rowOffset + x + kx];
        }
      }
      const localContrast = Math.abs(lum[idx] - localSum / 25);

      const rawSal = edgeMag * 0.65 + localContrast * 1.15 + chroma[idx] * 0.22;
      saliency[idx] = rawSal;
      if (rawSal > maxSal) {
        maxSal = rawSal;
      }
    }
  }

  if (maxSal <= 1e-4) {
    return {
      type: 'saliency',
      label: 'Scene Composition',
      confidence: 0.55,
      box: { x: 0.28, y: 0.26, width: 0.44, height: 0.46 },
      focalPoint: { x: 0.5, y: 0.42 },
      gazeDirection: 'center',
      engine: 'canvas-saliency',
    };
  }

  // Emphasize peak salient detail (top threshold) so uniform skies don't drag centroid
  const threshold = maxSal * 0.36;
  let weightSum = 0;
  let sumX = 0;
  let sumY = 0;

  for (let y = 2; y < sampleH - 2; y++) {
    for (let x = 2; x < sampleW - 2; x++) {
      const s = saliency[y * sampleW + x];
      if (s < threshold) continue;
      const w = Math.pow(s / maxSal, 1.8);
      weightSum += w;
      sumX += (x / sampleW) * w;
      sumY += (y / sampleH) * w;
    }
  }

  if (weightSum <= 1e-6) {
    return {
      type: 'saliency',
      label: 'Scene Composition',
      confidence: 0.55,
      box: { x: 0.28, y: 0.26, width: 0.44, height: 0.46 },
      focalPoint: { x: 0.5, y: 0.42 },
      gazeDirection: 'center',
      engine: 'canvas-saliency',
    };
  }

  const cx = clamp(sumX / weightSum, 0.08, 0.92);
  const cy = clamp(sumY / weightSum, 0.08, 0.92);

  // Weighted dispersion around centroid to shape the salient subject box
  let varX = 0;
  let varY = 0;
  for (let y = 2; y < sampleH - 2; y++) {
    for (let x = 2; x < sampleW - 2; x++) {
      const s = saliency[y * sampleW + x];
      if (s < threshold) continue;
      const w = Math.pow(s / maxSal, 1.8);
      const dx = x / sampleW - cx;
      const dy = y / sampleH - cy;
      varX += dx * dx * w;
      varY += dy * dy * w;
    }
  }

  const halfW = clamp(Math.sqrt(varX / weightSum) * 1.45, 0.1, 0.34);
  const halfH = clamp(Math.sqrt(varY / weightSum) * 1.45, 0.1, 0.34);
  const x = clamp(cx - halfW, 0.02, 1 - halfW * 2);
  const y = clamp(cy - halfH, 0.02, 1 - halfH * 2);

  return {
    type: 'saliency',
    label: 'Visual Saliency Focal Area',
    confidence: clamp(0.6 + maxSal * 0.25, 0.6, 0.92),
    box: {
      x,
      y,
      width: clamp(halfW * 2, 0.16, 0.68),
      height: clamp(halfH * 2, 0.16, 0.68),
    },
    focalPoint: { x: cx, y: cy },
    gazeDirection: 'center',
    engine: 'canvas-saliency',
  };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error('Vision model initialization timed out.'));
    }, timeoutMs);

    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err: unknown) => {
        window.clearTimeout(timer);
        reject(err);
      },
    );
  });
}

async function getOrLoadFaceDetector(): Promise<FaceDetector | null> {
  if (detectorCache.faceDetector) {
    return detectorCache.faceDetector;
  }
  if (detectorCache.faceFailed) {
    return null;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  try {
    const vision = await withTimeout(
      import('@mediapipe/tasks-vision'),
      MODEL_LOAD_TIMEOUT_MS,
    );
    const fileset = await withTimeout(
      vision.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_BASE_URL),
      MODEL_LOAD_TIMEOUT_MS,
    );
    const detector = await withTimeout(
      vision.FaceDetector.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: FACE_MODEL_URL,
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        minDetectionConfidence: 0.45,
      }),
      MODEL_LOAD_TIMEOUT_MS,
    );
    detectorCache.faceDetector = detector;
    return detector;
  } catch {
    detectorCache.faceFailed = true;
    return null;
  }
}

async function getOrLoadObjectDetector(): Promise<ObjectDetector | null> {
  if (detectorCache.objectDetector) {
    return detectorCache.objectDetector;
  }
  if (detectorCache.objectFailed) {
    return null;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  try {
    const vision = await withTimeout(
      import('@mediapipe/tasks-vision'),
      MODEL_LOAD_TIMEOUT_MS,
    );
    const fileset = await withTimeout(
      vision.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_BASE_URL),
      MODEL_LOAD_TIMEOUT_MS,
    );
    const detector = await withTimeout(
      vision.ObjectDetector.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: OBJECT_MODEL_URL,
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        scoreThreshold: 0.3,
        maxResults: 5,
      }),
      MODEL_LOAD_TIMEOUT_MS,
    );
    detectorCache.objectDetector = detector;
    return detector;
  } catch {
    detectorCache.objectFailed = true;
    return null;
  }
}

/**
 * Rasterizes either a local HTMLImageElement or an inline SampleSceneArt <svg>
 * into an offscreen analysis canvas (capped at maxDimension px).
 */
export async function rasterizeSourceToCanvas(
  source: HTMLImageElement | SVGSVGElement | null,
  maxDimension = 640,
): Promise<HTMLCanvasElement | null> {
  if (!source || typeof document === 'undefined') {
    return null;
  }

  if (source instanceof HTMLImageElement) {
    if (source.naturalWidth <= 0 || source.naturalHeight <= 0) {
      return null;
    }
    const scale = Math.min(
      1,
      maxDimension / Math.max(source.naturalWidth, source.naturalHeight),
    );
    const w = Math.max(16, Math.round(source.naturalWidth * scale));
    const h = Math.max(16, Math.round(source.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      return null;
    }
    ctx.drawImage(source, 0, 0, w, h);
    return canvas;
  }

  // Quick probe: if 2D canvas context is unavailable (e.g. headless jsdom), return null immediately
  const probeCanvas = document.createElement('canvas');
  probeCanvas.width = 2;
  probeCanvas.height = 2;
  if (!probeCanvas.getContext('2d')) {
    return null;
  }

  // Serialize inline SVG sample scene to a temporary local Blob URL
  try {
    const serializer = new XMLSerializer();
    let svgMarkup = serializer.serializeToString(source);
    if (!svgMarkup.includes('xmlns=')) {
      svgMarkup = svgMarkup.replace(
        '<svg',
        '<svg xmlns="http://www.w3.org/2000/svg"',
      );
    }
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);

    try {
      const img = await withTimeout(
        new Promise<HTMLImageElement>((resolve, reject) => {
          const loader = new Image();
          loader.onload = () => resolve(loader);
          loader.onerror = () => reject(new Error('SVG rasterization failed'));
          loader.src = blobUrl;
        }),
        2000,
      );
      const canvas = document.createElement('canvas');
      canvas.width = maxDimension;
      canvas.height = Math.round(maxDimension / 1.6);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        return null;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas;
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
  } catch {
    return null;
  }
}

/**
 * Full 3-stage 100% client-side AI Best Framing Analysis pipeline:
 * 1. FaceDetector (portrait eyes & headroom priority)
 * 2. ObjectDetector (primary salient subject)
 * 3. Offscreen-canvas Sobel + contrast visual saliency fallback (always succeeds)
 */
export async function analyzeImageForFraming(
  canvas: HTMLCanvasElement | null,
  currentTransform: FramingTransform,
  options?: {
    fallbackSubjectHint?: DetectedSubject;
    runtimeHooks?: VisionRuntimeHooks;
    onStageChange?: (stageLabel: string) => void;
  },
): Promise<AiFramingAnalysisResult> {
  const notify = options?.onStageChange;

  if (canvas && canvas.width > 0 && canvas.height > 0) {
    // Stage 1: Face / Portrait Detection (MediaPipe)
    notify?.('Checking portrait faces & eyes locally...');
    try {
      let faceDetections: Detection[] | null = null;
      if (options?.runtimeHooks?.detectFaces) {
        faceDetections = await options.runtimeHooks.detectFaces(canvas);
      } else {
        const faceDetector = await getOrLoadFaceDetector();
        if (faceDetector) {
          faceDetections = faceDetector.detect(canvas).detections;
        }
      }

      if (faceDetections && faceDetections.length > 0) {
        const portrait = extractPortraitFromMediaPipeDetections(
          faceDetections,
          canvas.width,
          canvas.height,
        );
        if (portrait) {
          return recomputeAiFramingForViewport(
            portrait,
            currentTransform,
            'Portrait eyes & headroom analyzed locally via MediaPipe WASM.',
          );
        }
      }
    } catch {
      // Fall through gracefully to ObjectDetector / Canvas Saliency
    }

    // Stage 2: General Object Detection (MediaPipe)
    notify?.('Scanning primary subject locally...');
    try {
      let objectDetections: Detection[] | null = null;
      if (options?.runtimeHooks?.detectObjects) {
        objectDetections = await options.runtimeHooks.detectObjects(canvas);
      } else {
        const objectDetector = await getOrLoadObjectDetector();
        if (objectDetector) {
          objectDetections = objectDetector.detect(canvas).detections;
        }
      }

      if (objectDetections && objectDetections.length > 0) {
        const subject = extractObjectFromMediaPipeDetections(
          objectDetections,
          canvas.width,
          canvas.height,
        );
        if (subject) {
          return recomputeAiFramingForViewport(
            subject,
            currentTransform,
            `${subject.label} detected locally via MediaPipe Object Detector.`,
          );
        }
      }
    } catch {
      // Fall through gracefully to Canvas Saliency
    }

    // Stage 3: Fast Local Visual Saliency Fallback (Sobel Edge + Local Contrast)
    notify?.('Computing visual saliency map...');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const saliencySubject = computeSaliencyDetectionFromImageData({
        data: imgData.data,
        width: imgData.width,
        height: imgData.height,
      });
      return recomputeAiFramingForViewport(
        saliencySubject,
        currentTransform,
        'Analyzed locally via Visual Saliency (Sobel edge & contrast map).',
      );
    }
  }

  // Safe fallback if browser canvas 2D context is unavailable (e.g., headless jsdom)
  const fallbackSubject: DetectedSubject = options?.fallbackSubjectHint ?? {
    type: 'saliency',
    label: 'Scene Composition',
    confidence: 0.72,
    box: { x: 0.28, y: 0.24, width: 0.44, height: 0.48 },
    focalPoint: { x: 0.5, y: 0.42 },
    gazeDirection: 'center',
    engine: 'canvas-saliency',
  };

  return recomputeAiFramingForViewport(
    fallbackSubject,
    currentTransform,
    'Analyzed locally via Visual Saliency (lightweight mode).',
  );
}
