import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  Building2,
  Camera,
  Eye,
  Lightbulb,
  MessageSquareQuote,
  Sparkles,
  Sun,
  Telescope,
  X,
} from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { POSE_CATEGORIES } from '../../data';
import type { PoseDisplayMode, PoseReference } from '../../types/photography';
import { PoseMediaFrame } from './PoseMediaFrame';

interface PoseDetailModalProps {
  pose: PoseReference | null;
  displayMode: PoseDisplayMode;
  onChangeDisplayMode: (mode: PoseDisplayMode) => void;
  isSaved: boolean;
  onToggleSave: () => void;
  onClose: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
}

const DISPLAY_MODE_OPTIONS: ReadonlyArray<{
  id: PoseDisplayMode;
  label: string;
}> = [
  { id: 'silhouette', label: 'Silhouette Guide' },
  { id: 'photo', label: 'Photo Reference' },
  { id: 'overlay', label: 'Overlay' },
];

const FRAMING_LABELS: Record<PoseReference['framing'], string> = {
  'close-up': 'Close-Up',
  'waist-up': 'Waist-Up',
  'full-body': 'Full Body',
  seated: 'Seated',
};

function supportsClosedBy(): boolean {
  return (
    typeof HTMLDialogElement !== 'undefined' &&
    'closedBy' in HTMLDialogElement.prototype
  );
}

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

export function PoseDetailModal({
  pose,
  displayMode,
  onChangeDisplayMode,
  isSaved,
  onToggleSave,
  onClose,
  onPrevious,
  onNext,
}: PoseDetailModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const isOpenRef = useRef(false);

  useEffect(() => {
    isOpenRef.current = pose !== null;
    const dialog = dialogRef.current;
    if (!dialog) {
      return undefined;
    }

    dialog.setAttribute('closedby', 'any');

    if (pose) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }

    return undefined;
  }, [pose]);

  // Native close listener + Safari light-dismiss fallback when closedby is unsupported
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return undefined;
    }

    const handleClose = () => {
      dialog.returnValue = '';
      if (isOpenRef.current) {
        onClose();
      }
    };

    dialog.addEventListener('close', handleClose);

    if (supportsClosedBy()) {
      return () => {
        dialog.removeEventListener('close', handleClose);
      };
    }

    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event) && dialog.open) {
        if (typeof dialog.close === 'function') {
          dialog.close();
        } else {
          dialog.removeAttribute('open');
          onClose();
        }
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [onClose]);

  const handleCloseClick = () => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open && typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog?.removeAttribute('open');
      onClose();
    }
  };

  const categoryLabel = pose
    ? (POSE_CATEGORIES.find((cat) => cat.id === pose.category)?.label ??
      pose.category)
    : '';
  const angleIcon = pose ? getCameraAngleIcon(pose.cameraAngle) : 'eye';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="snap-modal-dialog"
    >
      {pose ? (
        <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[2rem] border border-slate-700/80 bg-card p-5 text-ink shadow-2xl sm:p-6">
          {/* Header Row */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-700/70 pb-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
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
                    {pose.environment === 'studio'
                      ? 'Studio (Indoor)'
                      : 'Outdoor'}
                  </span>
                </span>
                <span className="rounded-full bg-panel px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted ring-1 ring-slate-700/70">
                  {categoryLabel}
                </span>
                <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
                  {pose.difficulty}
                </span>
                <span className="rounded-full bg-panel px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink-muted">
                  {FRAMING_LABELS[pose.framing]}
                </span>
              </div>

              <h1
                id={titleId}
                className="text-lg font-semibold tracking-tight text-ink sm:text-xl"
              >
                {pose.title}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              {onPrevious || onNext ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous pose"
                    disabled={!onPrevious}
                    onClick={onPrevious}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-panel text-ink-muted ring-1 ring-slate-700 hover:bg-slate-800 hover:text-ink disabled:opacity-40"
                  >
                    <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next pose"
                    disabled={!onNext}
                    onClick={onNext}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-panel text-ink-muted ring-1 ring-slate-700 hover:bg-slate-800 hover:text-ink disabled:opacity-40"
                  >
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              ) : null}

              <button
                type="button"
                aria-pressed={isSaved}
                onClick={onToggleSave}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isSaved
                    ? 'bg-accent text-white shadow-xs'
                    : 'bg-panel text-ink-muted ring-1 ring-slate-700 hover:bg-slate-800 hover:text-ink'
                }`}
              >
                <Bookmark
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`}
                />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                autoFocus
                aria-label="Close pose detail"
                onClick={handleCloseClick}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-panel text-ink-muted ring-1 ring-slate-700 transition-colors hover:bg-slate-800 hover:text-ink"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Two-Column Body: Portrait Reference Stage + Director Coaching Guide */}
          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(16rem,0.9fr)_minmax(0,1.2fr)] lg:items-start">
            {/* Left: Calibrated 4:5 Darkroom Preview + Modal Display Mode Toggle */}
            <div className="space-y-3">
              <div className="overflow-hidden rounded-[1.5rem] bg-darkroom p-2.5 ring-1 ring-black/15">
                <div className="overflow-hidden rounded-[1.125rem]">
                  <PoseMediaFrame
                    pose={pose}
                    displayMode={displayMode}
                    aspectClassName="aspect-[4/5]"
                    showSlotPathHint
                  />
                </div>
              </div>

              <div
                role="group"
                aria-label="Detail display mode"
                className="grid grid-cols-3 gap-1 rounded-full border border-slate-700/80 bg-panel p-1"
              >
                {DISPLAY_MODE_OPTIONS.map((option) => {
                  const active = displayMode === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeDisplayMode(option.id)}
                      className={`min-h-8 rounded-full px-2 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-card text-sky-300 shadow-xs ring-1 ring-sky-400/30'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              {/* Camera & Lens Specs */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-panel px-3.5 py-2.5">
                  <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    <Telescope aria-hidden="true" className="h-3 w-3 text-accent" />
                    <span>Recommended Lens</span>
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-semibold text-ink">
                    {pose.recommendedLens}
                  </p>
                </div>
                <div className="rounded-2xl bg-panel px-3.5 py-2.5">
                  <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    {angleIcon === 'low' ? (
                      <ArrowUp aria-hidden="true" className="h-3 w-3 text-accent" />
                    ) : angleIcon === 'high' ? (
                      <ArrowDown aria-hidden="true" className="h-3 w-3 text-accent" />
                    ) : (
                      <Eye aria-hidden="true" className="h-3 w-3 text-accent" />
                    )}
                    <span>Camera Angle</span>
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-ink">
                    {pose.cameraAngle}
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Director Cues, Environment Setup Tips & Quick Fix */}
            <div className="space-y-4">
              {/* 3 Verbal Director Cues */}
              <div className="rounded-2xl bg-panel/85 p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                  <MessageSquareQuote aria-hidden="true" className="h-4 w-4" />
                  <span>Say To Subject</span>
                </p>
                <ol className="mt-2.5 space-y-2.5">
                  {pose.directorCues.map((cue, index) => (
                    <li
                      key={cue}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-ink"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-card font-mono text-[11px] font-bold text-sky-300 ring-1 ring-slate-700">
                        {index + 1}
                      </span>
                      <span>&ldquo;{cue}&rdquo;</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Environment Setup Tips (Studio vs Outdoor) */}
              <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                  <Lightbulb aria-hidden="true" className="h-4 w-4" />
                  <span>
                    {pose.environment === 'studio'
                      ? 'Studio Setup & Prop Tips'
                      : 'Outdoor Light & Location Tips'}
                  </span>
                </p>
                <ul className="mt-2 space-y-1.5">
                  {pose.environmentTips.map((tip) => (
                    <li
                      key={tip}
                      className="flex items-start gap-2 text-xs leading-relaxed text-ink"
                    >
                      <Sparkles
                        aria-hidden="true"
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400"
                      />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Why It Works */}
              <div className="rounded-2xl bg-panel/70 px-4 py-3 text-xs leading-relaxed text-ink-muted">
                <span className="font-semibold text-ink">Why it works: </span>
                {pose.whyItWorks}
              </div>

              {/* Mistake vs Fix */}
              <div className="rounded-2xl border border-slate-700/75 bg-panel/80 px-4 py-3 text-xs leading-relaxed">
                <p className="flex items-center gap-1.5 font-semibold text-ink">
                  <Camera
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-meter-amber"
                  />
                  <span>Quick Fix</span>
                </p>
                <p className="mt-1.5 text-ink-muted">
                  <span className="font-semibold text-amber-300">Avoid:</span>{' '}
                  {pose.mistakeVsFix.mistake}
                </p>
                <p className="mt-1 text-ink">
                  <span className="font-semibold text-emerald-400">Try:</span>{' '}
                  {pose.mistakeVsFix.fix}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
