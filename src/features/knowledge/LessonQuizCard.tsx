import { AlertCircle, CheckCircle2, HelpCircle, RotateCcw } from 'lucide-react';
import { type FormEvent, useId, useState } from 'react';
import type { LessonQuizQuestion } from '../../data';

interface LessonQuizCardProps {
  lessonId: string;
  quiz: LessonQuizQuestion;
}

export function LessonQuizCard({ lessonId, quiz }: LessonQuizCardProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [submittedIndex, setSubmittedIndex] = useState<number | null>(null);
  const [needsSelectionNotice, setNeedsSelectionNotice] =
    useState<boolean>(false);

  const headingId = useId();
  const groupName = `lesson-quiz-${lessonId}`;

  const isGraded = submittedIndex !== null;
  const isCorrect = submittedIndex === quiz.correctIndex;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedIndex === null) {
      setNeedsSelectionNotice(true);
      return;
    }
    setNeedsSelectionNotice(false);
    setSubmittedIndex(selectedIndex);
  };

  const handleReset = () => {
    setSelectedIndex(null);
    setSubmittedIndex(null);
    setNeedsSelectionNotice(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-labelledby={headingId}
      className="rounded-2xl border border-slate-700/75 bg-panel/85 p-4 sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3
          id={headingId}
          className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-sky-300"
        >
          <HelpCircle aria-hidden="true" className="h-4 w-4" />
          <span>Quick Self-Check</span>
        </h3>

        {isGraded && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-8 items-center gap-1 rounded-full bg-card px-3 py-1 text-xs font-semibold text-ink-muted ring-1 ring-slate-700 transition-colors hover:bg-slate-800 hover:text-ink"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </button>
        )}
      </div>

      <fieldset className="border-0 p-0">
        <legend className="text-sm font-semibold leading-relaxed text-ink">
          {quiz.question}
        </legend>

        <div className="mt-3 space-y-2">
          {quiz.options.map((option, idx) => {
            const optionId = `${groupName}-opt-${idx}`;
            const isSelected = selectedIndex === idx;
            const showAsCorrect = isGraded && idx === quiz.correctIndex;
            const showAsWrong =
              isGraded && submittedIndex === idx && idx !== quiz.correctIndex;

            let optionClasses =
              'border-slate-700/80 bg-card text-ink hover:border-accent/60';
            if (showAsCorrect) {
              optionClasses =
                'border-emerald-400/60 bg-emerald-500/15 text-emerald-100';
            } else if (showAsWrong) {
              optionClasses =
                'border-amber-400/60 bg-amber-500/15 text-amber-100';
            } else if (isSelected) {
              optionClasses = 'border-accent bg-sky-500/15 text-ink';
            }

            return (
              <label
                key={option}
                htmlFor={optionId}
                className={`snap-radio-label flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-sm leading-snug transition-colors ${optionClasses}`}
              >
                <input
                  id={optionId}
                  type="radio"
                  name={groupName}
                  value={idx}
                  checked={isSelected}
                  onChange={() => {
                    setSelectedIndex(idx);
                    setNeedsSelectionNotice(false);
                    if (isGraded) {
                      setSubmittedIndex(null);
                    }
                  }}
                  className="snap-radio mt-0.5"
                />
                <span className="snap-radio-text flex-1">{option}</span>
                {showAsCorrect && (
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                  />
                )}
                {showAsWrong && (
                  <AlertCircle
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                  />
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-3.5 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="inline-flex min-h-10 items-center justify-center rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
        >
          Check Answer
        </button>

        {needsSelectionNotice && (
          <p
            role="status"
            aria-live="polite"
            className="text-xs font-medium text-amber-300"
          >
            Select an option first to check your answer.
          </p>
        )}
      </div>

      {isGraded && (
        <div
          role="status"
          aria-live="polite"
          className={`mt-3.5 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed ${
            isCorrect
              ? 'border-emerald-400/45 bg-emerald-500/12 text-emerald-100'
              : 'border-amber-400/45 bg-amber-500/12 text-amber-100'
          }`}
        >
          {isCorrect ? (
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
            />
          ) : (
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
            />
          )}
          <div>
            <p className="font-semibold">
              {isCorrect ? 'Spot on!' : 'Not quite — here is why:'}
            </p>
            <p className="mt-0.5">{quiz.explanation}</p>
          </div>
        </div>
      )}
    </form>
  );
}
