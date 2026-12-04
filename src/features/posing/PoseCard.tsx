import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Camera,
  Eye,
  MessageSquareQuote,
  Telescope,
} from 'lucide-react';
import { SurfaceCard } from '../../components/ui';
import { POSE_CATEGORIES } from '../../data';
import type { PoseReference } from '../../types/photography';
import { PoseSilhouette } from './PoseSilhouette';

interface PoseCardProps {
  pose: PoseReference;
  isSaved: boolean;
  onToggleSave: () => void;
}

const FRAMING_LABELS: Record<PoseReference['framing'], string> = {
  'close-up': 'Close-Up',
  'waist-up': 'Waist-Up',
  'full-body': 'Full Body',
  seated: 'Seated',
};

const ANGLE_META: Record<
  PoseReference['cameraAngle'],
  { label: string; icon: 'eye' | 'high' | 'low' }
> = {
  'eye-level': { label: 'Eye-Level', icon: 'eye' },
  'slightly-high': { label: 'Slightly Above', icon: 'high' },
  low: { label: 'Low Angle', icon: 'low' },
};

export function PoseCard({ pose, isSaved, onToggleSave }: PoseCardProps) {
  const categoryLabel =
    POSE_CATEGORIES.find((cat) => cat.id === pose.category)?.label ??
    pose.category;
  const angle = ANGLE_META[pose.cameraAngle];
  const [minFocal, maxFocal] = pose.recommendedFocalMm;
  const focalLabel =
    minFocal === maxFocal ? `${minFocal}mm` : `${minFocal}–${maxFocal}mm`;

  const difficultyStyles =
    pose.difficulty === 'Beginner'
      ? 'bg-blue-50 text-accent ring-1 ring-blue-200'
      : pose.difficulty === 'Intermediate'
        ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-300/80'
        : 'bg-slate-200/80 text-slate-800 ring-1 ring-slate-300';

  return (
    <SurfaceCard className="flex flex-col overflow-hidden p-4">
      {/* Neutral Darkroom Translucent SVG Silhouette Preview */}
      <div className="relative overflow-hidden rounded-[1.25rem] bg-darkroom ring-1 ring-black/15">
        <div className="aspect-[11/7] w-full bg-darkroom-elevated">
          <PoseSilhouette silhouetteId={pose.silhouetteId} />
        </div>

        <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-darkroom/80 px-2.5 py-0.5 font-mono text-[10px] font-medium text-slate-200 ring-1 ring-white/15 backdrop-blur-sm">
          {FRAMING_LABELS[pose.framing]}
        </span>

        <button
          type="button"
          aria-pressed={isSaved}
          aria-label={
            isSaved
              ? `Remove ${pose.title} from Shot List`
              : `Save ${pose.title} to Shot List`
          }
          onClick={onToggleSave}
          className={`absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition-colors ${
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

      {/* Category & Difficulty Badges */}
      <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-panel px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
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
        {pose.title}
      </h2>

      {/* Camera Companion Spec Chips (Angle + Suggested Focal Length) */}
      <div className="mt-2.5 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-panel px-3 py-1 text-xs font-medium text-ink">
          {angle.icon === 'eye' ? (
            <Eye aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
          ) : angle.icon === 'high' ? (
            <ArrowDown aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
          ) : (
            <ArrowUp aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
          )}
          <span>{angle.label}</span>
        </span>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-panel px-3 py-1 font-mono text-xs font-medium text-ink">
          <Telescope aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
          <span>{focalLabel}</span>
        </span>
      </div>

      {/* 3 Short Verbal Coaching Cues */}
      <div className="mt-4 flex-1 rounded-2xl bg-panel/80 p-3.5">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-accent">
          <MessageSquareQuote aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Say To Subject</span>
        </p>
        <ol className="mt-2 space-y-2">
          {pose.directorCues.map((cue, index) => (
            <li
              key={cue}
              className="flex items-start gap-2 text-xs leading-relaxed text-slate-800"
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white font-mono text-[10px] font-bold text-accent ring-1 ring-slate-200">
                {index + 1}
              </span>
              <span>&ldquo;{cue}&rdquo;</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Quick Mistake vs Fix Footer */}
      <div className="mt-3 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-[11px] leading-relaxed">
        <p className="flex items-center gap-1.5 font-semibold text-ink">
          <Camera aria-hidden="true" className="h-3 w-3 text-meter-amber" />
          <span>Quick Fix</span>
        </p>
        <p className="mt-1 text-ink-muted">
          <span className="font-semibold text-amber-800">Avoid:</span>{' '}
          {pose.mistakeVsFix.mistake}
        </p>
        <p className="mt-0.5 text-slate-800">
          <span className="font-semibold text-emerald-700">Try:</span>{' '}
          {pose.mistakeVsFix.fix}
        </p>
      </div>
    </SurfaceCard>
  );
}
