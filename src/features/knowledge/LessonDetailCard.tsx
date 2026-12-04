import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { SurfaceCard } from '../../components/ui';
import type { LessonDefinition } from '../../data';
import { LessonQuizCard } from './LessonQuizCard';
import { LessonMotionVisual } from './visuals';

interface LessonDetailCardProps {
  lesson: LessonDefinition;
  isCompleted: boolean;
  onToggleComplete: () => void;
  onLaunchPractice: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
}

export function LessonDetailCard({
  lesson,
  isCompleted,
  onToggleComplete,
  onLaunchPractice,
  onPrevious,
  onNext,
}: LessonDetailCardProps) {
  const difficultyStyles =
    lesson.difficulty === 'Beginner'
      ? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30'
      : 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/35';

  const isLightingStudioLink = lesson.practiceTarget.kind === 'lighting';
  const practiceMetaLabel =
    lesson.practiceTarget.kind === 'simulator'
      ? lesson.practiceTarget.preset.label
      : lesson.practiceTarget.label;

  return (
    <SurfaceCard radius="hero" className="p-5 sm:p-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-700/70 pb-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-0.5 text-xs font-semibold ${difficultyStyles}`}
            >
              {lesson.difficulty}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
              <Clock aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{lesson.durationMinutes} min</span>
            </span>
          </div>

          <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            {lesson.title}
          </h2>
          <p className="text-sm font-medium text-ink-muted">
            {lesson.subtitle}
          </p>
        </div>

        <button
          type="button"
          aria-pressed={isCompleted}
          onClick={onToggleComplete}
          className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
            isCompleted
              ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/35 hover:bg-emerald-500/25'
              : 'bg-panel text-ink-muted ring-1 ring-slate-700 hover:bg-slate-800 hover:text-ink'
          }`}
        >
          <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
          <span>{isCompleted ? 'Completed' : 'Mark as Complete'}</span>
        </button>
      </div>

      {/* Interactive Motion Visual at Top (plus optional supplemental video slot) */}
      <div className="mt-5">
        <LessonMotionVisual
          key={lesson.id}
          kind={lesson.visualKind}
          lessonTitle={lesson.title}
          videoUrl={lesson.videoUrl}
        />
      </div>

      {/* Single-Sentence Core Takeaway */}
      <p className="mt-5 rounded-2xl bg-panel px-4 py-3 text-sm font-medium leading-relaxed text-ink">
        {lesson.takeaway}
      </p>

      {/* Concise Visual Concept Cards (No walls of text) */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {lesson.visualCards.map((card) => (
          <div
            key={card.title}
            className="rounded-2xl border border-slate-700/70 bg-panel/80 p-4"
          >
            <p className="text-xs font-semibold text-ink">{card.title}</p>
            <p className="mt-1 font-mono text-sm font-semibold text-sky-300">
              {card.metric}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              {card.caption}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Do / Avoid Comparison Card */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
            <Check aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Do</span>
          </h3>
          <ul className="mt-2.5 space-y-2">
            {lesson.doAvoid.map((item) => (
              <li
                key={item.doRule}
                className="flex items-start gap-2 text-xs leading-relaxed text-ink"
              >
                <Check
                  aria-hidden="true"
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400"
                />
                <span>{item.doRule}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <X aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Avoid</span>
          </h3>
          <ul className="mt-2.5 space-y-2">
            {lesson.doAvoid.map((item) => (
              <li
                key={item.avoidRule}
                className="flex items-start gap-2 text-xs leading-relaxed text-ink"
              >
                <X
                  aria-hidden="true"
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400"
                />
                <span>{item.avoidRule}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 1-Question Quick Self-Check Quiz */}
      <div className="mt-5">
        <LessonQuizCard
          key={lesson.id}
          lessonId={lesson.id}
          quiz={lesson.quiz}
        />
      </div>

      {/* Try This in Simulator / Lighting Studio CTA + Prev/Next */}
      <div className="mt-6 flex flex-col gap-3 border-t border-slate-700/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onLaunchPractice}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-accent-hover"
        >
          {isLightingStudioLink ? (
            <Sun aria-hidden="true" className="h-4 w-4" />
          ) : (
            <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
          )}
          <span>{lesson.practiceTarget.ctaLabel}</span>
          <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <span className="font-mono text-[11px] text-ink-muted">
            {practiceMetaLabel}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!onPrevious}
              onClick={onPrevious}
              aria-label="Previous lesson"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-panel text-ink-muted ring-1 ring-slate-700 transition-colors hover:bg-slate-800 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!onNext}
              onClick={onNext}
              aria-label="Next lesson"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-panel text-ink-muted ring-1 ring-slate-700 transition-colors hover:bg-slate-800 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </SurfaceCard>
  );
}
