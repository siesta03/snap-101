import { BookOpen, CheckCircle2, Circle } from 'lucide-react';
import { useId, useState } from 'react';
import { SurfaceCard } from '../../components/ui';
import { LESSONS, type LessonDifficulty } from '../../data';
import { useAppStore, useCameraStore, useKnowledgeStore } from '../../store';
import { LessonDetailCard } from './LessonDetailCard';

type DifficultyFilter = 'All' | LessonDifficulty;

const FILTER_OPTIONS: readonly DifficultyFilter[] = [
  'All',
  'Beginner',
  'Intermediate',
];

export function KnowledgeView() {
  const [difficultyFilter, setDifficultyFilter] =
    useState<DifficultyFilter>('All');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    LESSONS[0].id,
  );
  const progressId = useId();

  const completedLessonIds = useKnowledgeStore(
    (state) => state.completedLessonIds,
  );
  const toggleLessonComplete = useKnowledgeStore(
    (state) => state.toggleLessonComplete,
  );
  const applyPreset = useCameraStore((state) => state.applyPreset);
  const setActiveTab = useAppStore((state) => state.setActiveTab);

  const filteredLessons =
    difficultyFilter === 'All'
      ? LESSONS
      : LESSONS.filter((lesson) => lesson.difficulty === difficultyFilter);

  const activeLesson =
    filteredLessons.find((lesson) => lesson.id === selectedLessonId) ??
    filteredLessons[0] ??
    LESSONS[0];

  const activeIndex = filteredLessons.findIndex(
    (lesson) => lesson.id === activeLesson.id,
  );
  const previousLesson =
    activeIndex > 0 ? filteredLessons[activeIndex - 1] : undefined;
  const nextLesson =
    activeIndex >= 0 && activeIndex < filteredLessons.length - 1
      ? filteredLessons[activeIndex + 1]
      : undefined;

  const completedCount = LESSONS.filter((lesson) =>
    completedLessonIds.includes(lesson.id),
  ).length;

  const handleLoadInSimulator = () => {
    applyPreset(activeLesson.simulatorPreset);
    setActiveTab('simulator');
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
            Bite-sized visual cards, live optical mini-demos, and one-click
            simulator presets.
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

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter lessons by level"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-slate-200/90 bg-panel p-1"
        >
          {FILTER_OPTIONS.map((option) => {
            const isSelected = difficultyFilter === option;
            const count =
              option === 'All'
                ? LESSONS.length
                : LESSONS.filter((l) => l.difficulty === option).length;

            return (
              <button
                key={option}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setDifficultyFilter(option)}
                className={`min-h-9 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'bg-card text-accent shadow-xs'
                    : 'text-slate-600 hover:bg-white/60 hover:text-ink'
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

        <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
          <BookOpen aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
          <span>
            Showing {filteredLessons.length} of {LESSONS.length} lessons
          </span>
        </p>
      </div>

      {/* Split Workspace: Lesson Selector List + Active Interactive Lesson */}
      <div className="grid gap-6 lg:grid-cols-[minmax(17rem,0.85fr)_minmax(0,1.65fr)] lg:items-start">
        <ul className="space-y-2.5">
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
                      ? 'border-accent bg-card soft-card-shadow ring-1 ring-accent/20'
                      : 'border-white/80 bg-card/75 hover:bg-card'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                          lesson.difficulty === 'Beginner'
                            ? 'bg-blue-50 text-accent'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {lesson.difficulty}
                      </span>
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
                            className="h-5 w-5 text-emerald-600"
                          />
                          <span className="visually-hidden">Completed</span>
                        </>
                      ) : (
                        <Circle
                          aria-hidden="true"
                          className="h-5 w-5 text-slate-300"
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
            onLoadInSimulator={handleLoadInSimulator}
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
    </div>
  );
}
