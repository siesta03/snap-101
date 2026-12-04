import {
  Check,
  Columns2,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type {
  AiFramingAnalysisResult,
  FramingAspectOption,
} from './aiFraming';

interface AiFramingCardProps {
  aspectRatio: FramingAspectOption;
  onSelectAspectRatio: (ratio: FramingAspectOption) => void;
  isAnalyzing: boolean;
  stageLabel: string;
  analysis: AiFramingAnalysisResult | null;
  showAiOverlay: boolean;
  onToggleAiOverlay: () => void;
  onAnalyze: () => void;
  onApplyAiFraming: () => void;
  canCompareBeforeAfter: boolean;
  isComparingBefore: boolean;
  onStartCompareBefore: () => void;
  onEndCompareBefore: () => void;
}

const AI_ASPECT_OPTIONS: ReadonlyArray<{
  value: FramingAspectOption;
  label: string;
}> = [
  { value: 'original', label: 'Original' },
  { value: '3:2', label: '3:2' },
  { value: '4:5', label: '4:5' },
  { value: '16:9', label: '16:9' },
  { value: '1:1', label: '1:1' },
];

export function AiFramingCard({
  aspectRatio,
  onSelectAspectRatio,
  isAnalyzing,
  stageLabel,
  analysis,
  showAiOverlay,
  onToggleAiOverlay,
  onAnalyze,
  onApplyAiFraming,
  canCompareBeforeAfter,
  isComparingBefore,
  onStartCompareBefore,
  onEndCompareBefore,
}: AiFramingCardProps) {
  const handleCompareKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
  ) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      onStartCompareBefore();
    }
  };

  const handleCompareKeyUp = (
    event: React.KeyboardEvent<HTMLButtonElement>,
  ) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      onEndCompareBefore();
    }
  };

  return (
    <section
      aria-label="AI Framing Assistant"
      className="space-y-3.5 rounded-2xl border border-sky-400/25 bg-sky-500/10 p-4"
    >
      {/* Header + Local Privacy Badge */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-sky-300">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            <span>AI Framing Assistant</span>
          </h3>
          {analysis ? (
            <span className="rounded-full bg-card px-2.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300 ring-1 ring-sky-400/35">
              {analysis.subject.label}
            </span>
          ) : null}
        </div>

        <p className="inline-flex items-center gap-1.5 rounded-full bg-panel/90 px-2.5 py-1 text-[11px] font-medium text-ink-muted ring-1 ring-slate-700/80">
          <ShieldCheck
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 text-emerald-400"
          />
          <span>
            Runs 100% in your browser — your photos never leave your device.
          </span>
        </p>
      </div>

      {/* Target Aspect Ratio Selector for AI Solver */}
      <div>
        <p className="mb-1.5 text-[11px] font-semibold text-ink-muted">
          Target Crop Ratio
        </p>
        <div
          role="group"
          aria-label="AI framing aspect ratio"
          className="flex flex-wrap gap-1.5"
        >
          {AI_ASPECT_OPTIONS.map((option) => {
            const active = aspectRatio === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectAspectRatio(option.value)}
                className={`min-h-8 flex-1 rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                  active
                    ? 'bg-accent text-white shadow-xs'
                    : 'bg-card text-ink-muted ring-1 ring-slate-700/85 hover:bg-slate-800 hover:text-ink'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Analyze Action */}
      <button
        type="button"
        disabled={isAnalyzing}
        onClick={onAnalyze}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-accent px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-accent-hover disabled:cursor-wait disabled:opacity-85"
      >
        {isAnalyzing ? (
          <>
            <progress
              aria-label="Analyzing best framing"
              className="snap-spinner"
            />
            <span>{stageLabel || 'Initializing AI model...'}</span>
          </>
        ) : (
          <>
            <Wand2 aria-hidden="true" className="h-4 w-4" />
            <span>
              {analysis ? 'Re-Analyze Best Framing' : 'Analyze Best Framing'}
            </span>
          </>
        )}
      </button>

      {/* AI Analysis Results, Apply & Before/After Controls */}
      {analysis ? (
        <div
          aria-live="polite"
          className="space-y-3 rounded-2xl border border-slate-700/80 bg-card p-3.5 shadow-xs"
        >
          {/* Current vs. AI Score Comparison */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-panel px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Current Crop
              </p>
              <p className="mt-0.5 font-mono text-base font-bold text-ink">
                {analysis.currentScore}
                <span className="text-xs font-medium text-ink-muted">/100</span>
              </p>
            </div>
            <div className="rounded-xl bg-sky-500/15 px-3 py-2 ring-1 ring-sky-400/35">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                AI Suggestion
              </p>
              <p className="mt-0.5 font-mono text-base font-bold text-sky-200">
                {analysis.suggestedScore}
                <span className="text-xs font-medium text-sky-300/75">
                  /100
                </span>
              </p>
            </div>
          </div>

          {/* Toggle Dashed Highlight Overlay */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              aria-pressed={showAiOverlay}
              onClick={onToggleAiOverlay}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                showAiOverlay
                  ? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/40'
                  : 'bg-panel text-ink-muted ring-1 ring-slate-700 hover:bg-slate-800 hover:text-ink'
              }`}
            >
              {showAiOverlay ? (
                <Eye aria-hidden="true" className="h-3.5 w-3.5" />
              ) : (
                <EyeOff aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              <span>{showAiOverlay ? 'Hide AI Guides' : 'Show AI Guides'}</span>
            </button>

            <span className="font-mono text-[11px] text-ink-muted">
              Target {analysis.suggestedCrop.zoom.toFixed(2)}×
            </span>
          </div>

          {/* Actionable Coaching Tips */}
          <ul className="space-y-1.5 border-t border-slate-700/70 pt-2.5">
            {analysis.coachingTips.map((tip) => (
              <li
                key={tip}
                className="flex items-start gap-2 text-xs leading-relaxed text-ink"
              >
                <Check
                  aria-hidden="true"
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400"
                />
                <span>{tip}</span>
              </li>
            ))}
          </ul>

          {/* Apply AI Framing + Hold-to-Compare Before/After */}
          <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
            <button
              type="button"
              onClick={onApplyAiFraming}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Apply AI Framing</span>
            </button>

            <button
              type="button"
              disabled={!canCompareBeforeAfter}
              aria-pressed={isComparingBefore}
              onPointerDown={(event) => {
                if (canCompareBeforeAfter) {
                  event.currentTarget.setPointerCapture?.(event.pointerId);
                  onStartCompareBefore();
                }
              }}
              onPointerUp={onEndCompareBefore}
              onPointerCancel={onEndCompareBefore}
              onPointerLeave={onEndCompareBefore}
              onBlur={onEndCompareBefore}
              onKeyDown={handleCompareKeyDown}
              onKeyUp={handleCompareKeyUp}
              title={
                canCompareBeforeAfter
                  ? 'Press and hold to preview your framing before AI adjustment'
                  : 'Apply AI Framing first to compare before and after'
              }
              className={`inline-flex min-h-10 select-none items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                isComparingBefore
                  ? 'bg-amber-500 text-slate-950 ring-1 ring-amber-400'
                  : 'bg-panel text-ink ring-1 ring-slate-700 hover:bg-slate-800'
              }`}
            >
              <Columns2 aria-hidden="true" className="h-3.5 w-3.5" />
              <span>
                {isComparingBefore ? 'Showing Before' : 'Hold: Before / After'}
              </span>
            </button>
          </div>

          <p className="text-[10px] leading-snug text-ink-muted">
            {analysis.engineNote}
          </p>
        </div>
      ) : null}
    </section>
  );
}
