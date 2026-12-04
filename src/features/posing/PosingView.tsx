import { Bookmark, RotateCcw, SlidersHorizontal, Users } from 'lucide-react';
import { useState } from 'react';
import { SurfaceCard } from '../../components/ui';
import { POSE_CATEGORIES, POSE_DIFFICULTIES, POSE_LIBRARY } from '../../data';
import { usePosingStore } from '../../store';
import type { PoseCategory, PoseDifficulty } from '../../types/photography';
import { PoseCard } from './PoseCard';

type CategoryFilter = 'all' | PoseCategory;
type DifficultyFilter = 'All' | PoseDifficulty;

export function PosingView() {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [difficultyFilter, setDifficultyFilter] =
    useState<DifficultyFilter>('All');
  const [onlySaved, setOnlySaved] = useState(false);

  const savedPoseIds = usePosingStore((state) => state.savedPoseIds);
  const toggleSavedPose = usePosingStore((state) => state.toggleSavedPose);

  const filteredPoses = POSE_LIBRARY.filter((pose) => {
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

  const handleResetFilters = () => {
    setCategoryFilter('all');
    setDifficultyFilter('All');
    setOnlySaved(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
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
            Minimal silhouette guides, camera angle and focal-length pairings,
            and natural verbal prompts you can bookmark into a local Shot List.
          </p>
        </div>

        <button
          type="button"
          aria-pressed={onlySaved}
          onClick={() => setOnlySaved((prev) => !prev)}
          className={`inline-flex min-h-10 items-center gap-2 self-start rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:self-auto ${
            onlySaved
              ? 'bg-accent text-white shadow-xs'
              : 'bg-card text-ink ring-1 ring-slate-200/90 hover:bg-panel'
          }`}
        >
          <Bookmark
            aria-hidden="true"
            className={`h-3.5 w-3.5 ${onlySaved ? 'fill-current' : ''}`}
          />
          <span>Shot List ({savedPoseIds.length})</span>
        </button>
      </div>

      {/* Category & Difficulty Filter Controls */}
      <SurfaceCard className="space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-2">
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
                  : 'bg-panel text-slate-700 hover:bg-slate-200/80'
              }`}
            >
              All ({POSE_LIBRARY.length})
            </button>
            {POSE_CATEGORIES.map((category) => {
              const active = categoryFilter === category.id;
              const count = POSE_LIBRARY.filter(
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
                      : 'bg-panel text-slate-700 hover:bg-slate-200/80'
                  }`}
                >
                  {category.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4">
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
                        : 'bg-panel text-slate-700 hover:bg-slate-200/80'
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
              isSaved={savedPoseIds.includes(pose.id)}
              onToggleSave={() => toggleSavedPose(pose.id)}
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
              : 'Try switching category or difficulty to view more director guides.'}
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
    </div>
  );
}
