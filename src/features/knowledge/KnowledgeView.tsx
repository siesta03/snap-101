import {
  BookOpen,
  CheckCircle2,
  Circle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useId, useState } from 'react';
import { SurfaceCard } from '../../components/ui';
import {
  LESSONS,
  type LessonDefinition,
  type LessonDifficulty,
} from '../../data';
import {
  useAppStore,
  useCameraStore,
  useKnowledgeStore,
  useLightingStore,
} from '../../store';
import { LessonDetailCard } from './LessonDetailCard';

type DifficultyFilter = 'All' | LessonDifficulty;

const FILTER_OPTIONS: readonly DifficultyFilter[] = [
  'All',
  'Beginner',
  'Intermediate',
];

function lessonMatchesSearch(lesson: LessonDefinition, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return true;
  }

  const searchableParts = [
    lesson.title,
    lesson.subtitle,
    lesson.takeaway,
    lesson.difficulty,
    ...lesson.keywords,
    ...lesson.visualCards.flatMap((card) => [
      card.title,
      card.metric,
      card.caption,
    ]),
  ];

  return searchableParts.some((part) =>
    part.toLowerCase().includes(normalized),
  );
}

export function KnowledgeView() {
  const [difficultyFilter, setDifficultyFilter] =
    useState<DifficultyFilter>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    LESSONS[0].id,
  );
  const progressId = useId();
  const searchInputId = useId();

  const completedLessonIds = useKnowledgeStore(
    (state) => state.completedLessonIds,
  );
  const toggleLessonComplete = useKnowledgeStore(
    (state) => state.toggleLessonComplete,
  );
  const applySimulatorPreset = useCameraStore((state) => state.applyPreset);
  const applyLightingPreset = useLightingStore((state) => state.applyPreset);
  const setActiveTab = useAppStore((state) => state.setActiveTab);

  const searchMatchingLessons = LESSONS.filter((lesson) =>
    lessonMatchesSearch(lesson, searchQuery),
  );

  const filteredLessons =
    difficultyFilter === 'All'
      ? searchMatchingLessons
      : searchMatchingLessons.filter(
          (lesson) => lesson.difficulty === difficultyFilter,
        );

  const activeLesson =
    filteredLessons.find((lesson) => lesson.id === selectedLessonId) ??
    filteredLessons[0] ??
    null;

  const activeIndex = activeLesson
    ? filteredLessons.findIndex((lesson) => lesson.id === activeLesson.id)
    : -1;
  const previousLesson =
    activeIndex > 0 ? filteredLessons[activeIndex - 1] : undefined;
  const nextLesson =
    activeIndex >= 0 && activeIndex < filteredLessons.length - 1
      ? filteredLessons[activeIndex + 1]
      : undefined;

  const completedCount = LESSONS.filter((lesson) =>
    completedLessonIds.includes(lesson.id),
  ).length;

  const handleLaunchPractice = () => {
    if (!activeLesson) {
      return;
    }

    if (activeLesson.practiceTarget.kind === 'simulator') {
      applySimulatorPreset(activeLesson.practiceTarget.preset);
      setActiveTab('simulator');
      return;
    }

    applyLightingPreset(activeLesson.practiceTarget.presetId);
    setActiveTab('lighting');
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setDifficultyFilter('All');
  };

  return (
    <div className="space-y-6">
      {/* Page Header + Local Progress Summary */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Interactive Photography Curriculum
          </p>
          <h1
            id="main-content"
            tabIndex={-1}
            className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          >
            Knowledge Hub
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted">
            10 visual lessons with 60 FPS motion explainers, quick self-check
            quizzes, and one-click Simulator &amp; Lighting Studio presets.
          </p>
        </div>

        <SurfaceCard className="w-full p-4 sm:w-80">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label htmlFor={progressId} className="font-semibold text-ink">
              Learning Progress
            </label>
            <span
              role="status"
              aria-live="polite"
              className="font-mono font-semibold text-accent"
            >
              {completedCount} / {LESSONS.length} completed
            </span>
          </div>
          <progress
            id={progressId}
            value={completedCount}
            max={LESSONS.length}
            className="snap-progress mt-2.5"
          />
        </SurfaceCard>
      </div>

      {/* Semantic <search> Landmark: Keyword Search + Level Filters */}
      <search
        aria-label="Search and filter lessons"
        className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div
            role="group"
            aria-label="Filter lessons by level"
            className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-slate-700/75 bg-panel p-1"
          >
            {FILTER_OPTIONS.map((option) => {
              const isSelected = difficultyFilter === option;
              const count =
                option === 'All'
                  ? searchMatchingLessons.length
                  : searchMatchingLessons.filter(
                      (lesson) => lesson.difficulty === option,
                    ).length;

              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setDifficultyFilter(option)}
                  className={`min-h-9 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-card text-sky-300 shadow-xs ring-1 ring-sky-400/30'
                      : 'text-ink-muted hover:bg-slate-800/75 hover:text-ink'
                  }`}
                >
                  {option}{' '}
                  <span className="ml-0.5 font-mono text-[11px] opacity-75">
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72 md:w-80">
            <label htmlFor={searchInputId} className="visually-hidden">
              Search lessons by topic or keyword
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              id={searchInputId}
              type="search"
              name="lesson-search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search (500 Rule, tripod, bokeh...)"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
              className="min-h-12 w-full rounded-full border border-slate-700 bg-card pr-10 pl-10 text-[max(1rem,1em)] text-ink placeholder:text-ink-muted/75 shadow-xs transition-colors focus:border-accent"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-panel hover:text-ink"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <p
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1.5 text-xs text-ink-muted"
        >
          <BookOpen aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
          <span>
            Showing {filteredLessons.length} of {LESSONS.length} lessons
          </span>
        </p>
      </search>

      {/* Split Workspace: Lesson Selector List + Active Interactive Lesson */}
      {filteredLessons.length === 0 || !activeLesson ? (
        <SurfaceCard radius="hero" className="p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-panel text-accent">
            <Sparkles aria-hidden="true" className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-ink">
            No lessons match your filter
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
            Try searching a broader term like &ldquo;shutter&rdquo;,
            &ldquo;bokeh&rdquo;, &ldquo;tripod&rdquo;, or &ldquo;Rembrandt&rdquo;
            or reset your level filter.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 inline-flex min-h-10 items-center justify-center rounded-full bg-accent px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            Reset Search &amp; Filters
          </button>
        </SurfaceCard>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(17.5rem,0.85fr)_minmax(0,1.65fr)] lg:items-start">
          <ul className="space-y-2.5 lg:max-h-[calc(100dvh-12rem)] lg:overflow-y-auto lg:pr-1">
            {filteredLessons.map((lesson) => {
              const isActive = lesson.id === activeLesson.id;
              const isCompleted = completedLessonIds.includes(lesson.id);

              return (
                <li key={lesson.id}>
                  <button
                    type="button"
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => setSelectedLessonId(lesson.id)}
                    className={`w-full rounded-[1.5rem] border p-4 text-left transition-all ${
                      isActive
                        ? 'border-accent bg-card soft-card-shadow ring-1 ring-accent/35'
                        : 'border-slate-700/65 bg-card/70 hover:bg-card'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                              lesson.difficulty === 'Beginner'
                                ? 'bg-sky-500/15 text-sky-300'
                                : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {lesson.difficulty}
                          </span>
                          {lesson.practiceTarget.kind === 'lighting' && (
                            <span className="inline-block rounded-full bg-panel px-2 py-0.5 font-mono text-[10px] font-medium text-ink-muted ring-1 ring-slate-700/80">
                              3D Studio
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-sm font-semibold text-ink">
                          {lesson.title}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {lesson.subtitle}
                        </p>
                      </div>

                      <span className="mt-0.5 shrink-0">
                        {isCompleted ? (
                          <>
                            <CheckCircle2
                              aria-hidden="true"
                              className="h-5 w-5 text-emerald-400"
                            />
                            <span className="visually-hidden">Completed</span>
                          </>
                        ) : (
                          <Circle
                            aria-hidden="true"
                            className="h-5 w-5 text-slate-600"
                          />
                        )}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          <div key={activeLesson.id} className="view-enter">
            <LessonDetailCard
              lesson={activeLesson}
              isCompleted={completedLessonIds.includes(activeLesson.id)}
              onToggleComplete={() => toggleLessonComplete(activeLesson.id)}
              onLaunchPractice={handleLaunchPractice}
              onPrevious={
                previousLesson
                  ? () => setSelectedLessonId(previousLesson.id)
                  : undefined
              }
              onNext={
                nextLesson
                  ? () => setSelectedLessonId(nextLesson.id)
                  : undefined
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
