export { FRAMING_SCENES, getFramingScene } from './framingScenes';
export type { FramingSceneDefinition, FramingSceneId } from './framingScenes';
export { getLessonById, LESSONS } from './lessons';
export type {
  LessonDefinition,
  LessonDifficulty,
  LessonDoAvoidPair,
  LessonPracticeTarget,
  LessonQuizQuestion,
  LessonSimulatorPreset,
  LessonVisualCard,
  LessonVisualKind,
} from './lessons';
export {
  getLightingPreset,
  LIGHTING_PRESETS,
  STUDIO_BACKDROP_SWATCHES,
  STUDIO_GEL_SWATCHES,
  STUDIO_SUBJECTS,
} from './lightingPresets';
export type {
  LightingPresetDefinition,
  LightingPresetId,
  StudioBackdropSwatch,
  StudioGelOption,
  StudioSubjectOption,
} from './lightingPresets';
export { KNOWLEDGE_TRACKS, NAV_TABS } from './navigation';
export type { KnowledgeTrackPreview, NavTabDefinition } from './navigation';
export {
  POSE_CATEGORIES,
  POSE_DIFFICULTIES,
  POSE_ENVIRONMENTS,
  POSE_LIBRARY,
} from './poses';
export type { PoseCategoryOption, PoseEnvironmentOption } from './poses';
export {
  DEFAULT_SIMULATOR_SCENE_ID,
  getSimulatorScene,
  SIMULATOR_SCENES,
} from './scenes';
export type { SimulatorSceneConfig, SimulatorSceneId } from './scenes';
