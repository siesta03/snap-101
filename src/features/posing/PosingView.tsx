import {
  Bookmark,
  Building2,
  Eye,
  Layers,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { SurfaceCard } from '../../components/ui';
import {
  POSE_CATEGORIES,
  POSE_DIFFICULTIES,
  POSE_ENVIRONMENTS,
  POSE_LIBRARY,
} from '../../data';
import { usePosingStore } from '../../store';
import type {
  PoseCategory,
  PoseDifficulty,
  PoseDisplayMode,
  PoseEnvironment,
} from '../../types/photography';
import { PoseCard } from './PoseCard';
import { PoseDetailModal } from './PoseDetailModal';

type EnvironmentFilter = 'all' | PoseEnvironment;
type CategoryFilter = 'all' | PoseCategory;
type DifficultyFilter = 'All' | PoseDifficulty;

const DISPLAY_MODES: ReadonlyArray<{
  id: PoseDisplayMode;
  label: string;
}> = [
  { id: 'silhouette', label: 'Silhouette Guide' },
  { id: 'photo', label: 'Photo Reference' },
  { id: 'overlay', label: 'Overlay' },
];

export function PosingView() {
  const [environmentFilter, setEnvironmentFilter] =
    useState<EnvironmentFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [difficultyFilter, setDifficultyFilter] =
    useState<DifficultyFilter>('All');
  const [displayMode, setDisplayMode] = useState<PoseDisplayMode>('photo');
  const [onlySaved, setOnlySaved] = useState(false);
  const [activeDetailPoseId, setActiveDetailPoseId] = useState<string | null>(
    null,
  );

  const savedPoseIds = usePosingStore((state) => state.savedPoseIds);
  const toggleSavedPose = usePosingStore((state) => state.toggleSavedPose);

  const envMatchingPoses =
    environmentFilter === 'all'
      ? POSE_LIBRARY
      : POSE_LIBRARY.filter((pose) => pose.environment === environmentFilter);

  const filteredPoses = envMatchingPoses.filter((pose) => {
    if (categoryFilter !== 'all' && pose.category !== categoryFilter) {
      return false;
    }
    if (difficultyFilter !== 'All' && pose.difficulty !== difficultyFilter) {
      return false;
    }
    if (onlySaved && !savedPoseIds.includes(pose.id)) {
      return false;
    }
    return true;
  });

  const activeDetailIndex = activeDetailPoseId
    ? filteredPoses.findIndex((p) => p.id === activeDetailPoseId)
    : -1;
  const activeDetailPose =
    activeDetailIndex >= 0
      ? filteredPoses[activeDetailIndex]
      : activeDetailPoseId
        ? (POSE_LIBRARY.find((p) => p.id === activeDetailPoseId) ?? null)
        : null;

  const previousDetailPose =
    activeDetailIndex > 0 ? filteredPoses[activeDetailIndex - 1] : undefined;
  const nextDetailPose =
    activeDetailIndex >= 0 && activeDetailIndex < filteredPoses.length - 1
      ? filteredPoses[activeDetailIndex + 1]
      : undefined;

  const handleResetFilters = () => {
    setEnvironmentFilter('all');
    setCategoryFilter('all');
    setDifficultyFilter('All');
    setOnlySaved(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Module 4 · Director&apos;s Field Guide
          </p>
          <h1
            id="main-content"
            tabIndex={-1}
            className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          >
            Posing Assistant
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted">
            Studio &amp; Outdoor pose guides with silhouette/photo overlay
            modes, lens pairings, setup tips, and verbal prompts saved locally
            to your Shot List.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Display Mode Segmented Control */}
          <div
            role="group"
            aria-label="Pose display mode"
            className="inline-flex flex-wrap items-center gap-1 rounded-full border border-slate-700/80 bg-card p-1 shadow-xs"
          >
            {DISPLAY_MODES.map((mode) => {
              const active = displayMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDisplayMode(mode.id)}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-accent text-white shadow-xs'
                      : 'text-ink-muted hover:bg-panel hover:text-ink'
                  }`}
                >
                  {mode.id === 'overlay' ? (
                    <Layers aria-hidden="true" className="h-3.5 w-3.5" />
                  ) : mode.id === 'silhouette' ? (
                    <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                  ) : null}
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={onlySaved}
            onClick={() => setOnlySaved((prev) => !prev)}
            className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              onlySaved
                ? 'bg-accent text-white shadow-xs'
                : 'bg-card text-ink ring-1 ring-slate-700/80 hover:bg-panel'
            }`}
          >
            <Bookmark
              aria-hidden="true"
              className={`h-3.5 w-3.5 ${onlySaved ? 'fill-current' : ''}`}
            />
            <span>Shot List ({savedPoseIds.length})</span>
          </button>
        </div>
      </div>

      {/* Environment, Category & Difficulty Filter Controls */}
      <SurfaceCard className="space-y-4 p-5">
        {/* Environment Filter (All / Studio (Indoor) / Outdoor) */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-semibold text-ink">
            <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
            <span>Environment</span>
          </span>
          <div
            role="group"
            aria-label="Filter poses by environment"
            className="flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              aria-pressed={environmentFilter === 'all'}
              onClick={() => setEnvironmentFilter('all')}
              className={`min-h-8 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                environmentFilter === 'all'
                  ? 'bg-accent text-white shadow-xs'
                  : 'bg-panel text-ink-muted ring-1 ring-slate-700/75 hover:bg-slate-800 hover:text-ink'
              }`}
            >
              All ({POSE_LIBRARY.length})
            </button>
            {POSE_ENVIRONMENTS.map((env) => {
              const active = environmentFilter === env.id;
              const count = POSE_LIBRARY.filter(
                (p) => p.environment === env.id,
              ).length;
              return (
                <button
                  key={env.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setEnvironmentFilter(env.id)}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-accent text-white shadow-xs'
                      : 'bg-panel text-ink-muted ring-1 ring-slate-700/75 hover:bg-slate-800 hover:text-ink'
                  }`}
                >
                  {env.id === 'studio' ? (
                    <Building2 aria-hidden="true" className="h-3.5 w-3.5" />
                  ) : (
                    <Sun aria-hidden="true" className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {env.label} ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Subject Category Filter */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-700/70 pt-4">
          <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-semibold text-ink">
            <Users aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
            <span>Category</span>
          </span>
          <div
            role="group"
            aria-label="Filter poses by category"
            className="flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              aria-pressed={categoryFilter === 'all'}
              onClick={() => setCategoryFilter('all')}
              className={`min-h-8 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                categoryFilter === 'all'
                  ? 'bg-accent text-white shadow-xs'
                  : 'bg-panel text-ink-muted ring-1 ring-slate-700/75 hover:bg-slate-800 hover:text-ink'
              }`}
            >
              All ({envMatchingPoses.length})
            </button>
            {POSE_CATEGORIES.map((category) => {
              const active = categoryFilter === category.id;
              const count = envMatchingPoses.filter(
                (p) => p.category === category.id,
              ).length;
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategoryFilter(category.id)}
                  className={`min-h-8 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-accent text-white shadow-xs'
                      : 'bg-panel text-ink-muted ring-1 ring-slate-700/75 hover:bg-slate-800 hover:text-ink'
                  }`}
                >
                  {category.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Difficulty Filter + Result Count */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/70 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-semibold text-ink">
              <SlidersHorizontal
                aria-hidden="true"
                className="h-3.5 w-3.5 text-accent"
              />
              <span>Difficulty</span>
            </span>
            <div
              role="group"
              aria-label="Filter poses by difficulty"
              className="flex flex-wrap gap-1.5"
            >
              {(['All', ...POSE_DIFFICULTIES] as const).map((level) => {
                const active = difficultyFilter === level;
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDifficultyFilter(level)}
                    className={`min-h-8 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-accent text-white shadow-xs'
                        : 'bg-panel text-ink-muted ring-1 ring-slate-700/75 hover:bg-slate-800 hover:text-ink'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-xs font-medium text-ink-muted">
            Showing {filteredPoses.length} of {POSE_LIBRARY.length} poses
          </p>
        </div>
      </SurfaceCard>

      {/* Pose Grid */}
      {filteredPoses.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredPoses.map((pose) => (
            <PoseCard
              key={pose.id}
              pose={pose}
              displayMode={displayMode}
              isSaved={savedPoseIds.includes(pose.id)}
              onToggleSave={() => toggleSavedPose(pose.id)}
              onOpenDetail={() => setActiveDetailPoseId(pose.id)}
            />
          ))}
        </div>
      ) : (
        <SurfaceCard className="flex flex-col items-center justify-center gap-3 p-10 text-center">
          <p className="text-sm font-semibold text-ink">
            No poses match your active filters.
          </p>
          <p className="text-xs text-ink-muted">
            {onlySaved
              ? 'Tap the bookmark icon on any pose card to save it to your local Shot List.'
              : 'Try switching environment, category, or difficulty to view more director guides.'}
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-1 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Reset Filters</span>
          </button>
        </SurfaceCard>
      )}

      {/* Native <dialog> Pose Detail Modal */}
      <PoseDetailModal
        pose={activeDetailPose}
        displayMode={displayMode}
        onChangeDisplayMode={setDisplayMode}
        isSaved={
          activeDetailPose ? savedPoseIds.includes(activeDetailPose.id) : false
        }
        onToggleSave={() => {
          if (activeDetailPose) {
            toggleSavedPose(activeDetailPose.id);
          }
        }}
        onClose={() => setActiveDetailPoseId(null)}
        onPrevious={
          previousDetailPose
            ? () => setActiveDetailPoseId(previousDetailPose.id)
            : undefined
        }
        onNext={
          nextDetailPose
            ? () => setActiveDetailPoseId(nextDetailPose.id)
            : undefined
        }
      />
    </div>
  );
}
