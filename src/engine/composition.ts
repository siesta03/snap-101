import type {
  AspectRatioPreset,
  CompositionGuideType,
} from '../types/photography';
import { clamp } from './constants';

export const ASPECT_RATIO_VALUES: Record<AspectRatioPreset, number> = {
  '3:2': 3 / 2,
  '4:5': 4 / 5,
  '16:9': 16 / 9,
  '1:1': 1,
  '9:16': 9 / 16,
};

export const FRAMING_MIN_ZOOM = 1.0;
export const FRAMING_MAX_ZOOM = 3.0;
export const CHALLENGE_PASS_SCORE = 80;

export interface NormalizedPoint {
  x: number; // 0..1 from left to right
  y: number; // 0..1 from top to bottom
}

export interface FramingTransform {
  zoom: number;
  panX: number; // viewport width fraction
  panY: number; // viewport height fraction
  sourceAspect: number;
  viewportAspect: number;
}

export interface FramingBounds {
  renderedWidthRatio: number; // >= 1 (relative to viewport width)
  renderedHeightRatio: number; // >= 1 (relative to viewport height)
  maxPanX: number;
  maxPanY: number;
}

export interface ClampedPanResult {
  panX: number;
  panY: number;
  bounds: FramingBounds;
}

export type CompositionChallengeMode =
  | 'portrait-power-point'
  | 'golden-spiral'
  | 'center-symmetry';

export interface CompositionChallengeSpec {
  id: string;
  title: string;
  instruction: string;
  recommendedGuide: CompositionGuideType;
  mode: CompositionChallengeMode;
  targetPoint: NormalizedPoint;
  subjectFocalPoint: NormalizedPoint;
  subjectHeadTopY?: number;
  gazeDirection?: 'left' | 'right' | 'center';
}

export type CriterionStatus = 'good' | 'close' | 'adjust';

export interface ChallengeCriterionScore {
  label: string;
  points: number;
  maxPoints: number;
  status: CriterionStatus;
  hint: string;
}

export interface CompositionScoreResult {
  totalScore: number; // 0..100
  passed: boolean;
  projectedFocalPoint: NormalizedPoint;
  projectedHeadTopY?: number;
  breakdown: ChallengeCriterionScore[];
  summary: string;
}

export function getAspectRatioNumeric(preset: AspectRatioPreset): number {
  return ASPECT_RATIO_VALUES[preset];
}

export function calculateFramingBounds(
  zoom: number,
  sourceAspect: number,
  viewportAspect: number,
): FramingBounds {
  const safeZoom = clamp(
    Number.isFinite(zoom) ? zoom : FRAMING_MIN_ZOOM,
    FRAMING_MIN_ZOOM,
    FRAMING_MAX_ZOOM,
  );
  const safeSource =
    Number.isFinite(sourceAspect) && sourceAspect > 0 ? sourceAspect : 1.5;
  const safeViewport =
    Number.isFinite(viewportAspect) && viewportAspect > 0
      ? viewportAspect
      : 1.5;

  const baseWidthRatio =
    safeSource >= safeViewport ? safeSource / safeViewport : 1;
  const baseHeightRatio =
    safeSource < safeViewport ? safeViewport / safeSource : 1;

  const renderedWidthRatio = baseWidthRatio * safeZoom;
  const renderedHeightRatio = baseHeightRatio * safeZoom;

  return {
    renderedWidthRatio,
    renderedHeightRatio,
    maxPanX: Math.max(0, (renderedWidthRatio - 1) / 2),
    maxPanY: Math.max(0, (renderedHeightRatio - 1) / 2),
  };
}

export function clampPanOffsets(
  panX: number,
  panY: number,
  zoom: number,
  sourceAspect: number,
  viewportAspect: number,
): ClampedPanResult {
  const bounds = calculateFramingBounds(zoom, sourceAspect, viewportAspect);
  return {
    panX: clamp(
      Number.isFinite(panX) ? panX : 0,
      -bounds.maxPanX,
      bounds.maxPanX,
    ),
    panY: clamp(
      Number.isFinite(panY) ? panY : 0,
      -bounds.maxPanY,
      bounds.maxPanY,
    ),
    bounds,
  };
}

export function projectSourcePointToViewport(
  point: NormalizedPoint,
  transform: FramingTransform,
): NormalizedPoint {
  const { panX, panY, bounds } = clampPanOffsets(
    transform.panX,
    transform.panY,
    transform.zoom,
    transform.sourceAspect,
    transform.viewportAspect,
  );

  return {
    x: 0.5 + panX + (point.x - 0.5) * bounds.renderedWidthRatio,
    y: 0.5 + panY + (point.y - 0.5) * bounds.renderedHeightRatio,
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

function toStatus(points: number, maxPoints: number): CriterionStatus {
  const ratio = maxPoints > 0 ? points / maxPoints : 0;
  if (ratio >= 0.8) {
    return 'good';
  }
  if (ratio >= 0.45) {
    return 'close';
  }
  return 'adjust';
}

export function scoreCompositionChallenge(
  challenge: CompositionChallengeSpec,
  transform: FramingTransform,
): CompositionScoreResult {
  const focal = projectSourcePointToViewport(
    challenge.subjectFocalPoint,
    transform,
  );
  const headTopY =
    challenge.subjectHeadTopY !== undefined
      ? projectSourcePointToViewport(
          { x: challenge.subjectFocalPoint.x, y: challenge.subjectHeadTopY },
          transform,
        ).y
      : undefined;

  const breakdown: ChallengeCriterionScore[] = [];

  if (challenge.mode === 'portrait-power-point') {
    const dist = Math.hypot(
      focal.x - challenge.targetPoint.x,
      focal.y - challenge.targetPoint.y,
    );
    const powerPts = proximityScore(dist, 0.045, 0.28, 45);
    breakdown.push({
      label: 'Upper-Left Power Point',
      points: powerPts,
      maxPoints: 45,
      status: toStatus(powerPts, 45),
      hint:
        powerPts >= 36
          ? 'Eyes sit right on the upper-left rule-of-thirds intersection.'
          : focal.x > challenge.targetPoint.x + 0.05
            ? 'Pan the image left so the subject moves toward the left third.'
            : 'Nudge framing slightly to align the eyes onto the upper-left crosspoint.',
    });

    // Headroom ideal band: crown between 8% and 22% from top edge
    const crown = headTopY ?? Math.max(0, focal.y - 0.14);
    let headroomPts: number;
    let headroomHint = 'Balanced headroom above the subject.';
    if (crown < 0.03) {
      headroomPts = 0;
      headroomHint = 'Top of head is clipped—pan downward or zoom out slightly.';
    } else if (crown >= 0.08 && crown <= 0.22) {
      headroomPts = 30;
    } else if (crown < 0.08) {
      headroomPts = Math.round(30 * ((crown - 0.03) / 0.05));
      headroomHint = 'Slightly tight headroom—give a bit more breathing room at the top.';
    } else {
      headroomPts = proximityScore(crown - 0.22, 0, 0.18, 30);
      headroomHint = 'Too much empty space above the head—zoom in or pan slightly upward.';
    }
    breakdown.push({
      label: 'Balanced Headroom',
      points: headroomPts,
      maxPoints: 30,
      status: toStatus(headroomPts, 30),
      hint: headroomHint,
    });

    // Lead room: subject gazes right => open frame space on right (1 - focal.x >= 0.56)
    const rightRoom = 1 - focal.x;
    const leadPts =
      rightRoom >= 0.56
        ? 25
        : proximityScore(0.56 - rightRoom, 0, 0.26, 25);
    breakdown.push({
      label: 'Gaze & Lead Room',
      points: leadPts,
      maxPoints: 25,
      status: toStatus(leadPts, 25),
      hint:
        leadPts >= 20
          ? 'Generous open space in the direction of gaze.'
          : 'Leave more breathing room on the right where the subject is looking.',
    });
  } else if (challenge.mode === 'golden-spiral') {
    const dist = Math.hypot(
      focal.x - challenge.targetPoint.x,
      focal.y - challenge.targetPoint.y,
    );
    const curlPts = proximityScore(dist, 0.05, 0.3, 55);
    breakdown.push({
      label: 'Golden Spiral Focal Curl',
      points: curlPts,
      maxPoints: 55,
      status: toStatus(curlPts, 55),
      hint:
        curlPts >= 44
          ? 'Subject locks cleanly into the Golden Spiral focal curl.'
          : focal.x < challenge.targetPoint.x - 0.05
            ? 'Pan the scene right to guide the subject into the right-hand spiral curl.'
            : 'Fine-tune pan and zoom toward the upper-right Golden Ratio intersection.',
    });

    // Open street approach leading in from the left (focal.x >= 0.54)
    const leftApproachPts =
      focal.x >= 0.54 ? 25 : proximityScore(0.54 - focal.x, 0, 0.24, 25);
    breakdown.push({
      label: 'Leading Street Approach',
      points: leftApproachPts,
      maxPoints: 25,
      status: toStatus(leftApproachPts, 25),
      hint:
        leftApproachPts >= 20
          ? 'Open boulevard on the left leads the eye cleanly toward the subject.'
          : 'Open up more street context on the left side of the frame.',
    });

    const crown = headTopY ?? focal.y - 0.12;
    const verticalPts =
      crown >= 0.08 && crown <= 0.32 && focal.y <= 0.72
        ? 20
        : crown < 0.04
          ? 0
          : 10;
    breakdown.push({
      label: 'Vertical Breathing Room',
      points: verticalPts,
      maxPoints: 20,
      status: toStatus(verticalPts, 20),
      hint:
        verticalPts >= 16
          ? 'Clean vertical margin with no awkward clipping.'
          : 'Adjust vertical pan so the subject sits comfortably inside the frame.',
    });
  } else {
    // Architectural Center Symmetry & Vanishing Point
    const horizDist = Math.abs(focal.x - challenge.targetPoint.x);
    const horizPts = proximityScore(horizDist, 0.025, 0.18, 50);
    breakdown.push({
      label: 'Horizontal Symmetry Axis',
      points: horizPts,
      maxPoints: 50,
      status: toStatus(horizPts, 50),
      hint:
        horizPts >= 40
          ? 'Vanishing point sits squarely on the vertical center axis.'
          : focal.x > 0.5
            ? 'Pan left to pull the vanishing point onto the center line.'
            : 'Pan right to pull the vanishing point onto the center line.',
    });

    const vertDist = Math.abs(focal.y - challenge.targetPoint.y);
    const vertPts = proximityScore(vertDist, 0.035, 0.22, 35);
    breakdown.push({
      label: 'Horizon & Vanishing Height',
      points: vertPts,
      maxPoints: 35,
      status: toStatus(vertPts, 35),
      hint:
        vertPts >= 28
          ? 'Converging diagonals intersect cleanly at center frame.'
          : focal.y < 0.5
            ? 'Pan slightly downward to center the vanishing point vertically.'
            : 'Pan slightly upward to center the vanishing point vertically.',
    });

    const zoomPts =
      transform.zoom >= 1.1 && transform.zoom <= 2.1
        ? 15
        : transform.zoom < 1.1
          ? 12
          : 8;
    breakdown.push({
      label: 'Symmetrical Arch Framing',
      points: zoomPts,
      maxPoints: 15,
      status: toStatus(zoomPts, 15),
      hint:
        zoomPts >= 12
          ? 'Framing preserves both flanking architectural leading lines.'
          : 'Zoom out slightly so both sides of the symmetrical corridor stay visible.',
    });
  }

  const totalScore = clamp(
    breakdown.reduce((acc, item) => acc + item.points, 0),
    0,
    100,
  );
  const passed = totalScore >= CHALLENGE_PASS_SCORE;

  const summary = passed
    ? 'Challenge nailed — strong, intentional composition!'
    : totalScore >= 60
      ? 'Close! Fine-tune pan or zoom to lock onto the guide.'
      : 'Drag to pan and zoom the frame to align with the target guide.';

  return {
    totalScore,
    passed,
    projectedFocalPoint: focal,
    projectedHeadTopY: headTopY,
    breakdown,
    summary,
  };
}
