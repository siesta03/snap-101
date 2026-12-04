import type { CameraSettings } from '../types/photography';
import type { SimulatorSceneId } from './scenes';

export type LessonDifficulty = 'Beginner' | 'Intermediate';

export type LessonWidgetKind =
  | 'exposure-triangle'
  | 'depth-of-field'
  | 'motion-shutter'
  | 'white-balance'
  | 'focal-compression';

export interface LessonVisualCard {
  title: string;
  metric: string;
  caption: string;
}

export interface LessonDoAvoidPair {
  doRule: string;
  avoidRule: string;
}

export interface LessonSimulatorPreset {
  sceneId: SimulatorSceneId;
  label: string;
  settings: Partial<CameraSettings>;
}

export interface LessonDefinition {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  difficulty: LessonDifficulty;
  durationMinutes: number;
  takeaway: string;
  widgetKind: LessonWidgetKind;
  visualCards: readonly LessonVisualCard[];
  doAvoid: readonly LessonDoAvoidPair[];
  simulatorPreset: LessonSimulatorPreset;
}

export const LESSONS: readonly LessonDefinition[] = [
  {
    id: 'exposure-triangle',
    slug: 'exposure-triangle',
    title: 'The Exposure Triangle',
    subtitle: 'Balancing Aperture, Shutter, ISO',
    difficulty: 'Beginner',
    durationMinutes: 3,
    takeaway:
      'Every full stop you brighten with one control can be traded evenly with another—only the creative side effect changes.',
    widgetKind: 'exposure-triangle',
    visualCards: [
      {
        title: 'Aperture',
        metric: 'f/1.4 – f/22',
        caption: 'Controls lens opening size and background bokeh depth.',
      },
      {
        title: 'Shutter Speed',
        metric: '1/4000s – 20s',
        caption: 'Controls exposure duration and freezes or blurs motion.',
      },
      {
        title: 'ISO',
        metric: 'ISO 100 – 25600',
        caption: 'Amplifies sensor signal at the trade-off of visible grain.',
      },
    ],
    doAvoid: [
      {
        doRule: 'Set aperture or shutter for your creative goal first, then balance exposure with the other two.',
        avoidRule: 'Changing all three settings randomly without watching the EV meter.',
      },
      {
        doRule: 'Use reciprocal trades: +1 stop ISO cancels -1 stop faster shutter speed.',
        avoidRule: 'Leaving ISO maxed out outdoors in bright daylight.',
      },
      {
        doRule: 'Aim near 0.0 EV as a starting baseline before styling mood brighter or darker.',
        avoidRule: 'Clipping bright skies above +2.0 EV where highlight texture vanishes.',
      },
    ],
    simulatorPreset: {
      sceneId: 'golden-hour-street',
      label: 'Balanced Golden Hour · f/2.8 · 1/250s · ISO 200',
      settings: {
        aperture: 2.8,
        shutterSeconds: 1 / 250,
        iso: 200,
        whiteBalanceK: 5500,
        focalLengthMm: 50,
        sensorFormat: 'full-frame',
        mode: 'M',
      },
    },
  },
  {
    id: 'depth-of-field-bokeh',
    slug: 'depth-of-field-bokeh',
    title: 'Depth of Field & Bokeh',
    subtitle: 'Aperture in Practice',
    difficulty: 'Beginner',
    durationMinutes: 3,
    takeaway:
      'Lower f-numbers open the iris wider for creamy background separation; higher f-numbers keep foreground and skyline crisp together.',
    widgetKind: 'depth-of-field',
    visualCards: [
      {
        title: 'Wide Open',
        metric: 'f/1.4 – f/2.0',
        caption: 'Razor-thin focus plane with glowing circular bokeh orbs.',
      },
      {
        title: 'Environmental',
        metric: 'f/4.0 – f/5.6',
        caption: 'Sharp portraits while keeping recognizable street context.',
      },
      {
        title: 'Deep Focus',
        metric: 'f/8.0 – f/16',
        caption: 'Front-to-back clarity for architecture, groups, and landscapes.',
      },
    ],
    doAvoid: [
      {
        doRule: 'Create physical distance between your subject and background to amplify bokeh.',
        avoidRule: 'Placing subjects flat against a cluttered wall and expecting heavy blur.',
      },
      {
        doRule: 'Stop down to f/4–f/5.6 for couples or groups so every face stays sharp.',
        avoidRule: 'Shooting multi-row group portraits wide open at f/1.4.',
      },
      {
        doRule: 'Pair wider apertures with longer focal lengths (85mm+) for soft specular discs.',
        avoidRule: 'Stopping down to f/22 unnecessarily, which starves light and softens detail.',
      },
    ],
    simulatorPreset: {
      sceneId: 'night-city-bokeh',
      label: 'Creamy Night Bokeh · f/1.4 · 1/250s · 85mm',
      settings: {
        aperture: 1.4,
        shutterSeconds: 1 / 250,
        iso: 800,
        whiteBalanceK: 3800,
        focalLengthMm: 85,
        sensorFormat: 'full-frame',
        mode: 'M',
      },
    },
  },
  {
    id: 'freezing-vs-motion',
    slug: 'freezing-vs-motion',
    title: 'Freezing vs. Showing Motion',
    subtitle: 'Shutter Speed',
    difficulty: 'Beginner',
    durationMinutes: 3,
    takeaway:
      'Fast shutters lock fast action tack-sharp; slow shutters paint velocity and light trails—just watch the 1/f handheld shake limit.',
    widgetKind: 'motion-shutter',
    visualCards: [
      {
        title: 'Action Freeze',
        metric: '1/500s – 1/2000s',
        caption: 'Stops cyclists, runners, and spinning spokes crisp in mid-air.',
      },
      {
        title: 'Handheld Rule',
        metric: 't ≤ 1 / focal mm',
        caption: 'At 50mm keep shutter at 1/60s or faster to prevent camera shake.',
      },
      {
        title: 'Creative Trails',
        metric: '1/30s – 2s',
        caption: 'Turns moving traffic headlights and taillights into flowing streaks.',
      },
    ],
    doAvoid: [
      {
        doRule: 'Use 1/500s or faster whenever crisp action or sports motion is the priority.',
        avoidRule: 'Shooting handheld below 1/focal-length without bracing or a tripod.',
      },
      {
        doRule: 'Drop to 1/15s–1/4s with a steady stance to convey speed in street traffic.',
        avoidRule: 'Forgetting to narrow aperture or lower ISO when slowing the shutter.',
      },
      {
        doRule: 'Account for APS-C crop factor when checking your minimum safe handheld shutter.',
        avoidRule: 'Assuming 1/60s is safe on a telephoto 135mm lens handheld.',
      },
    ],
    simulatorPreset: {
      sceneId: 'night-city-bokeh',
      label: 'Night Light Trails · 1/15s · f/5.6 · ISO 800',
      settings: {
        aperture: 5.6,
        shutterSeconds: 1 / 15,
        iso: 800,
        whiteBalanceK: 3800,
        focalLengthMm: 50,
        sensorFormat: 'full-frame',
        mode: 'M',
      },
    },
  },
  {
    id: 'white-balance-kelvin',
    slug: 'white-balance-kelvin',
    title: 'White Balance & Color Temperature',
    subtitle: 'Kelvin Explained',
    difficulty: 'Intermediate',
    durationMinutes: 4,
    takeaway:
      'Matching camera Kelvin to ambient light keeps whites neutral; dialing Kelvin lower shifts blue/cool, while dialing higher shifts warm/amber.',
    widgetKind: 'white-balance',
    visualCards: [
      {
        title: 'Lower Than Scene',
        metric: '2500K – 4000K',
        caption: 'Tells the camera light is orange, cooling daylight into crisp blue.',
      },
      {
        title: 'Matched Neutral',
        metric: '≈ Ambient K',
        caption: 'Cancels illuminant tint so skin tones and highlights read accurately.',
      },
      {
        title: 'Higher Than Scene',
        metric: '6500K – 9000K',
        caption: 'Adds golden amber warmth—great for enhancing sunset glow.',
      },
    ],
    doAvoid: [
      {
        doRule: 'Lock a manual Kelvin value across a shoot so consecutive frames match consistently.',
        avoidRule: 'Leaving Auto WB on during golden hour if it strips away warm sunset tones.',
      },
      {
        doRule: 'Dial slightly higher Kelvin (6500K–7500K) in open shade to warm cool skin tones.',
        avoidRule: 'Confusing light-source Kelvin with the resulting camera shift direction.',
      },
      {
        doRule: 'Use neutral reference surfaces (grey pavement, white shirts) to judge casts.',
        avoidRule: 'Judging color balance against bright tinted UI chrome around your preview.',
      },
    ],
    simulatorPreset: {
      sceneId: 'golden-hour-street',
      label: 'Warm Golden Cast · 7500K on 5500K Street',
      settings: {
        aperture: 2.8,
        shutterSeconds: 1 / 250,
        iso: 200,
        whiteBalanceK: 7500,
        focalLengthMm: 50,
        sensorFormat: 'full-frame',
        mode: 'M',
      },
    },
  },
  {
    id: 'focal-length-compression',
    slug: 'focal-length-compression',
    title: 'Focal Length & Perspective Compression',
    subtitle: '18mm vs. 50mm vs. 85mm',
    difficulty: 'Intermediate',
    durationMinutes: 4,
    takeaway:
      'Stepping back with a longer focal length keeps your subject the same size while magnifying and compressing the distant background right behind them.',
    widgetKind: 'focal-compression',
    visualCards: [
      {
        title: 'Wide Angle',
        metric: '18mm – 24mm',
        caption: 'Expands distance, emphasizes foregrounds, and fits sweeping streets.',
      },
      {
        title: 'Standard Prime',
        metric: '35mm – 50mm',
        caption: 'Natural human-eye perspective ideal for everyday storytelling.',
      },
      {
        title: 'Portrait Telephoto',
        metric: '85mm – 135mm',
        caption: 'Flattens facial proportions and pulls skylines dramatically closer.',
      },
    ],
    doAvoid: [
      {
        doRule: 'Step back and shoot at 85mm–135mm for flattering headshots and clean backgrounds.',
        avoidRule: 'Shooting tight close-up portraits inches away with an 18mm wide lens.',
      },
      {
        doRule: 'Use 18mm–24mm intentionally when environmental context and dramatic depth matter.',
        avoidRule: 'Thinking zoom alone changes perspective—your camera distance drives it.',
      },
      {
        doRule: 'Remember APS-C 1.5× turns a 50mm lens into a 75mm-equivalent portrait lens.',
        avoidRule: 'Keeping the same slow shutter speed when zooming from 24mm out to 135mm.',
      },
    ],
    simulatorPreset: {
      sceneId: 'golden-hour-street',
      label: '85mm Portrait Compression · f/2.0 · 1/500s',
      settings: {
        aperture: 2.0,
        shutterSeconds: 1 / 500,
        iso: 200,
        whiteBalanceK: 5500,
        focalLengthMm: 85,
        sensorFormat: 'full-frame',
        mode: 'M',
      },
    },
  },
] as const;

export function getLessonById(id: string): LessonDefinition | undefined {
  return LESSONS.find((lesson) => lesson.id === id);
}
