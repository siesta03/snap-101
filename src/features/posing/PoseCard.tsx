import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Building2,
  Camera,
  Eye,
  Lightbulb,
  Maximize2,
  MessageSquareQuote,
  Sun,
  Telescope,
} from 'lucide-react';
import { SurfaceCard } from '../../components/ui';
import { POSE_CATEGORIES } from '../../data';
import type { PoseDisplayMode, PoseReference } from '../../types/photography';
import { PoseMediaFrame } from './PoseMediaFrame';

interface PoseCardProps {
  pose: PoseReference;
  displayMode: PoseDisplayMode;
  isSaved: boolean;
  onToggleSave: () => void;
  onOpenDetail: () => void;
}

const FRAMING_LABELS: Record<PoseReference['framing'], string> = {
  'close-up': 'Close-Up',
  'waist-up': 'Waist-Up',
  'full-body': 'Full Body',
  seated: 'Seated',
};

function getCameraAngleIcon(cameraAngle: string): 'low' | 'high' | 'eye' {
  const lower = cameraAngle.toLowerCase();
  if (lower.includes('low')) {
    return 'low';
  }
  if (lower.includes('above') || lower.includes('high')) {
    return 'high';
  }
  return 'eye';
}

export function PoseCard({
  pose,
  displayMode,
  isSaved,
  onToggleSave,
  onOpenDetail,
}: PoseCardProps) {
  const categoryLabel =
    POSE_CATEGORIES.find((cat) => cat.id === pose.category)?.label ??
    pose.category;
  const angleIcon = getCameraAngleIcon(pose.cameraAngle);

  const difficultyStyles =
    pose.difficulty === 'Beginner'
      ? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30'
      : pose.difficulty === 'Intermediate'
        ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/35'
        : 'bg-slate-700/70 text-slate-200 ring-1 ring-slate-600/80';

  return (
    <SurfaceCard className="pose-card-item flex flex-col overflow-hidden p-4">
      {/* Neutral Darkroom Preview (Silhouette / Photo Reference / Overlay) */}
      <div className="relative overflow-hidden rounded-[1.25rem] bg-darkroom ring-1 ring-white/12">
        <PoseMediaFrame
          pose={pose}
          displayMode={displayMode}
          aspectClassName="aspect-[11/7]"
        />

        <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-darkroom/80 px-2.5 py-0.5 font-mono text-[10px] font-medium text-slate-200 ring-1 ring-white/15 backdrop-blur-sm">
          {FRAMING_LABELS[pose.framing]}
        </span>

        <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
          <button
            type="button"
            aria-label={`Open full guide for ${pose.title}`}
            onClick={onOpenDetail}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-darkroom/75 text-slate-200 ring-1 ring-white/15 backdrop-blur-sm transition-colors hover:bg-darkroom"
          >
            <Maximize2 aria-hidden="true" className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            aria-pressed={isSaved}
            aria-label={
              isSaved
                ? `Remove ${pose.title} from Shot List`
                : `Save ${pose.title} to Shot List`
            }
            onClick={onToggleSave}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition-colors ${
              isSaved
                ? 'bg-accent text-white ring-1 ring-white/25'
                : 'bg-darkroom/75 text-slate-200 ring-1 ring-white/15 hover:bg-darkroom'
            }`}
          >
            <Bookmark
              aria-hidden="true"
              className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Environment, Category & Difficulty Badges */}
      <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            pose.environment === 'studio'
              ? 'bg-slate-800 text-slate-100 ring-1 ring-slate-600/80'
              : 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/35'
          }`}
        >
          {pose.environment === 'studio' ? (
            <Building2 aria-hidden="true" className="h-3 w-3" />
          ) : (
            <Sun aria-hidden="true" className="h-3 w-3" />
          )}
          <span>
            {pose.environment === 'studio' ? 'Studio (Indoor)' : 'Outdoor'}
          </span>
        </span>
        <span className="rounded-full bg-panel px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted ring-1 ring-slate-700/70">
          {categoryLabel}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${difficultyStyles}`}
        >
          {pose.difficulty}
        </span>
      </div>

      {/* Title */}
      <h2 className="mt-2 text-base font-semibold tracking-tight text-ink">
        <button
          type="button"
          onClick={onOpenDetail}
          className="text-left transition-colors hover:text-accent"
        >
          {pose.title}
        </button>
      </h2>

      {/* Camera Companion Spec Chips (Angle + Recommended Lens) */}
      <div className="mt-2.5 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-panel px-3 py-1 text-xs font-medium text-ink">
          {angleIcon === 'eye' ? (
            <Eye aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
          ) : angleIcon === 'high' ? (
            <ArrowDown aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
          ) : (
            <ArrowUp aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
          )}
          <span>{pose.cameraAngle}</span>
        </span>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-panel px-3 py-1 font-mono text-xs font-medium text-ink">
          <Telescope aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
          <span>{pose.recommendedLens}</span>
        </span>
      </div>

      {/* 3 Short Verbal Coaching Cues */}
      <div className="mt-4 flex-1 rounded-2xl bg-panel/85 p-3.5">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
          <MessageSquareQuote aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Say To Subject</span>
        </p>
        <ol className="mt-2 space-y-2">
          {pose.directorCues.map((cue, index) => (
            <li
              key={cue}
              className="flex items-start gap-2 text-xs leading-relaxed text-ink"
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-card font-mono text-[10px] font-bold text-sky-300 ring-1 ring-slate-700">
                {index + 1}
              </span>
              <span>&ldquo;{cue}&rdquo;</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Environment Set Tip Preview */}
      {pose.environmentTips[0] ? (
        <div className="mt-3 rounded-2xl border border-sky-400/25 bg-sky-500/10 px-3.5 py-2.5 text-[11px] leading-relaxed text-ink">
          <p className="flex items-center gap-1.5 font-semibold text-sky-300">
            <Lightbulb aria-hidden="true" className="h-3 w-3" />
            <span>
              {pose.environment === 'studio' ? 'Studio Tip' : 'Outdoor Tip'}
            </span>
          </p>
          <p className="mt-1 text-ink-muted">{pose.environmentTips[0]}</p>
        </div>
      ) : null}

      {/* Quick Mistake vs Fix Footer + Detail Trigger */}
      <div className="mt-3 rounded-2xl border border-slate-700/75 bg-panel/75 px-3.5 py-2.5 text-[11px] leading-relaxed">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 font-semibold text-ink">
            <Camera aria-hidden="true" className="h-3 w-3 text-meter-amber" />
            <span>Quick Fix</span>
          </p>
          <button
            type="button"
            onClick={onOpenDetail}
            className="text-[11px] font-semibold text-sky-300 hover:underline"
          >
            Full Guide →
          </button>
        </div>
        <p className="mt-1 text-ink-muted">
          <span className="font-semibold text-amber-300">Avoid:</span>{' '}
          {pose.mistakeVsFix.mistake}
        </p>
        <p className="mt-0.5 text-ink">
          <span className="font-semibold text-emerald-400">Try:</span>{' '}
          {pose.mistakeVsFix.fix}
        </p>
      </div>
    </SurfaceCard>
  );
}
