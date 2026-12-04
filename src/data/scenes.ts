export type SimulatorSceneId = 'golden-hour-street' | 'night-city-bokeh';

export interface SimulatorSceneConfig {
  id: SimulatorSceneId;
  name: string;
  tagline: string;
  ambientEv: number;
  ambientKelvin: number;
  subjectMotionSpeed: number;
  movingSubjectLabel: string;
}

export const DEFAULT_SIMULATOR_SCENE_ID: SimulatorSceneId =
  'golden-hour-street';

export const SIMULATOR_SCENES: readonly SimulatorSceneConfig[] = [
  {
    id: 'golden-hour-street',
    name: 'Golden Hour Street',
    tagline: 'Late afternoon boulevard · EV 10 · 5500K',
    ambientEv: 10,
    ambientKelvin: 5500,
    subjectMotionSpeed: 6,
    movingSubjectLabel: 'Passing cyclist',
  },
  {
    id: 'night-city-bokeh',
    name: 'Night City Bokeh',
    tagline: 'City streetlamps & traffic · EV 6 · 3800K',
    ambientEv: 6,
    ambientKelvin: 3800,
    subjectMotionSpeed: 7,
    movingSubjectLabel: 'Passing city car',
  },
] as const;

export function getSimulatorScene(id: SimulatorSceneId): SimulatorSceneConfig {
  const match = SIMULATOR_SCENES.find((scene) => scene.id === id);
  return match ?? SIMULATOR_SCENES[0];
}
