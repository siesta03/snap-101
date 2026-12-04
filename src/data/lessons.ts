import type {
  CameraSettings,
  FocusPlane,
  StabilizationMode,
} from '../types/photography';
import type { LightingPresetId } from './lightingPresets';
import type { SimulatorSceneId } from './scenes';

export type LessonDifficulty = 'Beginner' | 'Intermediate';

export type LessonVisualKind =
  | 'exposure-triangle'
  | 'aperture-blades'
  | 'shutter-curtain'
  | 'white-balance'
  | 'focal-compression'
  | 'astrophotography-500'
  | 'daylight-shutter'
  | 'handheld-shake'
  | 'focus-planes'
  | 'lighting-ratio';

export interface LessonVisualCard {
  title: string;
  metric: string;
  caption: string;
}

export interface LessonDoAvoidPair {
  doRule: string;
  avoidRule: string;
}

export interface LessonQuizQuestion {
  question: string;
  options: readonly [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
}

export interface LessonSimulatorPreset {
  sceneId: SimulatorSceneId;
  label: string;
  settings: Partial<CameraSettings>;
  stabilization?: StabilizationMode;
  focusPlane?: FocusPlane;
}

export type LessonPracticeTarget =
  | {
      kind: 'simulator';
      ctaLabel: string;
      preset: LessonSimulatorPreset;
    }
  | {
      kind: 'lighting';
      ctaLabel: string;
      presetId: LightingPresetId;
      label: string;
    };

export interface LessonDefinition {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  difficulty: LessonDifficulty;
  durationMinutes: number;
  takeaway: string;
  visualKind: LessonVisualKind;
  videoUrl?: string;
  keywords: readonly string[];
  visualCards: readonly LessonVisualCard[];
  doAvoid: readonly LessonDoAvoidPair[];
  quiz: LessonQuizQuestion;
  practiceTarget: LessonPracticeTarget;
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
    visualKind: 'exposure-triangle',
    keywords: [
      'exposure',
      'triangle',
      'stops',
      'ev',
      'aperture',
      'shutter',
      'iso',
      'reciprocity',
      'manual',
    ],
    visualCards: [
      {
        title: 'Aperture',
        metric: 'f/1.4 – f/22',
        caption: 'Controls lens opening size and background bokeh depth.',
      },
      {
        title: 'Shutter Speed',
        metric: '1/4000s – 30s',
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
        doRule:
          'Set aperture or shutter for your creative goal first, then balance exposure with the other two.',
        avoidRule:
          'Changing all three settings randomly without watching the EV meter.',
      },
      {
        doRule:
          'Use reciprocal trades: +1 stop ISO cancels -1 stop faster shutter speed.',
        avoidRule: 'Leaving ISO maxed out outdoors in bright daylight.',
      },
      {
        doRule:
          'Aim near 0.0 EV as a starting baseline before styling mood brighter or darker.',
        avoidRule:
          'Clipping bright skies above +2.0 EV where highlight texture vanishes.',
      },
    ],
    quiz: {
      question:
        'Your exposure is balanced at f/2.8, 1/250s, ISO 200. If you speed up the shutter by 1 stop to 1/500s, which single change keeps exposure identical?',
      options: [
        'Raise ISO by 1 stop from ISO 200 to ISO 400',
        'Close aperture by 1 stop from f/2.8 to f/4.0',
        'Lower ISO by 1 stop from ISO 200 to ISO 100',
      ],
      correctIndex: 0,
      explanation:
        'Cutting exposure time in half (-1 EV) is balanced exactly by doubling sensor sensitivity to ISO 400 (+1 EV).',
    },
    practiceTarget: {
      kind: 'simulator',
      ctaLabel: 'Try This in Simulator',
      preset: {
        sceneId: 'golden-hour-street',
        label: 'Balanced Golden Hour · f/2.8 · 1/250s · ISO 200',
        stabilization: 'handheld',
        focusPlane: 'subject',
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
    visualKind: 'aperture-blades',
    keywords: [
      'aperture',
      'bokeh',
      'depth of field',
      'dof',
      'blur',
      'f-stop',
      'iris',
      'diaphragm',
      'portrait',
    ],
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
        doRule:
          'Create physical distance between your subject and background to amplify bokeh.',
        avoidRule:
          'Placing subjects flat against a cluttered wall and expecting heavy blur.',
      },
      {
        doRule:
          'Stop down to f/4–f/5.6 for couples or groups so every face stays sharp.',
        avoidRule: 'Shooting multi-row group portraits wide open at f/1.4.',
      },
      {
        doRule:
          'Pair wider apertures with longer focal lengths (85mm+) for soft specular discs.',
        avoidRule:
          'Stopping down to f/22 unnecessarily, which starves light and softens detail.',
      },
    ],
    quiz: {
      question:
        'You are photographing three friends standing slightly staggered in depth and want all three faces sharp. Which aperture is the safest choice?',
      options: ['f/1.4', 'f/5.6', 'f/1.8'],
      correctIndex: 1,
      explanation:
        'Stopping down to f/5.6 narrows the light cone through the iris, deepening the zone of sharp focus across staggered subjects.',
    },
    practiceTarget: {
      kind: 'simulator',
      ctaLabel: 'Try This in Simulator',
      preset: {
        sceneId: 'night-city-bokeh',
        label: 'Creamy Night Bokeh · f/1.4 · 1/250s · 85mm',
        stabilization: 'handheld',
        focusPlane: 'subject',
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
  },
  {
    id: 'freezing-vs-motion',
    slug: 'freezing-vs-motion',
    title: 'Freezing vs. Showing Motion',
    subtitle: 'Shutter Speed',
    difficulty: 'Beginner',
    durationMinutes: 3,
    takeaway:
      'Fast shutters lock fast action tack-sharp; slow shutters paint velocity and light trails—just steady the camera when going slow.',
    visualKind: 'shutter-curtain',
    keywords: [
      'shutter speed',
      'motion blur',
      'freeze',
      'action',
      'sports',
      'light trails',
      'curtain',
      'panning',
    ],
    visualCards: [
      {
        title: 'Action Freeze',
        metric: '1/500s – 1/2000s',
        caption: 'Stops cyclists, runners, and spinning spokes crisp in mid-air.',
      },
      {
        title: 'Natural Cadence',
        metric: '1/125s – 1/250s',
        caption: 'Crisp everyday street portraits with subtle life in motion.',
      },
      {
        title: 'Creative Trails',
        metric: '1/30s – 2s',
        caption:
          'Turns moving traffic headlights and taillights into flowing streaks.',
      },
    ],
    doAvoid: [
      {
        doRule:
          'Use 1/500s or faster whenever crisp action or sports motion is the priority.',
        avoidRule:
          'Shooting handheld below 1/focal-length without bracing or a tripod.',
      },
      {
        doRule:
          'Drop to 1/15s–1/4s on a tripod to paint flowing light trails in street traffic.',
        avoidRule:
          'Forgetting to narrow aperture or lower ISO when slowing the shutter.',
      },
      {
        doRule:
          'Match shutter speed to subject velocity and distance across the frame.',
        avoidRule:
          'Assuming 1/60s will freeze a sprinting cyclist crossing close to the lens.',
      },
    ],
    quiz: {
      question:
        'A cyclist is speeding sideways across the street and you want every spoke frozen tack-sharp. Which shutter speed should you pick?',
      options: ['1/15s', '1/1000s', '1/30s'],
      correctIndex: 1,
      explanation:
        'A fast 1/1000s shutter slit exposes the sensor briefly enough to lock rapid lateral motion crisp with zero streak.',
    },
    practiceTarget: {
      kind: 'simulator',
      ctaLabel: 'Try This in Simulator',
      preset: {
        sceneId: 'night-city-bokeh',
        label: 'Night Light Trails · 1/15s · f/5.6 · Tripod',
        stabilization: 'tripod',
        focusPlane: 'subject',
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
    visualKind: 'white-balance',
    keywords: [
      'white balance',
      'kelvin',
      'color temperature',
      'warm',
      'cool',
      'tungsten',
      'daylight',
      'shade',
      'tint',
    ],
    visualCards: [
      {
        title: 'Lower Than Scene',
        metric: '2500K – 4000K',
        caption:
          'Tells the camera light is orange, cooling daylight into crisp blue.',
      },
      {
        title: 'Matched Neutral',
        metric: '≈ Ambient K',
        caption:
          'Cancels illuminant tint so skin tones and highlights read accurately.',
      },
      {
        title: 'Higher Than Scene',
        metric: '6500K – 9000K',
        caption: 'Adds golden amber warmth—great for enhancing sunset glow.',
      },
    ],
    doAvoid: [
      {
        doRule:
          'Lock a manual Kelvin value across a shoot so consecutive frames match consistently.',
        avoidRule:
          'Leaving Auto WB on during golden hour if it strips away warm sunset tones.',
      },
      {
        doRule:
          'Dial slightly higher Kelvin (6500K–7500K) in open shade to warm cool skin tones.',
        avoidRule:
          'Confusing light-source Kelvin with the resulting camera shift direction.',
      },
      {
        doRule:
          'Use neutral reference surfaces (grey pavement, white shirts) to judge casts.',
        avoidRule:
          'Judging color balance against bright tinted UI chrome around your preview.',
      },
    ],
    quiz: {
      question:
        'You are shooting in 5500K daylight and want to give the scene a richer, warmer golden-hour glow directly in-camera. How should you adjust Kelvin?',
      options: [
        'Dial Kelvin higher (around 7000K–7500K)',
        'Dial Kelvin lower (around 3200K)',
        'Keep Kelvin locked at 4000K',
      ],
      correctIndex: 0,
      explanation:
        'Setting camera Kelvin higher than the 5500K ambient light tells the sensor the scene is cool, adding golden amber warmth.',
    },
    practiceTarget: {
      kind: 'simulator',
      ctaLabel: 'Try This in Simulator',
      preset: {
        sceneId: 'golden-hour-street',
        label: 'Warm Golden Cast · 7500K on 5500K Street',
        stabilization: 'handheld',
        focusPlane: 'subject',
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
  },
  {
    id: 'focal-length-compression',
    slug: 'focal-length-compression',
    title: 'Focal Length & Perspective Compression',
    subtitle: '24mm vs. 50mm vs. 85mm vs. 135mm',
    difficulty: 'Intermediate',
    durationMinutes: 4,
    takeaway:
      'Stepping back with a longer focal length keeps your subject the same size while magnifying and compressing the distant background right behind them.',
    visualKind: 'focal-compression',
    keywords: [
      'focal length',
      'compression',
      'perspective',
      'wide angle',
      'telephoto',
      'fov',
      '24mm',
      '50mm',
      '85mm',
      '135mm',
      'crop factor',
    ],
    visualCards: [
      {
        title: 'Wide Angle',
        metric: '18mm – 24mm',
        caption:
          'Expands distance, emphasizes foregrounds, and fits sweeping streets.',
      },
      {
        title: 'Standard Prime',
        metric: '35mm – 50mm',
        caption: 'Natural human-eye perspective ideal for everyday storytelling.',
      },
      {
        title: 'Portrait Telephoto',
        metric: '85mm – 135mm',
        caption:
          'Flattens facial proportions and pulls skylines dramatically closer.',
      },
    ],
    doAvoid: [
      {
        doRule:
          'Step back and shoot at 85mm–135mm for flattering headshots and clean backgrounds.',
        avoidRule:
          'Shooting tight close-up portraits inches away with an 18mm wide lens.',
      },
      {
        doRule:
          'Use 18mm–24mm intentionally when environmental context and dramatic depth matter.',
        avoidRule:
          'Thinking zoom alone changes perspective—your camera-to-subject distance drives it.',
      },
      {
        doRule:
          'Remember APS-C 1.5× turns a 50mm lens into a 75mm-equivalent portrait lens.',
        avoidRule:
          'Keeping the same slow shutter speed when zooming from 24mm out to 135mm.',
      },
    ],
    quiz: {
      question:
        'When you step further back and switch from 24mm to 135mm while keeping your portrait subject the same height in frame, what happens to the distant skyline?',
      options: [
        'It shrinks and looks much farther away',
        'It magnifies and appears dramatically closer behind the subject',
        'Its apparent scale stays identical to 24mm',
      ],
      correctIndex: 1,
      explanation:
        'A narrower field of view from farther away crops a much smaller slice of the background, magnifying it relative to the subject.',
    },
    practiceTarget: {
      kind: 'simulator',
      ctaLabel: 'Try This in Simulator',
      preset: {
        sceneId: 'golden-hour-street',
        label: '85mm Portrait Compression · f/2.0 · 1/500s',
        stabilization: 'handheld',
        focusPlane: 'subject',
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
  },
  {
    id: 'astrophotography-500-rule',
    slug: 'astrophotography-500-rule',
    title: 'Astrophotography & The 500 Rule',
    subtitle: 'Pinpoint Stars Without Trails',
    difficulty: 'Intermediate',
    durationMinutes: 4,
    takeaway:
      'Divide 500 by your effective focal length to find the longest exposure before Earth’s rotation smears pinpoint stars into trails.',
    visualKind: 'astrophotography-500',
    keywords: [
      'astrophotography',
      'astro',
      '500 rule',
      'night sky',
      'stars',
      'milky way',
      'star trails',
      'tripod',
      'long exposure',
    ],
    visualCards: [
      {
        title: 'The 500 Rule',
        metric: 't ≤ 500 / f_eq',
        caption:
          'At 18mm full-frame you get ~27s max; at 35mm the sharp limit drops to ~14s.',
      },
      {
        title: 'Wide & Fast Glass',
        metric: '18mm–24mm · f/2.0',
        caption:
          'Wide lenses allow longer exposures and wide apertures gather faint starlight.',
      },
      {
        title: 'Tripod & Infinity',
        metric: 'Tripod · Focus ∞',
        caption:
          'Lock the camera on a tripod and focus precisely on the background stars.',
      },
    ],
    doAvoid: [
      {
        doRule:
          'Mount on a sturdy tripod and shoot wide open (f/1.4–f/2.8) at ISO 1600–3200.',
        avoidRule:
          'Trying to handhold multi-second exposures of the night sky.',
      },
      {
        doRule:
          'Factor in APS-C crop factor (500 / (f × 1.5)) so stars stay pinpoint on crop sensors.',
        avoidRule:
          'Exposing for 30s on a 35mm or 50mm lens and wondering why every star streaked.',
      },
      {
        doRule:
          'Confirm focus on the background star plane rather than leaving autofocus hunting in the dark.',
        avoidRule:
          'Focusing on a nearby foreground pine tree when crisp Milky Way stars are the hero.',
      },
    ],
    quiz: {
      question:
        'Using a 24mm lens on a full-frame camera, what is the approximate maximum shutter speed before visible star trails appear under the 500 Rule?',
      options: ['About 20 seconds', 'About 45 seconds', 'About 5 seconds'],
      correctIndex: 0,
      explanation:
        '500 ÷ 24mm ≈ 20.8 seconds—staying at 15s–20s keeps stars sharp pinpoints before Earth’s rotation streaks them.',
    },
    practiceTarget: {
      kind: 'simulator',
      ctaLabel: 'Try This in Simulator',
      preset: {
        sceneId: 'night-sky-astro',
        label: 'Milky Way Tripod · 18mm · f/2.0 · 15s · ISO 3200',
        stabilization: 'tripod',
        focusPlane: 'background',
        settings: {
          aperture: 2.0,
          shutterSeconds: 15,
          iso: 3200,
          whiteBalanceK: 4200,
          focalLengthMm: 18,
          sensorFormat: 'full-frame',
          mode: 'M',
        },
      },
    },
  },
  {
    id: 'shooting-harsh-daylight',
    slug: 'shooting-harsh-daylight',
    title: 'Shooting in Harsh Daylight',
    subtitle: 'Taming EV 15 Sun & Blown Highlights',
    difficulty: 'Beginner',
    durationMinutes: 3,
    takeaway:
      'Midday sun packs immense light (EV 15): drop to base ISO 100 first, then pair fast shutter speeds with stopped-down apertures to protect bright skies.',
    visualKind: 'daylight-shutter',
    keywords: [
      'daylight',
      'bright sun',
      'sunny 16',
      'overexposure',
      'highlights',
      'clipping',
      'beach',
      'plaza',
      'iso 100',
    ],
    visualCards: [
      {
        title: 'Base ISO First',
        metric: 'ISO 100',
        caption:
          'Locks maximum dynamic range and stops bright clouds from clipping white.',
      },
      {
        title: 'Sunny 16 Anchor',
        metric: 'f/8 · 1/500s · ISO 100',
        caption:
          'Equivalent to f/16 at 1/125s—a reliable manual baseline under direct sun.',
      },
      {
        title: 'Fast Shutter Ceiling',
        metric: '1/2000s – 1/4000s',
        caption:
          'Required when shooting wide open (f/1.4–f/2.0) in bright outdoor plazas.',
      },
    ],
    doAvoid: [
      {
        doRule:
          'Drop ISO to 100 immediately when stepping out into direct sunlight.',
        avoidRule:
          'Leaving ISO at 800 or 1600 from an indoor shoot and blowing out every highlight.',
      },
      {
        doRule:
          'Watch the right edge of the histogram and EV meter to keep clouds textured.',
        avoidRule:
          'Shooting at f/1.4 and 1/250s in bright midday sun without checking for +3 EV clipping.',
      },
      {
        doRule:
          'Use fast shutters (1/500s+) to simultaneously tame bright sun and freeze runners or waves.',
        avoidRule:
          'Overexposing bright sand and shirts past +2.0 EV where highlight detail cannot be recovered.',
      },
    ],
    quiz: {
      question:
        'You step onto a sunny beach at f/2.0, 1/250s, ISO 800 and the image turns completely white (+3 EV). What is the smartest first move?',
      options: [
        'Lower ISO to 100 and increase shutter speed / stop down aperture',
        'Raise White Balance Kelvin to 9000K',
        'Switch to Tripod mode',
      ],
      correctIndex: 0,
      explanation:
        'Returning to base ISO 100 immediately cuts 3 stops of excess brightness while maximizing highlight dynamic range; faster shutter or f/8 balances the rest.',
    },
    practiceTarget: {
      kind: 'simulator',
      ctaLabel: 'Try This in Simulator',
      preset: {
        sceneId: 'daylight-beach-plaza',
        label: 'Bright Sun Baseline · f/8 · 1/500s · ISO 100',
        stabilization: 'handheld',
        focusPlane: 'subject',
        settings: {
          aperture: 8.0,
          shutterSeconds: 1 / 500,
          iso: 100,
          whiteBalanceK: 5600,
          focalLengthMm: 35,
          sensorFormat: 'full-frame',
          mode: 'M',
        },
      },
    },
  },
  {
    id: 'handheld-reciprocal-rule',
    slug: 'handheld-reciprocal-rule',
    title: 'Handheld Stability & Reciprocal Rule',
    subtitle: 'Preventing Camera Shake Blur',
    difficulty: 'Beginner',
    durationMinutes: 3,
    takeaway:
      'Keep handheld shutter speed at least as fast as 1 / effective focal length—longer lenses magnify tiny hand tremors, so switch to a tripod when light drops.',
    visualKind: 'handheld-shake',
    keywords: [
      'handheld',
      'tripod',
      'camera shake',
      'reciprocal rule',
      'stabilization',
      'blurry',
      'sharpness',
      'low light',
    ],
    visualCards: [
      {
        title: 'Reciprocal Rule',
        metric: 't ≤ 1 / f_eq',
        caption:
          'Use 1/60s+ at 50mm, 1/125s+ at 85mm, and 1/250s+ at 135mm handheld.',
      },
      {
        title: 'Whole-Frame Smear',
        metric: 'All Planes Blur',
        caption:
          'Unlike subject motion blur, camera shake softens static walls and text too.',
      },
      {
        title: 'Tripod Unlock',
        metric: '0.0px Shake',
        caption:
          'Lets you drop to 1/4s–30s at low ISO for tack-sharp low-light scenes.',
      },
    ],
    doAvoid: [
      {
        doRule:
          'Raise ISO 1–2 stops to keep shutter faster than 1/f—clean grain beats a blurry photo.',
        avoidRule:
          'Clinging to ISO 100 handheld at 1/15s on an 85mm telephoto lens.',
      },
      {
        doRule:
          'Multiply focal length by 1.5× on APS-C cameras when calculating safe handheld shutter.',
        avoidRule:
          'Assuming a 50mm lens on an APS-C body is safe at 1/50s (it behaves like 75mm).',
      },
      {
        doRule:
          'Switch to a tripod whenever shooting creative trails or night architecture.',
        avoidRule:
          'Confusing handheld camera shake with missed autofocus.',
      },
    ],
    quiz: {
      question:
        'You are shooting handheld with an 85mm lens on a full-frame camera. Which shutter speed safely avoids Reciprocal Rule camera shake?',
      options: ['1/15s', '1/30s', '1/125s'],
      correctIndex: 2,
      explanation:
        'At 85mm the safe handheld limit is 1/85s, so stepping up to the next standard stop—1/125s—keeps handheld frames sharp.',
    },
    practiceTarget: {
      kind: 'simulator',
      ctaLabel: 'Try This in Simulator',
      preset: {
        sceneId: 'night-city-bokeh',
        label: 'Low-Light Shake Demo · 85mm · 1/15s · Handheld',
        stabilization: 'handheld',
        focusPlane: 'subject',
        settings: {
          aperture: 2.8,
          shutterSeconds: 1 / 15,
          iso: 200,
          whiteBalanceK: 3800,
          focalLengthMm: 85,
          sensorFormat: 'full-frame',
          mode: 'M',
        },
      },
    },
  },
  {
    id: 'focus-planes-selective-focus',
    slug: 'focus-planes-selective-focus',
    title: 'Mastering Focus Planes & Selective Focus',
    subtitle: 'Guiding the Viewer’s Eye in Depth',
    difficulty: 'Intermediate',
    durationMinutes: 4,
    takeaway:
      'Blur grows proportionally to how far a layer sits from your chosen focus plane—tapping foreground, subject, or background redirects the story instantly.',
    visualKind: 'focus-planes',
    keywords: [
      'focus',
      'autofocus',
      'focus plane',
      'selective focus',
      'foreground',
      'background',
      'rack focus',
      'tap to focus',
      'bokeh',
    ],
    visualCards: [
      {
        title: 'Foreground Lock',
        metric: 'Near Plane Sharp',
        caption:
          'Creates dreamy framing layers and turns distant portraits into soft silhouettes.',
      },
      {
        title: 'Subject Lock',
        metric: 'Midground Sharp',
        caption:
          'Classic portrait plane—both foreground foliage and skyline soften naturally.',
      },
      {
        title: 'Infinity / BG Lock',
        metric: 'Far Plane Sharp',
        caption:
          'Pulls distant architecture or stars razor-sharp while softening near edges.',
      },
    ],
    doAvoid: [
      {
        doRule:
          'Place your AF point directly on the subject’s nearest eye when shooting at f/1.4–f/2.0.',
        avoidRule:
          'Letting auto-area focus grab a close foreground leaf or railing by mistake.',
      },
      {
        doRule:
          'Use foreground elements out of focus at f/1.4–f/2.8 to add natural three-dimensional depth.',
        avoidRule:
          'Shooting wide open at f/1.4 when you actually want both foreground and skyline sharp.',
      },
      {
        doRule:
          'Tap between foreground, subject, and background planes to test storytelling focus pulls.',
        avoidRule:
          'Forgetting that depth-of-field blur increases with distance away from the focused plane.',
      },
    ],
    quiz: {
      question:
        'At f/1.4 on a 50mm lens, you tap to focus on a close foreground leaf. What happens to the portrait subject behind it and the far skyline?',
      options: [
        'Both the portrait subject and skyline blur, with the farther skyline blurring even more',
        'Only the background blurs while the portrait stays completely sharp',
        'Everything behind the leaf becomes sharper than the leaf itself',
      ],
      correctIndex: 0,
      explanation:
        'Out-of-focus blur increases proportionally to optical distance from the focused plane, so layers farther behind the foreground blur progressively more.',
    },
    practiceTarget: {
      kind: 'simulator',
      ctaLabel: 'Try This in Simulator',
      preset: {
        sceneId: 'golden-hour-street',
        label: 'Selective Focus · f/1.4 · Foreground Lock',
        stabilization: 'handheld',
        focusPlane: 'foreground',
        settings: {
          aperture: 1.4,
          shutterSeconds: 1 / 1000,
          iso: 200,
          whiteBalanceK: 5500,
          focalLengthMm: 50,
          sensorFormat: 'full-frame',
          mode: 'M',
        },
      },
    },
  },
  {
    id: 'reading-light-studio-patterns',
    slug: 'reading-light-studio-patterns',
    title: 'Reading Light: Hard vs. Soft & Studio Patterns',
    subtitle: 'Shadow Quality, Orbit Angle & Classic Setups',
    difficulty: 'Intermediate',
    durationMinutes: 5,
    takeaway:
      'Light size controls shadow edge softness, while key-light angle around the face shapes classic Loop, Rembrandt, Split, and Rim portrait moods.',
    visualKind: 'lighting-ratio',
    keywords: [
      'lighting',
      'studio',
      'hard light',
      'soft light',
      'rembrandt',
      'butterfly',
      'loop',
      'split',
      'rim',
      'softbox',
      'shadow',
    ],
    visualCards: [
      {
        title: 'Soft vs. Hard',
        metric: 'Relative Source Size',
        caption:
          'Large close softboxes wrap smooth shadow gradients; small bare bulbs cast crisp edges.',
      },
      {
        title: 'Rembrandt (45°)',
        metric: '45° Orbit · Elevated',
        caption:
          'Sculpts a dramatic triangle of light beneath the shadow-side eye.',
      },
      {
        title: 'Split & Rim',
        metric: '90° Side · 145° Back',
        caption:
          'Bisects the face for high drama or carves glowing hair-edge separation.',
      },
    ],
    doAvoid: [
      {
        doRule:
          'Move a softbox closer to the subject to make the light source relatively larger and softer.',
        avoidRule:
          'Moving a small bare bulb farther away and expecting softer shadows (it gets harder).',
      },
      {
        doRule:
          'Place the key light slightly above eye level (30°–45° elevation) for natural downward modeling.',
        avoidRule:
          'Lighting a portrait from below the chin unless intentionally creating spooky horror shadows.',
      },
      {
        doRule:
          'Add a subtle rear Rim light to separate dark hair and shoulders from a dark backdrop.',
        avoidRule:
          'Blasting Key and Fill at equal power on opposite sides, which flattens facial depth.',
      },
    ],
    quiz: {
      question:
        'Which key-light position creates classic Rembrandt lighting with an inverted triangle of light on the shadow-side cheek?',
      options: [
        'Centered directly in front of the subject at eye level (0°)',
        'Positioned around 45° off-axis and elevated above eye level',
        'Placed directly behind the subject at 180°',
      ],
      correctIndex: 1,
      explanation:
        'Placing the key light roughly 45° to the side and raised above eye level merges the nose and cheek shadows into the signature Rembrandt cheek triangle.',
    },
    practiceTarget: {
      kind: 'lighting',
      ctaLabel: 'Try This in Lighting Studio',
      presetId: 'rembrandt',
      label: 'Rembrandt 3-Light Rig · 45° Key · Fill · Rim',
    },
  },
] as const;

export function getLessonById(id: string): LessonDefinition | undefined {
  return LESSONS.find((lesson) => lesson.id === id);
}
