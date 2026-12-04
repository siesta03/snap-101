import type { CompositionChallengeSpec } from '../engine';
import type { AspectRatioPreset } from '../types/photography';

export type FramingSceneId =
  | 'street-portrait'
  | 'boulevard-musician'
  | 'glass-arcade';

export interface FramingSceneDefinition {
  id: FramingSceneId;
  name: string;
  subtitle: string;
  sourceAspect: number;
  initialAspectRatio: AspectRatioPreset;
  initialZoom: number;
  initialPanX: number;
  initialPanY: number;
  challenge: CompositionChallengeSpec;
}

export const FRAMING_SCENES: readonly FramingSceneDefinition[] = [
  {
    id: 'street-portrait',
    name: 'Golden Street Portrait',
    subtitle: 'Natural portrait facing right',
    sourceAspect: 1.6,
    initialAspectRatio: '3:2',
    initialZoom: 1.25,
    initialPanX: 0.08,
    initialPanY: 0.06,
    challenge: {
      id: 'challenge-portrait-power-point',
      title: 'Portrait Power Point & Headroom',
      instruction:
        "Place the subject's eyes on the upper-left rule-of-thirds power point with balanced headroom and open lead room to the right.",
      recommendedGuide: 'rule-of-thirds',
      mode: 'portrait-power-point',
      targetPoint: { x: 1 / 3, y: 1 / 3 },
      subjectFocalPoint: { x: 0.44, y: 0.45 },
      subjectHeadTopY: 0.34,
      gazeDirection: 'right',
    },
  },
  {
    id: 'boulevard-musician',
    name: 'Café Boulevard Story',
    subtitle: 'Street guitarist with sweeping avenue lines',
    sourceAspect: 1.6,
    initialAspectRatio: '3:2',
    initialZoom: 1.3,
    initialPanX: -0.1,
    initialPanY: 0.06,
    challenge: {
      id: 'challenge-golden-spiral',
      title: 'Golden Spiral Focal Curl',
      instruction:
        'Pan and zoom to nestle the street musician into the upper-right Golden Spiral focal curl while keeping the avenue sweeping in from the left.',
      recommendedGuide: 'fibonacci-spiral',
      mode: 'golden-spiral',
      targetPoint: { x: 0.618, y: 0.382 },
      subjectFocalPoint: { x: 0.48, y: 0.48 },
      subjectHeadTopY: 0.35,
      gazeDirection: 'left',
    },
  },
  {
    id: 'glass-arcade',
    name: 'Vaulted Glass Arcade',
    subtitle: 'Architectural corridor with converging arches',
    sourceAspect: 1.6,
    initialAspectRatio: '3:2',
    initialZoom: 1.35,
    initialPanX: 0.06,
    initialPanY: -0.06,
    challenge: {
      id: 'challenge-architectural-symmetry',
      title: 'Symmetry & Vanishing Point',
      instruction:
        'Align the corridor vanishing point squarely onto the dead-center symmetry crosshair so both diagonal leading lines balance evenly.',
      recommendedGuide: 'center-symmetry',
      mode: 'center-symmetry',
      targetPoint: { x: 0.5, y: 0.5 },
      subjectFocalPoint: { x: 0.58, y: 0.42 },
      gazeDirection: 'center',
    },
  },
] as const;

export function getFramingScene(id: FramingSceneId): FramingSceneDefinition {
  return FRAMING_SCENES.find((scene) => scene.id === id) ?? FRAMING_SCENES[0];
}
