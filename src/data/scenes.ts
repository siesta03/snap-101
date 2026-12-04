import type { SceneFocusLayout } from '../engine';
import type { FocusPlane } from '../types/photography';

export type SimulatorSceneId =
  | 'golden-hour-street'
  | 'night-city-bokeh'
  | 'night-sky-astro'
  | 'daylight-beach-plaza';

export interface SimulatorSceneConfig {
  id: SimulatorSceneId;
  name: string;
  shortName: string;
  tagline: string;
  ambientEv: number;
  ambientKelvin: number;
  subjectMotionSpeed: number;
  movingSubjectLabel: string;
  isNightSky: boolean;
  focusLayout: SceneFocusLayout;
  defaultFocusPlane: FocusPlane;
  focusPlanes: readonly FocusPlane[];
  planeLabels: Record<FocusPlane, string>;
}

export const DEFAULT_SIMULATOR_SCENE_ID: SimulatorSceneId =
  'golden-hour-street';

export const SIMULATOR_SCENES: readonly SimulatorSceneConfig[] = [
  {
    id: 'golden-hour-street',
    name: 'Golden Hour Street',
    shortName: 'Golden Hour',
    tagline: 'Late afternoon boulevard · EV 10 · 5500K',
    ambientEv: 10,
    ambientKelvin: 5500,
    subjectMotionSpeed: 6,
    movingSubjectLabel: 'Passing cyclist',
    isNightSky: false,
    focusLayout: 'portrait',
    defaultFocusPlane: 'subject',
    focusPlanes: ['foreground', 'subject', 'midground', 'background'],
    planeLabels: {
      foreground: 'Near Foliage',
      subject: 'Main Portrait',
      midground: 'Passing Cyclist',
      background: 'Sunset Skyline',
    },
  },
  {
    id: 'night-city-bokeh',
    name: 'Night City Bokeh',
    shortName: 'Night City',
    tagline: 'City streetlamps & traffic · EV 6 · 3800K',
    ambientEv: 6,
    ambientKelvin: 3800,
    subjectMotionSpeed: 7,
    movingSubjectLabel: 'Passing city car',
    isNightSky: false,
    focusLayout: 'portrait',
    defaultFocusPlane: 'subject',
    focusPlanes: ['foreground', 'subject', 'midground', 'background'],
    planeLabels: {
      foreground: 'Near Railing',
      subject: 'Main Portrait',
      midground: 'Passing Car',
      background: 'City Bokeh',
    },
  },
  {
    id: 'night-sky-astro',
    name: 'Night Sky (Astro)',
    shortName: 'Night Sky',
    tagline: 'Milky Way & alpine ridge · EV -7 · 4200K',
    ambientEv: -7,
    ambientKelvin: 4200,
    subjectMotionSpeed: 0,
    movingSubjectLabel: 'Earth rotation (500 Rule)',
    isNightSky: true,
    focusLayout: 'astro',
    defaultFocusPlane: 'background',
    focusPlanes: ['foreground', 'subject', 'background'],
    planeLabels: {
      foreground: 'Pine & Tent',
      subject: 'Mountain Ridge',
      midground: 'Mountain Ridge',
      background: 'Milky Way Stars',
    },
  },
  {
    id: 'daylight-beach-plaza',
    name: 'Bright Daylight Plaza',
    shortName: 'Bright Daylight',
    tagline: 'Midday sun & coastal plaza · EV 15 · 5600K',
    ambientEv: 15,
    ambientKelvin: 5600,
    subjectMotionSpeed: 7,
    movingSubjectLabel: 'Passing runner & surf',
    isNightSky: false,
    focusLayout: 'plaza',
    defaultFocusPlane: 'subject',
    focusPlanes: ['foreground', 'subject', 'midground', 'background'],
    planeLabels: {
      foreground: 'Near Palm',
      subject: 'Main Portrait',
      midground: 'Passing Runner',
      background: 'Clouds & Ocean',
    },
  },
] as const;

export function getSimulatorScene(id: SimulatorSceneId): SimulatorSceneConfig {
  const match = SIMULATOR_SCENES.find((scene) => scene.id === id);
  return match ?? SIMULATOR_SCENES[0];
}
